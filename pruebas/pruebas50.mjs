import assert from "node:assert/strict";
import { mismaSesion, textosEliminar } from "../src/eliminarEntreno.js";

const meta = {fecha:"2026-12-17", hora:"18:30", objetivo:"Rondo"};
const bloques = [{id:1, name:"Rondo", dur:15}];
const sesion = {...meta, rec:"recA", bloques:JSON.stringify(bloques)};
assert.ok(mismaSesion(sesion, {...meta, pubRec:"recA", objetivo:"Editado"}, []));
assert.ok(!mismaSesion(sesion, {...meta, pubRec:"recB"}, bloques));
assert.ok(mismaSesion(sesion, meta, [{...bloques[0], id:2}]));
assert.ok(!mismaSesion(sesion, {...meta, hora:"19:30"}, bloques));
assert.ok(!mismaSesion(sesion, {...meta, objetivo:"Pases"}, bloques));
assert.ok(!mismaSesion(sesion, meta, [{...bloques[0], dur:25}]));
assert.ok(!mismaSesion({...sesion, bloques:""}, meta, bloques));
for (const lang of ["es","en","pt","fr","de"]) {
  const tx = textosEliminar(lang);
  assert.notEqual(tx.sesion,tx.borrador);
  assert.ok(Object.values(tx).every(x=>x?.trim()));
}
console.log("OK · Publicación, borrador, otras sesiones del mismo día y cinco idiomas");
