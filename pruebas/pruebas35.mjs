/* Asistencia y pase de lista guardados por jugador (rec), no por puesto.
   Hasta la v3.15 cada marca iba con el `id` del jugador, que es su puesto
   en la plantilla: borrar a uno del medio pasaba sus marcas al de al lado
   al volver a cargar. Ver src/asistencia.js. */
import { porId, paraGuardar, quedanPuestos, claveJugador, esPuesto, marcaGuardada } from "../src/asistencia.js";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };
const J = (s) => JSON.stringify(s);

/* Plantilla tal y como la monta la app: id = puesto (1, 2, 3…). */
const plantilla = [
  { id: 1, rec: "recANA", n: "Ana" },
  { id: 2, rec: "recBEA", n: "Bea" },
  { id: 3, rec: "recCAR", n: "Carla" },
  { id: 4, rec: "recDAN", n: "Dani" },
];

/* ---- Lo que se marca en pantalla (por id) se guarda por rec ---- */
const pantalla = { "2026-12-01": { 1: "presente", 2: "enfermedad", 3: "presente", 4: "presente" } };
const guardado = paraGuardar(pantalla, {}, plantilla);
dice("se guarda con el rec de cada jugador", J(guardado) === J({ "2026-12-01": { recANA: "presente", recBEA: "enfermedad", recCAR: "presente", recDAN: "presente" } }), J(guardado));
dice("y se lee igual que se marcó", J(porId(guardado, plantilla)) === J({ "2026-12-01": { 1: "presente", 2: "enfermedad", 3: "presente", 4: "presente" } }), J(porId(guardado, plantilla)));

/* ---- El caso que se quería arreglar: se borra a Bea (puesto 2) ----
   Al volver a cargar, los de detrás corren un puesto. */
const sinBea = [
  { id: 1, rec: "recANA", n: "Ana" },
  { id: 2, rec: "recCAR", n: "Carla" },
  { id: 3, rec: "recDAN", n: "Dani" },
];
const vista = porId(guardado, sinBea);
dice("tras borrar a Bea, Carla (ahora puesto 2) conserva SU marca, no la de Bea", vista["2026-12-01"]["2"] === "presente", J(vista));
dice("y nadie hereda la enfermedad de Bea", !Object.values(vista["2026-12-01"]).includes("enfermedad"), J(vista));
/* Lo antiguo hacía justo esto: */
const antiguo = { "2026-12-01": { 1: "presente", 2: "enfermedad", 3: "presente", 4: "presente" } };
dice("(con la clave antigua de puesto, Carla habría salido enferma)", porId(antiguo, sinBea)["2026-12-01"]["2"] === "enfermedad");

/* ---- Al guardar de nuevo, las marcas de Bea no se pierden ---- */
const otraVez = paraGuardar({ ...vista, "2026-12-02": { 1: "presente" } }, guardado, sinBea);
dice("las marcas de quien ya no está se conservan al guardar", otraVez["2026-12-01"].recBEA === "enfermedad", J(otraVez));
dice("y el día nuevo se guarda por rec", J(otraVez["2026-12-02"]) === J({ recANA: "presente" }), J(otraVez["2026-12-02"]));
dice("quitar una marca en pantalla la quita de lo guardado", !("recANA" in paraGuardar({ "2026-12-01": { 2: "presente" } }, guardado, sinBea)["2026-12-01"]));

/* ---- Lo guardado antes (por puesto) se lee como siempre y se convierte ---- */
dice("lo antiguo se sigue leyendo por puesto", J(porId(antiguo, plantilla)) === J(antiguo), J(porId(antiguo, plantilla)));
dice("quedan puestos por convertir", quedanPuestos(antiguo, plantilla) === true);
const convertido = paraGuardar(porId(antiguo, plantilla), antiguo, plantilla);
dice("se convierte a rec con la plantilla de ese equipo", J(convertido) === J(guardado), J(convertido));
dice("y ya no queda nada por puesto", quedanPuestos(convertido, plantilla) === false);
dice("sin plantilla cargada no se convierte nada", quedanPuestos(antiguo, []) === false);

/* ---- Una app sin actualizar escribe por puesto encima de lo nuevo ---- */
const mezclado = { "2026-12-01": { recANA: "presente", 1: "lesion" } };
dice("si hay las dos para el mismo jugador, manda la de puesto (la más nueva)", porId(mezclado, plantilla)["2026-12-01"]["1"] === "lesion", J(porId(mezclado, plantilla)));

/* ---- Sin rec (alta sin red todavía, o la demo): por id ---- */
const conAlta = [...plantilla, { id: 5, n: "Eva (sin subir)" }];
const g2 = paraGuardar({ "2026-12-03": { 5: "presente" } }, {}, conAlta);
dice("un jugador sin rec se guarda por su id", J(g2) === J({ "2026-12-03": { 5: "presente" } }), J(g2));
dice("claveJugador: rec si lo tiene, id si no", claveJugador(plantilla[0]) === "recANA" && claveJugador({ id: 7 }) === "7");
dice("esPuesto distingue puestos de recs", esPuesto("12") && !esPuesto("recABC") && !esPuesto("rec12"));

/* ---- Datos raros: no rompen ---- */
dice("con datos vacíos o rotos devuelve vacío", J(porId(null, plantilla)) === "{}" && J(paraGuardar(undefined, null, null)) === "{}" && J(porId({ x: null, y: 3 }, plantilla)) === "{}");

/* ---- marcaGuardada: la usa quien solo tiene lo guardado ---- */
dice("marcaGuardada lee por rec", marcaGuardada({ recANA: "presente" }, "recANA", 1) === "presente");
dice("marcaGuardada lee por puesto lo antiguo", marcaGuardada({ 1: "lesion" }, "recANA", 1) === "lesion");
dice("marcaGuardada sin marca devuelve vacío", marcaGuardada({}, "recANA", 1) === "" && marcaGuardada(null, "recANA", 1) === "");

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
