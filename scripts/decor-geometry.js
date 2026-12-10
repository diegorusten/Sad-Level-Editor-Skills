#!/usr/bin/env node
"use strict";

// Read-only geometry helper for the editor's rootless XML fragments.
const fs = require("node:fs");
const catalogue = require("../reference/decoration-offsets.json");
const nativeCatalogue = require("../reference/native-decoration-geometry.json");

function decode(value) {
  return value.replace(/&(?:#x[0-9a-fA-F]+|#\d+|amp|quot|apos|lt|gt);/g, entity => {
    const name = entity.slice(1, -1);
    if (name.startsWith("#x")) return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith("#")) return String.fromCodePoint(Number(name.slice(1)));
    return {amp:"&", quot:'"', apos:"'", lt:"<", gt:">"}[name];
  });
}

function parse(xml) {
  const tags = [];
  // Match quoted attribute values (including >), and skip comments.
  const pattern = /<!--[\s\S]*?-->|<(image|decor|box|door|bg)\b((?:"[^"]*"|'[^']*'|[^"'<>])*)\/>/g;
  for (const match of xml.matchAll(pattern)) {
    if (!match[1]) continue;
    const attrs = Object.fromEntries(Array.from(match[2].matchAll(
      /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
    ), m => [m[1], decode(m[2] ?? m[3])]));
    tags.push({tag: match[1], ...attrs});
  }
  return tags;
}

function number(value, name) {
  if (value === undefined || value === null || String(value).trim() === "" ||
      !Number.isFinite(Number(value))) throw new Error("Invalid or missing " + name);
  return Number(value);
}

function params(decor) {
  return Object.fromEntries(Object.entries({x:0,y:0,u:0,v:0,sx:1,sy:1,r:0})
    .map(([field, def]) => [field, number(decor[field] ?? def, field)]));
}

function transform(p, [px, py]) {
  const rad = p.r * Math.PI / 180;
  const lx = p.sx * (px + p.u), ly = p.sy * (py + p.v);
  return [p.x + Math.cos(rad)*lx - Math.sin(rad)*ly,
          p.y + Math.sin(rad)*lx + Math.cos(rad)*ly];
}

function round(n) {
  return Math.round(n * 1e6) / 1e6;
}

function rect(p, ox, oy, [l,t,r,b]) {
  const corners = [[l,t],[r,t],[r,b],[l,b]].map(([a,b]) => transform(p,[ox+a,oy+b]));
  return {
    corners: corners.map(point => point.map(round)),
    aabb: [Math.min(...corners.map(c=>c[0])), Math.min(...corners.map(c=>c[1])),
           Math.max(...corners.map(c=>c[0])), Math.max(...corners.map(c=>c[1]))].map(round)
  };
}

function geometry(decor, images, offsets = catalogue) {
  const p = params(decor);
  const model = decor.model ?? "stone";
  const native = !/^[cs]\d+$/.test(model);
  const info = native ? nativeCatalogue[model] : offsets[model];
  const id = /^c(\d+)$/.exec(model)?.[1];
  const warnings = [];
  if (native && (p.u !== 0 || p.v !== 0)) {
    warnings.push("Native decoration artwork ignores u/v; use x/y");
    p.u = p.v = 0;
  }
  let size = null, sizeSource = null;
  if (id !== undefined) {
    const found = images.filter(image => image.id === id);
    if (found.length === 1) {
      const im = found[0];
      size = [number(im.width, "width for image " + id), number(im.height, "height for image " + id)];
      sizeSource = "map <image id=" + id + ">";
    } else {
      warnings.push(found.length ? "Duplicate image declaration for " + model :
        "No matching image declaration for " + model);
    }
  } else if (info?.size) {
    size = info.size.map((n,i) => number(n, ["width","height"][i]));
    sizeSource = native ? "native atlas geometry (map units)" : "model catalogue";
  } else warnings.push("No measured dimensions for " + model);
  if (size && (size.length !== 2 || size.some(n => !(n>0)))) {
    throw new Error("Dimensions must be two positive values for " + model);
  }
  const origin = info?.canvas_origin ?? (id !== undefined ? [0,0] : native && size ? [-size[0]/2,-size[1]/2] : null);
  if (origin && (!Array.isArray(origin) || origin.length !== 2 ||
      origin.some(n => typeof n !== "number" || !Number.isFinite(n)))) {
    throw new Error("Invalid catalogue canvas_origin for " + model);
  }
  const status = origin ? info?.status ?? "assumed" : "unknown";
  if (status !== "measured") warnings.push("Canvas origin is " + status + "; verify in editor");
  if ((p.sx !== 0 && Math.abs(p.sx) !== 1 && p.u !== 0) ||
      (p.sy !== 0 && Math.abs(p.sy) !== 1 && p.v !== 0)) {
    warnings.push("Non-unit scale with offset: verify affine assumption in editor");
  }
  let bounds = null;
  if (origin && size) bounds = rect(p,...origin,[0,0,...size]);
  let visible = null;
  if (origin && info?.visible_bounds) {
    const v = info.visible_bounds;
    if (!Array.isArray(v) || v.length !== 4 || v.some(n=>typeof n!=="number"||!Number.isFinite(n)) ||
        v[2]<v[0] || v[3]<v[1]) throw new Error("Invalid visible_bounds for " + model);
    visible = rect(p,...origin,v);
  }
  const transparent = info?.visible_bounds === null && info?.status === "measured" &&
    (native || /no nontransparent pixels|fully transparent/i.test(info?.notes ?? ""));
  const placementBounds = transparent ? null : visible || bounds;
  if (transparent) warnings.push("Image is fully transparent; no visible placement bounds");
  else if (!visible && bounds) warnings.push("Visible bounds unavailable; canvas-only placement is approximate");
  return {uid: decor.uid ?? null, model, native, params:p, imageSize:size, sizeSource,
    canvasOrigin: origin, originStatus:status, canvas:bounds, visibleBounds:visible, placementBounds, warnings};
}

function fitVisible(decor, images, axis, target, offsets = catalogue) {
  if (!Number.isFinite(target) || target <= 0) throw new Error("Target size must be positive");
  const g = geometry(decor,images,offsets);
  if (!g.placementBounds) throw new Error("No usable decoration size for "+g.model);
  const [left,top,right,bottom] = g.placementBounds.aabb;
  const current = axis === "width" ? right-left : bottom-top;
  if (current <= 0) throw new Error("Cannot fit zero-size geometry; use a nonzero starting scale");
  const ratio = target/current;
  const sx = g.params.sx*ratio, sy = g.params.sy*ratio;
  return {sx:round(sx),sy:round(sy),
    geometry:geometry({...decor,sx,sy},images,offsets)};
}

function shiftPlacement(g, dx, dy) {
  const p = g.params;
  if (g.native) return {x:round(p.x+dx),y:round(p.y+dy)};
  if (!p.sx || !p.sy) throw new Error("Cannot shift local offsets with zero scale");
  const rad = p.r*Math.PI/180;
  return {u:round(p.u+(Math.cos(rad)*dx+Math.sin(rad)*dy)/p.sx),
          v:round(p.v+(-Math.sin(rad)*dx+Math.cos(rad)*dy)/p.sy)};
}

function main(args) {
  if (!args.length) throw new Error("Usage: node scripts/decor-geometry.js map.xml [uid] [--point PX PY | --place PX PY X Y | --fit-height H | --fit-width W | --shift-offset DX DY]");
  const tags = parse(fs.readFileSync(args.shift(), "utf8"));
  const uid = args.length && !args[0].startsWith("--") ? args.shift() : null;
  const decors = tags.filter(t=>t.tag==="decor" && (uid===null || t.uid===uid));
  if (!decors.length) throw new Error("No matching decoration");
  const images = tags.filter(t=>t.tag==="image");
  const results = decors.map(d=>geometry(d,images));
  if (args.length) {
    if (results.length!==1) throw new Error("Specify one unique decor UID for point/placement");
    const g = results[0];
    if (!g.canvasOrigin) throw new Error("No canvas origin calibration for "+g.model);
    const op=args.shift(), expected = op==="--point"||op==="--shift-offset"?2:op==="--place"?4:op==="--fit-height"||op==="--fit-width"?1:0;
    if (!expected || args.length!==expected) throw new Error("Invalid geometry operation or argument count");
    const [px,py,x,y] = args.map((n,i)=>number(n,"argument "+(i+1)));
    if(op==="--fit-height" || op==="--fit-width") g.fit=fitVisible(decors[0],images,op==="--fit-height"?"height":"width",px);
    else if(op==="--shift-offset") g.requiredPlacement=shiftPlacement(g,px,py);
    else {
      const local=[px+g.canvasOrigin[0],py+g.canvasOrigin[1]];
      if(op==="--point") g.worldPoint=transform(g.params,local).map(round);
      else {
      const delta=transform({...g.params,x:0,y:0},local);
      g.requiredXY=[x-delta[0],y-delta[1]].map(round);
      }
    }
  }
  console.log(JSON.stringify(uid!==null&&results.length===1?results[0]:results,null,2));
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode=1; }
}
module.exports = {parse, params, transform, geometry, fitVisible, shiftPlacement};
