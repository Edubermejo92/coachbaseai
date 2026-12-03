/* Sugerencias de correo mal escrito (src/correo.js): solo para erratas de
   dominio claras y nunca para un correo que ya está bien. */
import { sugerirCorreo } from "../src/correo.js";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };
const casos = [
  ["laura@gmial.com", "laura@gmail.com"], ["laura@gmal.com", "laura@gmail.com"], ["Laura@Gmail.co", "laura@gmail.com"],
  ["laura@gmail.es", "laura@gmail.com"], ["pepe@hotmal.com", "pepe@hotmail.com"], ["pepe@hotmial.es", "pepe@hotmail.es"],
  ["ana@outlok.com", "ana@outlook.com"], ["ana@yaho.es", "ana@yahoo.es"], ["ana@icloud.con", "ana@icloud.com"],
];
for (const [mal_, bien] of casos) dice(`${mal_} → ${bien}`, sugerirCorreo(mal_) === bien, sugerirCorreo(mal_));
for (const x of ["laura@gmail.com", "coach@clubchamartin.es", "a@b.es", "dir@cdchamartinvergara.com", "sin-arroba", "", "x@hotmail.es"])
  dice(`sin sugerencia para «${x}»`, sugerirCorreo(x) === "", sugerirCorreo(x));
console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
