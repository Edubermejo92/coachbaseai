import assert from "node:assert/strict";
import { inicioParte, tiempoPartido } from "../src/relojPartido.js";

assert.deepEqual([1,2,3,4].map(p => inicioParte(p,35)), [0,35,70,85]);
assert.deepEqual([1,2,3,4].map(p => inicioParte(p,45)), [0,45,90,105]);
const cfg = {halfMin:35,added:3};
assert.equal(tiempoPartido(1,cfg,30).leftSecs, 37*60+30);
assert.equal(tiempoPartido(2,cfg,0).dispAbs, "35");
assert.equal(tiempoPartido(2,cfg,36*60).dispAbs, "70+1");
assert.equal(tiempoPartido(2,cfg,39*60).leftSecs, 0);
assert.equal(tiempoPartido(3,cfg,0).endSecs, 18*60);
assert.equal(tiempoPartido(4,cfg,17*60).dispAbs, "100+2");
console.log("8 correctas · 0 fallos");
