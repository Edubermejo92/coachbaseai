/* Minutos estimados de la temporada.
   Edu prepara la convocatoria y el once de cada jornada, pero no lleva el
   partido con «Iniciar partido»: sin acta no había minutos y «Menos
   participación» salía vacía. Acordado: si no se edita a mano, TODOS los
   convocados de un partido han jugado y cada uno cuenta 35 minutos; sin
   convocatoria guardada, cuentan los del once de la alineación; si ese
   partido tiene acta, manda el acta. */
import { minutosRegistrados, participacionRegistrada, minutosEstimadosDe, minutosConEstimacion, partidosEstimados, participaEn, MIN_ESTIMADOS_PARTIDO } from "../src/estadisticas.js";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

const santi = { id: 1, rec: "recSANTI", d: 1, n: "Santiago" };
const enrique = { id: 5, rec: "recENRI", d: 5, n: "Enrique" };
const matti = { id: 6, rec: "recMATTI", d: 6, n: "Matti" };
const suplente = { id: 8, rec: "recSUPLE", d: 8, n: "Suplente" };
const sinNube = { id: 9, d: 9, n: "Alta sin subir" };

/* Tres jornadas con el once guardado (como en el Infantil B real). */
const alineaciones = {
  recJ6: { fecha: "2026-10-31", j: "6", lineup: { GK: "recSANTI", L0_0: "recENRI", L1_1: "recMATTI" } },
  recJ7: { fecha: "2026-11-07", j: "7", lineup: { GK: "recOTRO", L0_0: "recENRI", L1_1: "recMATTI" } },
  recJ9: { fecha: "2026-11-21", j: "9", lineup: { GK: "recSANTI", L0_0: "recENRI", L2_0: "9" } },
};

dice("se estiman 35 minutos por partido", MIN_ESTIMADOS_PARTIDO === 35);

/* ---- Solo alineaciones: cuenta el once ---- */
const soloOnce = { alineaciones, convocatorias: [], historial: [] };
dice("Enrique, en el once de las tres: 105 min", minutosEstimadosDe(soloOnce, enrique) === 105, String(minutosEstimadosDe(soloOnce, enrique)));
dice("Santiago, en dos: 70 min", minutosEstimadosDe(soloOnce, santi) === 70);
dice("un suplente sin convocatoria guardada: 0", minutosEstimadosDe(soloOnce, suplente) === 0);
dice("un jugador sin rec se encuentra por su id", minutosEstimadosDe(soloOnce, sinNube) === 35);

/* ---- Con convocatoria: todos los convocados han jugado ---- */
const conConv = {
  alineaciones,
  convocatorias: [
    { Fecha: "2026-10-31", Convocados: ["recSANTI", "recENRI", "recMATTI", "recSUPLE"] }, /* nube */
    { fecha: "2026-11-07", recs: ["recENRI", "recMATTI", "recSUPLE"], ids: ["5", "6", "8"] }, /* móvil, con recs */
    { fecha: "2026-11-14", ids: ["1", "8"] }, /* móvil, antiguo: solo puestos */
  ],
  historial: [],
};
dice("el suplente convocado cuenta en esos partidos: 3 × 35", minutosEstimadosDe(conConv, suplente) === 105, String(minutosEstimadosDe(conConv, suplente)));
dice("Santiago no convocado el 7 nov no suma ese día (J6 + 14 nov + J9)", minutosEstimadosDe(conConv, santi) === 105, String(minutosEstimadosDe(conConv, santi)));
dice("con convocatoria, cuenta la convocatoria y no el once de ese día", !participaEn(partidosEstimados(conConv).find((e) => e.clave === "2026-11-07"), { id: 77, rec: "recOTRO" }));
dice("un partido sin alineación pero con convocatoria también cuenta", partidosEstimados(conConv).some((e) => e.clave === "2026-11-14"));
dice("cuatro partidos en total (uno por fecha)", partidosEstimados(conConv).length === 4, String(partidosEstimados(conConv).length));

/* ---- Lo que manda sobre la estimación ---- */
const historial = [{ partido: "recJ7", fecha: "2026-11-07", jugadores: [{ rec: "recENRI", minutos: 50, titular: true }] }];
const conActa = { ...conConv, historial };
dice("un partido con acta no se estima", !partidosEstimados(conActa).some((e) => e.clave === "2026-11-07"));
const r = minutosConEstimacion(conActa, enrique);
dice("Enrique: 50 del acta + 70 estimados (J6 y J9)", r.minutos === 120 && r.estimados === 70, JSON.stringify(r));
const aMano = { ...enrique, ajustes: JSON.stringify({ minutos: 200 }) };
const r2 = minutosConEstimacion(conActa, aMano);
dice("editado a mano: manda lo puesto (acta + a mano), sin estimar", r2.minutos === 250 && r2.estimados === 0, JSON.stringify(r2));
const porFecha = { alineaciones, convocatorias: [], historial: [{ fecha: "2026-10-31", jugadores: [{ rec: "recSANTI", minutos: 70 }] }] };
dice("un acta sin enlazar a la jornada se reconoce por la fecha", minutosEstimadosDe(porFecha, santi) === 35);

dice("con datos vacíos o rotos, 0", minutosEstimadosDe({}, santi) === 0 && minutosEstimadosDe(undefined, santi) === 0
  && minutosEstimadosDe({ alineaciones: { x: null, y: { lineup: null } }, convocatorias: [null, { Fecha: "mal" }] }, santi) === 0);

const a={rec:"a",d:2}, b={rec:"b",d:3}, c={rec:"c",d:4};
const actas=[{jugadores:[{...a,minutos:0},{...b,minutos:43},{...c,minutos:null}]}];
dice("un cero explícito es distinto de no tener datos", minutosRegistrados(actas,a)===0 && minutosRegistrados(actas,c)===null);
dice("nunca atribuir los minutos de otro jugador con el mismo dorsal", minutosRegistrados(actas,{rec:"otro",d:3})===null);
dice("sin actas ni ajustes no se compara", participacionRegistrada([], [a,b]).orden.length===0);
dice("un registro incompleto no genera un ranking", participacionRegistrada(actas,[a,b,c]).orden.length===0);
dice("se conservan los ajustes reales", minutosRegistrados(actas,{...b,ajustes:{minutos:7}})===50);
dice("los apoyos no alteran la comparación", participacionRegistrada(actas,[b,a,{...c,apoyo:true}]).orden.map(f=>f.min).join()==="0,43");
console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
