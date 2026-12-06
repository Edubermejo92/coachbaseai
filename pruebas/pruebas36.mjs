/* Minutos estimados con las alineaciones guardadas de cada partido.
   Edu lleva la alineación de cada jornada en Alineación, pero no el partido
   con «Iniciar partido»: sin acta no hay minutos reales y «Menos
   participación» salía vacía. Acordado: cada partido de titular cuenta 35
   minutos estimados; si ese partido tiene acta, manda el acta. */
import { minutosEstimadosDe, partidosSoloAlineacion, titularEn, MIN_ESTIMADOS_TITULAR, minutosDe } from "../src/estadisticas.js";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

const santi = { id: 1, rec: "recSANTI", d: 1, n: "Santiago" };
const enrique = { id: 5, rec: "recENRI", d: 5, n: "Enrique" };
const matti = { id: 6, rec: "recMATTI", d: 6, n: "Matti" };
const sinNube = { id: 9, d: 9, n: "Alta sin subir" };

/* Tres jornadas con el once guardado (como en el Infantil B real). */
const alin = {
  recJ6: { fecha: "2026-10-31", j: "6", lineup: { GK: "recSANTI", L0_0: "recENRI", L1_1: "recMATTI" } },
  recJ7: { fecha: "2026-11-07", j: "7", lineup: { GK: "recOTRO", L0_0: "recENRI", L1_1: "recMATTI" } },
  recJ9: { fecha: "2026-11-21", j: "9", lineup: { GK: "recSANTI", L0_0: "recENRI", L2_0: "9" } },
};

dice("se estiman 35 minutos por partido", MIN_ESTIMADOS_TITULAR === 35);
dice("Enrique, titular en las tres: 105 min", minutosEstimadosDe(alin, [], enrique) === 105, String(minutosEstimadosDe(alin, [], enrique)));
dice("Santiago, titular en dos: 70 min", minutosEstimadosDe(alin, [], santi) === 70);
dice("Matti, titular en dos: 70 min", minutosEstimadosDe(alin, [], matti) === 70);
dice("quien no sale en ningún once: 0", minutosEstimadosDe(alin, [], { id: 3, rec: "recNADIE" }) === 0);
dice("un jugador sin rec se encuentra por su id", titularEn(alin.recJ9, sinNube) && minutosEstimadosDe(alin, [], sinNube) === 35);
dice("un rec que es solo cifras no confunde a otro por id", !titularEn({ lineup: { a: "recSANTI" } }, { id: 1 }));

/* Si un partido se llevó con la app, manda el acta: no se suma dos veces. */
const historial = [{ partido: "recJ7", fecha: "2026-11-07", jugadores: [{ rec: "recENRI", minutos: 50, titular: true }] }];
dice("el partido con acta no cuenta como estimado", partidosSoloAlineacion(alin, historial).map((a) => a.partido).join(",") === "recJ6,recJ9");
dice("Enrique: 50 del acta + 70 estimados", minutosDe(historial, enrique) + minutosEstimadosDe(alin, historial, enrique) === 120);
const porFecha = [{ fecha: "2026-10-31", jugadores: [{ rec: "recSANTI", minutos: 70 }] }];
dice("un acta sin enlazar a la jornada se reconoce por la fecha", minutosEstimadosDe(alin, porFecha, santi) === 35);

dice("con datos vacíos o rotos, 0", minutosEstimadosDe(null, null, santi) === 0 && minutosEstimadosDe({ x: null, y: { lineup: null } }, [], santi) === 0);

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
