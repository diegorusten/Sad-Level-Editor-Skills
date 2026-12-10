"use strict";

const fs = require("node:fs");
const {parse} = require("./decor-geometry");
const GRID = 10;
const defaults = {x:0,y:0,w:10,h:10};

function checkWallGrid(tags) {
  return tags.flatMap((tag,index)=>{
    if(tag.tag!=="box" || Number(tag.m??0)===-1) return [];
    const fields = Object.entries(defaults).filter(([key,def])=>{
      const value=Number(tag[key]??def);
      return !Number.isFinite(value) || Math.abs(value/GRID-Math.round(value/GRID))>1e-9;
    }).map(([key,def])=>key+"="+(tag[key]??def));
    return fields.length ? [{uid:tag.uid??null,tagIndex:index,offGrid:fields}] : [];
  });
}

if (require.main===module) {
  const file=process.argv[2];
  if(!file) { console.error("Usage: node scripts/check-wall-grid.js map.xml"); process.exitCode=2; }
  else {
    try {
      const issues=checkWallGrid(parse(fs.readFileSync(file,"utf8")));
      console.log(JSON.stringify({texturedWallGrid:GRID,violations:issues},null,2));
      if(issues.length) process.exitCode=1;
    } catch(error) {console.error(error.message);process.exitCode=2;}
  }
}
module.exports={checkWallGrid};
