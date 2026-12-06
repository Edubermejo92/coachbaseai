/* Biblioteca de entrenamientos de CoachBase: todos los ejercicios, por
   categoría. Se carga aparte (import()) al abrir la Biblioteca: no pesa en
   el resto de la app. Ver base.js para el formato. */
import prebenjamin from "./prebenjamin.js";
import benjamin from "./benjamin.js";
import alevin from "./alevin.js";
import infantil from "./infantil.js";
import cadete from "./cadete.js";
import juvenil from "./juvenil.js";
import senior from "./senior.js";
import premium from "./premium.js";
import { FASES_EJERCICIO, faseDe } from "./fases.js";
export { CATEGORIAS, OBJETIVOS, MATERIAL, textoMaterial } from "./base.js";
export { FASES } from "./fases.js";

/* Cada uno con su fase del juego (ataque, defensa o las dos) y lo que se
   busca en cada una (fases.js). */
/* Los del pack PRO (premium.js) traen su fase dentro (enAtaque/enDefensa). */
export const EJERCICIOS = [...prebenjamin, ...benjamin, ...alevin, ...infantil, ...cadete, ...juvenil, ...senior, ...premium]
  .map((e) => { const f = FASES_EJERCICIO[e.id] || { ataque: e.enAtaque, defensa: e.enDefensa }; return { ...e, fase: faseDe(f), enAtaque: f.ataque || "", enDefensa: f.defensa || "" }; });
