#!/usr/bin/env node
"use strict";

// Read-only geometry helper for the editor's rootless XML fragments.
const fs = require("node:fs");
const catalogue = require("../reference/decoration-offsets.json");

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
  const pattern = /<!--[\s\S]*?-->|<(image|decor)\b((?:"[^"]*"|'[^']*'|[^"'<>])*)\/>/g;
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
  const info = offsets[model];
  const id = /^c(\d+)$/.exec(model)?.[1];
  const warnings = [];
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
    sizeSource = "model catalogue";
  } else warnings.push("No measured dimensions for " + model);
  if (size && (size.length !== 2 || size.some(n => !(n>0)))) {
    throw new Error("Dimensions must be two positive values for " + model);
  }
  const origin = info?.canvas_origin ?? (id !== undefined ? [0,0] : null);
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
  return {uid: decor.uid ?? null, model, params:p, imageSize:size, sizeSource,
    canvasOrigin: origin, originStatus:status, canvas:bounds, visibleBounds:visible, warnings};
}

function main(args) {
  if (!args.length) throw new Error("Usage: node scripts/decor-geometry.js map.xml [uid] [--point PX PY | --place PX PY X Y]");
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
    const op=args.shift(), expected = op==="--point"?2:op==="--place"?4:0;
    if (!expected || args.length!==expected) throw new Error("Use --point PX PY or --place PX PY X Y");
    const [px,py,x,y] = args.map((n,i)=>number(n,"argument "+(i+1)));
    const local=[px+g.canvasOrigin[0],py+g.canvasOrigin[1]];
    if(op==="--point") g.worldPoint=transform(g.params,local).map(round);
    else {
      const delta=transform({...g.params,x:0,y:0},local);
      g.requiredXY=[x-delta[0],y-delta[1]].map(round);
    }
  }
  console.log(JSON.stringify(uid!==null&&results.length===1?results[0]:results,null,2));
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode=1; }
}
module.exports = {parse, params, transform, geometry};
