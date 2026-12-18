#!/usr/bin/env node
// Quick quality profile of a map against community norms (see reference/patterns.md).
// Usage: node scripts/map-stats.js map.xml
"use strict";
const fs = require("fs");

const file = process.argv[2];
if (!file) {
  console.error("usage: node scripts/map-stats.js <map.xml>");
  process.exit(2);
}
const xml = fs.readFileSync(file, "utf8");
const objs = [];
for (const m of xml.matchAll(/<(\w+)\s([^>]*?)\/>/gs)) {
  const a = {};
  for (const kv of m[2].matchAll(/(\w+)="([^"]*)"/g)) a[kv[1]] = kv[2];
  objs.push({ t: m[1], a });
}
const of = (t) => objs.filter((o) => o.t === t).map((o) => o.a);
const n = (v) => Number(v || 0);
const count = {};
for (const o of objs) count[o.t] = (count[o.t] || 0) + 1;

const players = of("player");
const boxes = of("box").map((a) => ({ x: n(a.x), y: n(a.y), w: n(a.w), h: n(a.h), m: a.m }));
const floors = boxes.concat(of("door").map((a) => ({ x: n(a.x), y: n(a.y), w: n(a.w), h: n(a.h) })));
const guns = of("gun");
const hints = [];

function floorBelow(x, y, maxGap) {
  let best = null;
  for (const b of floors) {
    if (x >= b.x && x <= b.x + b.w && b.y - y >= 0 && b.y - y <= maxGap) {
      if (best === null || b.y - y < best) best = b.y - y;
    }
  }
  return best;
}

const teams = {};
for (const p of players) teams[p.team] = (teams[p.team] || 0) + 1;
const floating = players.filter((p) => floorBelow(n(p.x), n(p.y), 400) === null).length;
const offFloor = players.filter((p) => {
  const d = floorBelow(n(p.x), n(p.y), 400);
  return d !== null && d > 1;
}).length;
const defib = guns.filter((g) => g.model === "gun_defibrillator").length;
const gunOff = guns.filter((g) => {
  const d = floorBelow(n(g.x), n(g.y), 60);
  return d !== null && d !== 10;
}).length;
const marks = of("inf").map((a) => a.mark);
const hpMismatch = players.filter((p) => p.hea !== p.hmax).length;

console.log(`objects: ${Object.entries(count).map(([k, v]) => `${k}=${v}`).join(" ")}`);
console.log(`players: ${players.length} teams ${JSON.stringify(teams)}; defibrillators ${defib}; marks ${marks.join(",") || "none"}`);

if (players.length > 1 && ![4, 8, 16, 32].includes(players.length)) hints.push(`player count ${players.length}: MP maps usually use 8 or 16`);
if (floating) hints.push(`${floating} player(s) have no floor below`);
if (offFloor) hints.push(`${offFloor} player(s) are not on the floor top (y should equal floor y)`);
if (hpMismatch) hints.push(`${hpMismatch} player(s) have hea != hmax`);
// Race and infection maps (no pickups, or team changes with action 33) skip defibrillators.
const noDefibMode = guns.length === 0 || /_type="33"/.test(xml);
if (players.length > 1 && !noDefibMode && defib < players.length) hints.push(`defibrillators ${defib} < players ${players.length}`);
// DM/TDM: 2 teams alternating by slot, plus the spawn-kit marks.
const sharedGoal = noDefibMode || (count.enemy || 0) > 0 || /_type="(213|453)"/.test(xml);
if (players.length >= 4 && Object.keys(teams).length === 1 && !sharedGoal) hints.push("all players on one team: alternate 2 teams by slot (odd 0 Alpha, even 1 Beta) unless the mode has one shared goal");
if (players.length >= 4 && Object.keys(teams).length <= 2 && !sharedGoal && !marks.includes("dm_slots_on_spawn")) hints.push("no dm_slots_on_spawn / dm_max_guns_on_spawn marks (e.g. pistol + defibrillator: forteam 1,6 and 2)");
if (gunOff) hints.push(`${gunOff} gun(s) near a floor but not 10 above its top`);
if (!marks.includes("sky")) hints.push("no sky engine mark");
const detail = boxes.length + (count.bg || 0) + (count.decor || 0);
if (players.length >= 4 && detail < 40) hints.push(`sparse: ${detail} box+bg+decor; dress rooms (layered bg, cover, decor)`);
if (boxes.length > 4 && !count.bg) hints.push("no bg behind rooms");
if (boxes.length > 4 && !count.lamp) hints.push("no lamps");
// Walkable clearance: floor top to the ceiling above each spawn should be >= 85.
const lowRoof = players.filter((p) => {
  const x = n(p.x), y = n(p.y);
  return boxes.some((b) => x > b.x && x < b.x + b.w && b.y + b.h <= y && y - (b.y + b.h) < 85);
}).length;
if (lowRoof) hints.push(`${lowRoof} spawn(s) with less than 85 headroom`);
// Backgrounds: a larger __priority draws on top; equal priority, later on top. The biggest bg must not cover the rest.
const bgs = of("bg").map((a, i) => ({ i, x: n(a.x), y: n(a.y), w: n(a.w || 10), h: n(a.h || 10), p: n(a.__priority), m: a.m }));
if (bgs.length > 1) {
  const big = bgs.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a));
  const bx0 = Math.min(...bgs.map((b) => b.x)), bx1 = Math.max(...bgs.map((b) => b.x + b.w));
  const by0 = Math.min(...bgs.map((b) => b.y)), by1 = Math.max(...bgs.map((b) => b.y + b.h));
  const backdrop = big.w * big.h >= 0.4 * (bx1 - bx0) * (by1 - by0) && !String(big.m).startsWith("c");
  const hidden = !backdrop ? 0 : bgs.filter((b) => b !== big && b.x >= big.x && b.x + b.w <= big.x + big.w && b.y >= big.y && b.y + b.h <= big.y + big.h &&
    (b.p < big.p || (b.p === big.p && b.i < big.i))).length;
  if (hidden >= 3) hints.push(`largest bg hides ${hidden} bg(s) under it: give it __priority 0 and write it first`);
  const busy = bgs.filter((b) => ["4", "9", "13"].includes(String(b.m)) && b.w * b.h > 0.15 * (bx1 - bx0) * (by1 - by0)).length;
  if (busy) hints.push(`${busy} large bg(s) in m 4/9/13 (rail, rust, rocks): keep those to strips and patches; see the patterns.md bg table`);
  const mats = new Set(bgs.filter((b) => b.m !== "-1").map((b) => b.m)).size;
  if (bgs.length >= 10 && mats < 3) hints.push(`only ${mats} bg material(s): use 3-5 by theme (see patterns.md)`);
}
const offGrid = boxes.filter((b) => b.m !== "-1" && [b.x, b.y, b.w, b.h].some((v) => v % 10)).length;
if (offGrid) hints.push(`${offGrid} textured box(es) off the 10-unit grid`);
const xs = players.map((p) => n(p.x));
if (players.length >= 4) {
  const c = Math.min(...xs) + Math.max(...xs);
  const mirrored = players.filter((p) => players.some((q) => Math.abs(c - n(p.x) - n(q.x)) < 1 && n(p.y) === n(q.y))).length;
  console.log(`spawn mirror axis x=${c / 2}: ${mirrored}/${players.length} mirrored`);
}
const regs = of("region");
const refd = new Set();
for (const o of objs) for (const [k, v] of Object.entries(o.a)) if (k !== "uid" && v.startsWith("#")) refd.add(v);
const deadRegions = regs.filter((r) => (r.use_target || "-1") === "-1" && !refd.has(r.uid)).length;
if (deadRegions) hints.push(`${deadRegions} region(s) unused`);

console.log(hints.length ? "hints:\n- " + hints.join("\n- ") : "hints: none");
