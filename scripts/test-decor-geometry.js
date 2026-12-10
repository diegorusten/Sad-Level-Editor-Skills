"use strict";

const assert = require("node:assert/strict"), fs = require("node:fs");
const path = require("node:path");
const {parse, params, transform, geometry, fitVisible, shiftPlacement} = require("./decor-geometry");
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
assert.equal(g("#decor*1").native,true);
assert.ok(g("#decor*1").canvas);
const custom=geometry({model:"s12",x:"10",y:"20"},[],{
  s12:{size:[200,100],canvas_origin:[-10,-20],visible_bounds:[5,5,180,90],status:"measured"}
});
assert.deepEqual(custom.canvas.aabb,[0,0,200,100]);
assert.deepEqual(custom.visibleBounds.aabb,[5,5,180,90]);
const column=geometry({model:"column_blue",x:"0",y:"0",u:"100",sx:"-2"},[]);
assert.deepEqual(column.imageSize,[40,119.5]);
assert.deepEqual(column.canvasOrigin,[-19.95,-59.65]);
assert.equal(column.params.u,0);
assert.deepEqual(column.visibleBounds.aabb,[-40.1,-59.65,39.9,59.85]);
assert.deepEqual(shiftPlacement(column,-4,3),{x:-4,y:3});
const fit=fitVisible({model:"column_blue"},[],"height",240);
const bounds=fit.geometry.placementBounds.aabb;
assert.ok(Math.abs(bounds[3]-bounds[1]-240)<0.001);
const chair=geometry({model:"s12",sx:"2",sy:"1"},[],{
  s12:{size:[200,300],canvas_origin:[0,0],visible_bounds:[10,15,190,270],status:"measured"}
});
assert.deepEqual(chair.placementBounds.aabb,[20,15,380,270]);
assert.deepEqual(shiftPlacement(chair,-4,0),{u:-2,v:0});
const ball=fitVisible({model:"s12"},[],"height",15,{
  s12:{size:[200,300],canvas_origin:[0,0],visible_bounds:[10,15,190,270],status:"measured"}
});
assert.ok(Math.abs(ball.geometry.placementBounds.aabb[3]-ball.geometry.placementBounds.aabb[1]-15)<0.001);
const {checkWallGrid}=require("./check-wall-grid");
const walls=parse('<box uid="#good" x="-10" y="20" w="100" h="40" m="0"/><box uid="#bad" x="4" y="20" w="100" h="40" m="0"/><box x="4" y="3" w="7" h="8" m="-1"/><door uid="#door" x="4" y="3" w="7" h="8"/>');
assert.deepEqual(checkWallGrid(walls),[{uid:"#bad",tagIndex:1,offGrid:["x=4"]}]);
console.log("Decoration geometry tests passed");
