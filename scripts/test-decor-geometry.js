"use strict";

const assert = require("node:assert/strict"), fs = require("node:fs");
const path = require("node:path");
const {parse, params, transform, geometry} = require("./decor-geometry");
const tags = parse(fs.readFileSync(path.join(__dirname,"../examples/decoration-calibration.xml"),"utf8"));
const images = tags.filter(t=>t.tag==="image");
const decors = tags.filter(t=>t.tag==="decor");
const byId = uid => decors.find(d=>d.uid===uid);
const g = uid => geometry(byId(uid),images);
assert.equal(decors.length,16);
assert.deepEqual(g("#capsule").imageSize,[510,818]);
assert.deepEqual(g("#capsule_glass").imageSize,[309,708]);
assert.deepEqual(g("#capsule0.5").canvas.aabb,[11,1101,266,1510]);
assert.deepEqual(g("#capsule-1").canvas.aabb,[-1124,9,-614,827]);
assert.deepEqual(g("#capsule-1Y").canvas.aabb,[33,-1244,543,-426]);
assert.deepEqual(g("#capsule90DEGREES ROTATION").canvas.aabb,[-4938,1000,-4120,1510]);
const relative = uid => transform({...params(byId(uid)),x:0,y:0},[0,0]).map(n=>Math.round(n));
assert.deepEqual(relative("#capsule_100offsetX"),[100,0]);
assert.deepEqual(relative("#capsule_100offsetY"),[0,100]);
assert.deepEqual(relative("#capsule90DEGREES ROTATION_-1SCALEY*1"),[100,100]);
assert.deepEqual(relative("#capsule90DEGREES ROTATION_-1SCALEX*1"),[0,50]);
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+" != "+b);
const p = params({x:25,y:50,u:12,v:19,sx:0.5,sy:-1,r:45});
const axis = 123, local = [123,321], point=transform(p,local);
const mirrored=transform({...p,x:2*axis-p.x,r:-p.r,sx:-p.sx},local);
near(mirrored[0],2*axis-point[0]); near(mirrored[1],point[1]);
assert.deepEqual(geometry(byId("#capsule"),[{id:"27439",width:"100",height:"200"}]).imageSize,[100,200]);
assert.equal(geometry(byId("#capsule"),[]).canvas,null);
assert.equal(g("#decor*1").canvas,null);
const custom=geometry({model:"s12",x:"10",y:"20"},[],{
  s12:{size:[200,100],canvas_origin:[-10,-20],visible_bounds:[5,5,180,90],status:"measured"}
});
assert.deepEqual(custom.canvas.aabb,[0,0,200,100]);
assert.deepEqual(custom.visibleBounds.aabb,[5,5,180,90]);
console.log("Decoration geometry tests passed");
