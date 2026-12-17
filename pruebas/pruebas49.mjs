import assert from "node:assert/strict";
import { marcasDelPartido, textoDirecto } from "../src/directo.js";

const jugadores = [
  {id: 1, rec: "b", n: "Alex", d: 7},
  {id: 2, rec: "a", n: "Leo", d: 9},
];
const gol = {type:"gol", jugadorRec:"a", pid:1, player:"Leo", dorsal:9,
  asist:"Alex", asistRec:"b", asistPid:2, asistDorsal:7};
const tarjeta = {type:"tarjeta", card:"amarilla", player:"Alex", dorsal:7};
const acta = [gol, gol, tarjeta, {...tarjeta, card:"roja"}, {...tarjeta, staff:true},
  {...gol, type:"golRival"}, {...gol, type:"penalti"}];
const antes = marcasDelPartido(acta, jugadores);
assert.deepEqual([...antes.get(2)], [["gol",2]]);
assert.deepEqual([...antes.get(1)], [["asist",2],["amarilla",1],["roja",1]]);
assert.equal(marcasDelPartido(acta.slice(1), jugadores).get(1).get("asist"), 1);
assert.equal(marcasDelPartido([], jugadores).size, 0);
assert.equal(marcasDelPartido([tarjeta], [...jugadores, {...jugadores[0],id:3,rec:"c"}]).size, 0);
assert.equal(marcasDelPartido([{...tarjeta,jugadorRec:"c"}], jugadores).size, 0);
for (const idioma of ["es","en","fr","pt","de"]) {
  const t = textoDirecto(idioma);
  for (const k of ["finPrimera","segunda","finalizar","reanudar","confirmarFin","asistencia"]) assert.ok(t[k]?.trim());
}
console.log("OK · Goles, asistencias, tarjetas, borrado, identidad de jugadores y cinco idiomas");
