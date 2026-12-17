/* Biblioteca de entrenamientos y pizarra (v3.11.0):
   1. Las jugadas que ya existían se montan y se animan EXACTAMENTE igual que
      antes de los cambios del motor (foto en fijas/jugadas-modelo-antes.json).
   2. Cada ejercicio de la biblioteca está completo, es de su categoría, se
      anima sin errores, cada paso del texto es una fase de la animación,
      todo pasa dentro de su espacio y no hay dos animaciones iguales.
   3. La pizarra 2D animada (posicionesEn) arranca y acaba donde el motor.
   4. Copiar a mi club / editar / borrar: solo el cuerpo técnico con permiso
      de entrenamientos y en sus equipos (servidor). */
import fs from "node:fs";
import { construirJugada, pasosDeJugada, posicionesEn, puntoEnRuta } from "../src/jugada3d.js";
import { JUGADAS_MODELO } from "../src/jugadasModelo.js";
import { EJERCICIOS, CATEGORIAS, OBJETIVOS, MATERIAL, textoMaterial } from "../src/biblioteca/index.js";
import { P } from "../src/biblioteca/base.js";
import { SITUACIONES, LISTA_SISTEMAS, SISTEMAS } from "../src/situaciones.js";
import { fake, login, call } from "./run.mjs";

let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

/* ---------- 1. compatibilidad ---------- */
const antes = JSON.parse(fs.readFileSync(new URL("./fijas/jugadas-modelo-antes.json", import.meta.url)));
for (const m of JUGADAS_MODELO) {
  const ahora = { jug: construirJugada(m.tokens, m.acciones, m.balonEn), pasos: pasosDeJugada(m.tokens, m.acciones, m.balonEn) };
  dice(`jugada de ejemplo «${m.id}»: se monta y se anima igual que antes`, JSON.stringify(ahora) === JSON.stringify(antes[m.id]));
}
/* Una jugada guardada a mano (sin `por`, `hacia`, comodines ni `dir`) da
   lo mismo con las opciones nuevas vacías. */
const m0 = JUGADAS_MODELO[0];
dice("opciones vacías = como siempre", JSON.stringify(construirJugada(m0.tokens, m0.acciones, m0.balonEn, {})) === JSON.stringify(antes[m0.id].jug));

/* ---------- 2. la biblioteca ---------- */
const cats = CATEGORIAS.map((c) => c.k), objs = OBJETIVOS.map((o) => o.k);
const porCat = Object.fromEntries(cats.map((k) => [k, EJERCICIOS.filter((e) => e.cat === k)]));
dice("las siete categorías tienen ejercicios", cats.every((k) => porCat[k].length >= 5), cats.map((k) => `${k}:${porCat[k].length}`).join(" "));
dice("al menos 45 ejercicios en total", EJERCICIOS.length >= 45, String(EJERCICIOS.length));
for (const k of cats) {
  const tiene = new Set(porCat[k].map((e) => e.obj));
  const deben = ["calentamiento", "tecnica", "tactica", "fisico", "porteros", "calma", ...(["prebenjamin", "benjamin"].includes(k) ? [] : ["abp"])];
  dice(`${k}: hay de cada objetivo que toca a su edad`, deben.every((o) => tiene.has(o)), deben.filter((o) => !tiene.has(o)).join(","));
}
dice("prebenjamín y benjamín sin balón parado (no es para su edad)", !porCat.prebenjamin.some((e) => e.obj === "abp") && !porCat.benjamin.some((e) => e.obj === "abp"));
const ids = EJERCICIOS.map((e) => e.id), titulos = EJERCICIOS.map((e) => e.titulo.toLowerCase());
dice("ids y títulos únicos", new Set(ids).size === ids.length && new Set(titulos).size === titulos.length);

const firmas = new Map();
let completos = 0, animados = 0, dentro = 0, sinSolapes = 0;
const fallos = { completos: [], animados: [], dentro: [], solapes: [], firmas: [] };
for (const e of EJERCICIOS) {
  const lleno = (v) => Array.isArray(v) ? v.length > 0 && v.every((x) => String(x).trim()) : !!String(v ?? "").trim();
  const campos = ["titulo", "objetivo", "jugadores", "espacio", "pasos", "facil", "dificil", "claves", "errores"];
  const okCampos = campos.every((c) => lleno(e[c])) && cats.includes(e.cat) && objs.includes(e.obj)
    && e.dur >= 5 && e.dur <= 30 && Object.keys(e.material).length > 0 && Object.keys(e.material).every((k) => MATERIAL[k]);
  okCampos ? completos++ : fallos.completos.push(e.id);
  const jug = construirJugada(e.tokens, e.acciones, e.balonEn, { dir: 1 });
  const errores = jug.errores.filter(Boolean);
  (errores.length === 0 && jug.fases.length === e.pasos.length && jug.fases.length >= 2) ? animados++ : fallos.animados.push(`${e.id}(${jug.fases.length}/${e.pasos.length}${errores.length ? " " + errores.join(",") : ""})`);
  const [cx, cy, l, w] = e.zona;
  const z0 = P(cx - l / 2 - 3, cy - w / 2 - 3), z1 = P(cx + l / 2 + 3, cy + w / 2 + 3);
  const fuera = (p) => p.x < z0.x || p.x > z1.x || p.y < z0.y || p.y > z1.y;
  const algoFuera = e.tokens.some(fuera) || jug.estados.some((s) => Object.values(s.pos).some(fuera) || (s.balon && fuera(s.balon)));
  !algoFuera ? dentro++ : fallos.dentro.push(e.id);
  const r = 20 * e.escala, js = e.tokens.filter((x) => ["home", "away", "neutral"].includes(x.type));
  let solapa = false;
  for (let i = 0; i < js.length; i++) for (let k = i + 1; k < js.length; k++) if (Math.hypot(js[i].x - js[k].x, js[i].y - js[k].y) < 2 * r * 0.95) solapa = true;
  !solapa ? sinSolapes++ : fallos.solapes.push(e.id);
  const firma = jug.fases.map((f) => f.acciones.map((i) => e.acciones[i].tipo).sort().join("+")).join("|");
  if (firmas.has(firma)) fallos.firmas.push(`${e.id}=${firmas.get(firma)}`); else firmas.set(firma, e.id);
}
const N = EJERCICIOS.length;
dice("todos con sus campos: objetivo, duración, jugadores, espacio, material, pasos, variantes, claves y errores", completos === N, fallos.completos.join(","));
dice("todos se animan sin errores y con un paso de texto por fase", animados === N, fallos.animados.join(" "));
dice("todo (fichas y balón) pasa dentro del espacio del ejercicio", dentro === N, fallos.dentro.join(","));
dice("ninguna ficha de jugador tapa a otra al empezar", sinSolapes === N, fallos.solapes.join(","));
dice("no hay dos animaciones iguales (secuencia de acciones distinta)", fallos.firmas.length === 0, fallos.firmas.join(" "));
dice("todos tienen conos o setas colocados en la pizarra (el vídeo del ejercicio los enseña)",
  EJERCICIOS.every((e) => e.tokens.some((x) => x.type === "cone" || x.type === "disc")),
  EJERCICIOS.filter((e) => !e.tokens.some((x) => x.type === "cone" || x.type === "disc")).map((e) => e.id).join(","));
dice("todos tienen jugadores que se mueven y balón que viaja", EJERCICIOS.every((e) => {
  const jug = construirJugada(e.tokens, e.acciones, e.balonEn, { dir: 1 });
  return jug.fases.some((f) => f.movs.length) && jug.fases.some((f) => f.segs.length);
}));
dice("el encuadre de cada uno cabe en la pizarra y es 25:16", EJERCICIOS.every((e) => {
  const v = e.encuadre; return v.x >= 0 && v.y >= 0 && v.x + v.w <= 1000.5 && v.y + v.h <= 640.5 && Math.abs(v.w / v.h - 1000 / 640) < 0.03;
}));
dice("material legible", textoMaterial({ conos: 4, balones: 1, escalera: true, setas: "1 por jugador" }).join(" | ") === "4 conos | 1 balón | escaleras de coordinación | setas (1 por jugador)",
  textoMaterial({ conos: 4, balones: 1, escalera: true, setas: "1 por jugador" }).join(" | "));
dice("se puede filtrar por material: cada material de la lista lo usa algún ejercicio", Object.keys(MATERIAL).every((k) => EJERCICIOS.some((e) => e.material[k] != null)),
  Object.keys(MATERIAL).filter((k) => !EJERCICIOS.some((e) => e.material[k] != null)).join(","));

dice("cada ejercicio dice si es de ataque, de defensa o de las dos, con su objetivo en cada fase",
  EJERCICIOS.every((e) => ["ataque", "defensa", "ambas"].includes(e.fase) && (e.fase !== "ataque" || e.enAtaque) && (e.fase !== "defensa" || e.enDefensa) && (e.fase !== "ambas" || (e.enAtaque && e.enDefensa))),
  EJERCICIOS.filter((e) => !e.enAtaque && !e.enDefensa).map((e) => e.id).join(","));
dice("hay ejercicios de ataque y de defensa en todas las categorías desde alevín",
  ["alevin", "infantil", "cadete", "juvenil", "senior"].every((k) => porCat[k].some((e) => e.fase !== "defensa") && porCat[k].some((e) => e.fase !== "ataque")));

const pack = EJERCICIOS.filter((e) => e.premium);
dice("pack PRO: 20 ejercicios avanzados, de alevín a senior, con su fase", pack.length === 20 && pack.every((e) => ["alevin", "infantil", "cadete", "juvenil", "senior"].includes(e.cat) && (e.enAtaque || e.enDefensa)),
  String(pack.length));
dice("las situaciones de partido son PRO", SITUACIONES.every((x) => x.premium === true));
/* ---------- situaciones de partido entre sistemas ---------- */
dice("cuatro sistemas, once jugadores cada uno", LISTA_SISTEMAS.join(" ") === "4-4-2 4-3-3 3-5-2 5-4-1" && LISTA_SISTEMAS.every((k) => SISTEMAS[k].length === 11 && new Set(SISTEMAS[k].map((x) => x[0])).size === 11));
const pares = new Set(SITUACIONES.map((x) => [x.nos, x.ellos].sort().join("|")));
dice("los seis enfrentamientos posibles tienen situaciones", pares.size === 6, [...pares].join(" "));
dice("cada sistema, como «nosotros», tiene contra cada uno de los otros tres una situación en ataque y otra en defensa", LISTA_SISTEMAS.every((k) => {
  const suyas = SITUACIONES.filter((x) => x.nos === k);
  return suyas.length === 6 && LISTA_SISTEMAS.filter((o) => o !== k).every((o) => ["ataque", "defensa"].every((f) => suyas.filter((x) => x.ellos === o && x.fase === f).length === 1));
}));
dice("ids de situación únicos", new Set(SITUACIONES.map((x) => x.id)).size === SITUACIONES.length);
const firmasSit = new Set();
let sitBien = 0;
const sitMal = [];
for (const x of SITUACIONES) {
  const jug = construirJugada(x.tokens, x.acciones, x.balonEn, { dir: 1 });
  const jugadores = x.tokens.filter((t) => t.type !== "ball");
  const enCampo = jug.estados.every((e) => Object.values(e.pos).every((q) => q.x >= 6 && q.x <= 994 && q.y >= 6 && q.y <= 634));
  let solapa = false;
  for (let i = 0; i < jugadores.length; i++) for (let k = i + 1; k < jugadores.length; k++) if (Math.hypot(jugadores[i].x - jugadores[k].x, jugadores[i].y - jugadores[k].y) < 2 * 20 * x.escala * 0.95) solapa = true;
  const firma = jug.fases.map((f) => f.acciones.map((i) => x.acciones[i].tipo).sort().join("+")).join("|");
  const ok1 = jugadores.length === 22 && jug.errores.every((e) => !e) && jug.fases.length === x.pasos.length && enCampo && !solapa && !firmasSit.has(firma)
    && x.titulo && x.objetivo && x.claves?.length && ["ataque", "defensa"].includes(x.fase);
  firmasSit.add(firma);
  ok1 ? sitBien++ : sitMal.push(x.id);
}
dice("las 24 situaciones: 22 jugadores, se animan sin errores, un paso por fase, dentro del campo, sin fichas montadas y sin repetirse", SITUACIONES.length === 24 && sitBien === 24, sitMal.join(","));

/* ---------- 3. pizarra 2D animada ---------- */
let coincide = true;
for (const e of EJERCICIOS.slice(0, 20)) {
  const jug = construirJugada(e.tokens, e.acciones, e.balonEn, { dir: 1 });
  jug.fases.forEach((f, n) => {
    const a0 = posicionesEn(jug, n, 0), a1 = posicionesEn(jug, n, f.dur + 1);
    for (const [id, p] of Object.entries(jug.estados[n].pos)) if (Math.hypot(a0.pos[id].x - p.x, a0.pos[id].y - p.y) > 0.5) coincide = false;
    for (const [id, p] of Object.entries(jug.estados[n + 1].pos)) if (Math.hypot(a1.pos[id].x - p.x, a1.pos[id].y - p.y) > 0.5) coincide = false;
  });
}
dice("la pizarra animada empieza y acaba cada paso donde el motor", coincide);
const ruta = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
dice("puntoEnRuta recorre la ruta por su longitud", JSON.stringify(puntoEnRuta(ruta, 0.75)) === JSON.stringify({ x: 10, y: 5 }));

/* ---------- 4. copiar / editar / borrar en el servidor ---------- */
const tEnt = await login("ent@a.com"), tDir = await login("dir@a.com"), tDirB = await login("dir@b.com");
const bloque = { name: "Rondo 4 contra 1", dur: 12, fase: "inicio", lib: { id: "in-rondo" }, board: { tokens: [] } };
let r = await call("?res=plantillas", { method: "POST", token: tEnt, body: { nombre: "Rondo 4 contra 1", duracion: 12, bloques: [bloque], teamRec: "recSEN", clubRec: "recCLUBA" } });
const recPropio = r.body?.rec;
dice("el entrenador copia un ejercicio a su equipo", r.status === 200 && !!recPropio, JSON.stringify(r.body));
r = await call("?res=plantillas", { method: "POST", token: tEnt, body: { nombre: "Copia compartida", duracion: 12, bloques: [bloque], teamRec: "recSEN", clubRec: "recCLUBA", compartida: true } });
dice("y la comparte con todo su club", r.status === 200 && r.body.ok === true);
r = await call("?res=plantillas", { method: "POST", token: tEnt, body: { nombre: "Ajena", duracion: 12, bloques: [bloque], teamRec: "recOTRO" } });
dice("no puede copiarlo en un equipo de otro club", r.status === 403);
r = await call("?res=plantillas", { method: "POST", token: tEnt, body: { nombre: "Ajena", duracion: 12, bloques: [bloque], teamRec: "recSEN", clubRec: "recCLUBB", compartida: true } });
dice("ni compartirlo con otro club", r.status === 403);
r = await call("?res=plantillas", { method: "POST", token: tDir, body: { nombre: "Para el Senior", duracion: 12, bloques: [bloque], teamRec: "recSEN", clubRec: "recCLUBA", plantilla: false, fecha: "2026-12-10", hora: "19:00" } });
dice("la dirección del club duplica una sesión en otra categoría de su club", r.status === 200 && r.body.ok === true);
const recSesion = r.body?.rec;
/* «Editar entreno» de Inicio: la sesión publicada se actualiza, día y hora
   incluidos, en vez de crear otra para el mismo día. */
r = await call(`?res=plantillas&id=${recSesion}`, { method: "PATCH", token: tEnt, body: { nombre: "Sesión editada", objetivo: "Salida de balón", duracion: 20, bloques: [{ ...bloque, dur: 20 }], fecha: "2026-12-11", hora: "18:00" } });
dice("el entrenador edita la sesión publicada", r.status === 200 && r.body.ok === true, JSON.stringify(r.body));
r = await call("?res=plantillas&team=recSEN&club=recCLUBA", { token: tEnt });
const sesiones = (r.body.records || []).filter((x) => !x.plantilla);
const editada = sesiones.find((x) => x.rec === recSesion);
dice("se actualiza la misma sesión (no se crea otra)", sesiones.length === 1 && editada?.fecha === "2026-12-11" && editada?.hora === "18:00" && editada?.duracion === 20 && editada?.objetivo === "Salida de balón", JSON.stringify(sesiones));
r = await call(`?res=plantillas&id=${recSesion}`, { method: "PATCH", token: tEnt, body: { fecha: "Viernes 11" } });
r = await call("?res=plantillas&team=recSEN&club=recCLUBA", { token: tEnt });
dice("una fecha que no es fecha no borra la que había", (r.body.records || []).find((x) => x.rec === recSesion)?.fecha === "2026-12-11");
r = await call("?res=plantillas", { method: "POST", body: { nombre: "Sin sesión", teamRec: "recSEN" } });
dice("sin sesión no se copia nada", r.status === 401);
r = await call(`?res=plantillas&id=${recPropio}`, { method: "PATCH", token: tEnt, body: { nombre: "Rondo 4 contra 1 (nuestro)", bloques: [{ ...bloque, dur: 15 }], duracion: 15 } });
dice("el entrenador edita su copia", r.status === 200);
r = await call("?res=plantillas&team=recSEN&club=recCLUBA", { token: tEnt });
const copia = (r.body.records || []).find((x) => x.rec === recPropio);
dice("la copia editada guarda sus cambios", copia?.nombre === "Rondo 4 contra 1 (nuestro)" && copia?.duracion === 15 && JSON.parse(copia.bloques)[0].dur === 15, JSON.stringify(copia));
r = await call(`?res=plantillas&id=${recPropio}`, { method: "PATCH", token: tDirB, body: { nombre: "Pirateada" } });
dice("el director de otro club no puede editarla", r.status === 403);
r = await call(`?res=plantillas&id=${recPropio}&usar=1`, { method: "PATCH", token: tDirB });
dice("contar un uso no cambia el guion y no pide permiso de edición", r.status === 200);
const borrarEntreno = (id, token, team = "recSEN") =>
  call(`?res=plantillas&id=${id}&sesion=1&team=${team}`, {method:"DELETE",token});
dice("un equipo ajeno no puede eliminar el entreno", (await borrarEntreno(recSesion, tDirB)).status === 403);
dice("el borrado comprueba la categoría elegida", (await borrarEntreno(recSesion, tDir, "recIB")).status === 403);
dice("el borrado de entrenos protege las plantillas", (await borrarEntreno(recPropio, tEnt)).status === 403);
dice("se elimina la sesión del equipo", (await borrarEntreno(recSesion, tEnt)).body.ok === true);
r = await call("?res=plantillas&team=recSEN&club=recCLUBA", {token:tEnt});
dice("al volver a cargar no aparece el entreno y se conserva la plantilla", !r.body.records.some(x=>x.rec===recSesion) && r.body.records.some(x=>x.rec===recPropio));
r = await call(`?res=plantillas&id=${recPropio}`, { method: "DELETE", token: tDirB });
dice("ni borrarla", r.status === 403);
r = await call(`?res=plantillas&id=${recPropio}`, { method: "DELETE", token: tDir });
dice("la dirección de su club sí puede borrarla", r.status === 200);

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
