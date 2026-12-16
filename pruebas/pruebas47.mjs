/* El historial debe seguir siendo consultable cuando cambia el mes o la versión. */
import assert from "node:assert/strict";
import { historial, meses, novedadesDelMes } from "../src/novedadesMes.js";

assert.deepEqual(meses, [...new Set(historial.map(n => n.fecha.slice(0,7)))].sort().reverse());
for (const n of historial) {
  assert.equal(new Date(n.fecha).toISOString().slice(0,10), n.fecha);
  assert.match(n.version, /^\d+\.\d+\.\d+$/);
  for (const idioma of ["es","en","pt","fr","de"]) assert.ok(n[idioma]?.trim(), n.version+" "+idioma);
}
for (const mes of meses) {
  const dias = novedadesDelMes(mes);
  const fechas = dias.map(([fecha]) => fecha);
  assert.deepEqual(fechas, [...new Set(fechas)].sort().reverse());
  for (const [fecha, entradas] of dias) {
    assert.equal(fecha.slice(0,7), mes);
    assert.deepEqual(entradas, historial.filter(n => n.fecha === fecha));
  }
}
assert.deepEqual(novedadesDelMes("1900-01"), []);
assert.deepEqual(novedadesDelMes("2026-12").find(([dia])=>dia==="2026-12-16")[1]
  .filter(n => n.version==="3.25.8").length, 2);
console.log("7 correctas · 0 fallos");
