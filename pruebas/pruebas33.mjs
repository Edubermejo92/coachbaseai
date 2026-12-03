/* La lista de clubes de Madrid del registro (src/clubesMadrid.js): sin
   repetidos y en orden alfabético por el nombre propio, sin las siglas. */
import { CLUBES_MADRID, ordenClub } from "../src/clubesMadrid.js";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };
const claves = CLUBES_MADRID.map(ordenClub);
dice("en orden alfabético por el nombre propio", claves.every((k, i) => i === 0 || claves[i - 1].localeCompare(k, "es") <= 0));
const n = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\./g, "").trim();
dice("sin repetidos", new Set(CLUBES_MADRID.map(n)).size === CLUBES_MADRID.length);
dice("las siglas no cuentan para ordenar", ordenClub("C.D. Canillas") === "canillas" && ordenClub("AD Alcorcón") === "alcorcon" && ordenClub("Club Atlético de Madrid") === "atletico de madrid");
dice("están el Chamartín Vergara y los clubes que ya había", ["Club Deportivo Chamartín Vergara 1995", "CD Ursaria", "Rivas Fútbol Club", "Real Madrid CF"].every((x) => CLUBES_MADRID.includes(x)));
console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
