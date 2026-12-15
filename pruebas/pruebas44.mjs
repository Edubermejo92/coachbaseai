import assert from "node:assert/strict";
import { crearNavegacion, editarAccesos, leerHistorial } from "../src/navegacion.js";

const tabs = ["inicio", "jugadores", "pizarra", "partido", "usuarios", "nueva"];
const normal = crearNavegacion(tabs);
assert.deepEqual(normal.grupos.map(g => g.id), ["equipo", "entreno", "partido", "mas"]);
assert.deepEqual(normal.grupos.at(-1).tabs, ["usuarios", "nueva"]);
assert.deepEqual(crearNavegacion(["mihijo"], ["usuarios"]).fijos, ["mihijo"]);
const orden = ["partido", "jugadores", "jugadores", "oculta", "pizarra", "inicio"];
const personalizada = crearNavegacion(tabs, orden);
assert.deepEqual(personalizada.fijos, ["partido", "jugadores", "pizarra", "inicio"]);
assert.deepEqual(personalizada.secundarios.flatMap(g => g.tabs), ["usuarios", "nueva"]);

const inicial = leerHistorial("demo");
const fijado = editarAccesos(inicial, "fijar", orden);
const reset = editarAccesos(fijado, "fijar", null);
const deshecho = editarAccesos(reset, "deshacer");
assert.deepEqual(deshecho.actual, orden);
assert.deepEqual(editarAccesos(deshecho, "rehacer"), reset);
assert.deepEqual(editarAccesos(deshecho, "fijar", tabs).despues, []);
let h = inicial;
for (let i = 0; i < 25; i++) h = editarAccesos(h, "fijar", [String(i)]);
assert.equal(h.antes.length, 20);
console.log("9 correctas");
