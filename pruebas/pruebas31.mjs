/* Avisos propios (?res=avisos-propios y revisarPropios en
   netlify/lib/avisos.mts): quién puede crearlos, quién los ve, y que lleguen
   a los perfiles elegidos, a su hora y una sola vez. Solo con Supabase. */
import { execSync } from "node:child_process";
import fs from "node:fs";
import { fake, login, call } from "./run.mjs";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

if (process.env.PRUEBAS_SUPABASE !== "1") {
  console.log("(solo con PRUEBAS_SUPABASE=1)\n\n0 correctas · 0 fallos");
  process.exit(0);
}

const OUT = new URL("avisos31.tmp.mjs", import.meta.url).pathname;
execSync(`npx esbuild ${new URL("../netlify/lib/avisos.mts", import.meta.url).pathname} --bundle --format=esm --platform=node --target=node20 --outfile=${OUT}`, { stdio: "pipe" });
const A = await import(OUT);
fs.rmSync(OUT);
const q = async (sql, p) => (await fake.pg.query(sql, p)).rows;
await q(`insert into vault.decrypted_secrets values ('vapid_publica', 'BPUBLICA'), ('vapid_privada', 'privada')`);
let enviados = [];
globalThis.__enviarPushPrueba = async (sub, aviso) => { enviados.push({ usuario: sub.usuario, ...aviso }); return "ok"; };
const sub = (n) => ({ endpoint: `https://push.test/${n}`, keys: { p256dh: "p", auth: "a" } });
const deQuien = () => [...new Set(enviados.map((e) => e.usuario))].sort().join(",");

const tEnt = await login("ent@a.com"), tDir = await login("dir@a.com"), tClub = await login("club@a.com"), tDirB = await login("dir@b.com");
for (const [t, n] of [[tEnt, "ent"], [tDir, "dir"], [tClub, "club"], [tDirB, "dirb"]]) await call("?res=push", { method: "POST", token: t, body: { sub: sub(n) } });

/* ---- crear ---- */
let r = await call("?res=avisos-propios", { method: "POST", token: tDir, body: {
  titulo: "Hacer convocatoria", cuerpo: "Mándala por WhatsApp.", roles: ["Entrenador principal", "Inventado"],
  cuando: "antes_partido", dias_antes: 2, hora: "18:00", pestana: "convocatoria" } });
dice("la dirección crea un aviso para todo el club", r.body.ok === true && r.body.aviso?.equipo === null, JSON.stringify(r.body));
dice("solo con perfiles de verdad", JSON.stringify(r.body.aviso?.roles) === '["Entrenador principal"]', JSON.stringify(r.body.aviso?.roles));
const idConv = r.body.aviso?.id;
r = await call("?res=avisos-propios", { method: "POST", token: tDir, body: { titulo: "", roles: ["Delegado"], hora: "10:00" } });
dice("sin título no se crea", r.body.reason === "falta_titulo");
r = await call("?res=avisos-propios", { method: "POST", token: tDir, body: { titulo: "X", roles: [], hora: "10:00" } });
dice("sin perfiles tampoco", r.body.reason === "faltan_roles");
r = await call("?res=avisos-propios", { method: "POST", token: tDir, body: { titulo: "X", roles: ["Delegado"], hora: "25:00" } });
dice("ni con una hora imposible", r.body.reason === "hora_no_valida");
r = await call("?res=avisos-propios", { method: "POST", token: tDir, body: { titulo: "X", roles: ["Delegado"], hora: "10:00", equipo: "recOTRO" } });
dice("la dirección no crea avisos en una categoría de otro club", r.status === 403);
r = await call("?res=avisos-propios", { method: "POST", token: tEnt, body: {
  titulo: "Preparar el entreno", roles: ["Entrenador principal", "Director deportivo"], cuando: "semanal", dia_semana: 1, hora: "09:30", equipo: "recIB" } });
dice("el entrenador crea uno, siempre para su categoría", r.body.ok === true && r.body.aviso?.equipo === "recSEN", JSON.stringify(r.body.aviso));
const idEnt = r.body.aviso?.id;

/* ---- ver ---- */
r = await call("?res=avisos-propios", { token: tDir });
dice("la dirección ve los dos", r.body.avisos?.length === 2 && r.body.avisos.every((a) => a.editable), JSON.stringify(r.body.avisos?.map((a) => [a.titulo, a.editable])));
r = await call("?res=avisos-propios", { token: tEnt });
dice("el entrenador ve el del club (sin poder tocarlo) y el suyo", r.body.avisos?.length === 2 && r.body.avisos.find((a) => a.id === idConv)?.editable === false && r.body.avisos.find((a) => a.id === idEnt)?.editable === true);
r = await call("?res=avisos-propios", { token: tDirB });
dice("otro club no ve nada", r.body.avisos?.length === 0);
r = await call(`?res=avisos-propios&id=${idConv}`, { method: "PATCH", token: tEnt, body: { activo: false } });
dice("el entrenador no apaga el aviso del club", r.status === 403);
r = await call(`?res=avisos-propios&id=${idConv}`, { method: "DELETE", token: tDirB });
dice("ni otro club lo borra", r.status === 403);

/* ---- que lleguen ---- */
/* Partido el sábado 17/10/2026 del Senior A (recSEN, club A); el jueves 15 es dos días antes. */
await q(`insert into partidos (id, fecha, hora, local, visitante, lugar, equipo) values ('recPSAB31', '2026-10-17', '11:30', 'Chamartín', 'Rival FC', 'La Concepción', '{recSEN}')`);
enviados = [];
let n = await A.revisarPropios(new Date("2026-10-15T15:50:00Z")); /* 17:50 en Madrid */
dice("antes de su hora no suena", n === 0 && !enviados.length);
n = await A.revisarPropios(new Date("2026-10-15T16:05:00Z")); /* 18:05 */
dice("a su hora, dos días antes del partido, al entrenador", n === 1 && deQuien() === "recENT", `${n} ${deQuien()}`);
dice("con su texto y el partido", /Mándala por WhatsApp\. El sábado a las 11:30: Chamartín – Rival FC\./.test(enviados[0]?.cuerpo || "") && enviados[0]?.titulo === "Hacer convocatoria" && enviados[0]?.url === "/?tab=convocatoria", JSON.stringify(enviados[0]));
enviados = [];
n = await A.revisarPropios(new Date("2026-10-15T16:10:00Z"));
dice("la siguiente pasada no lo repite", n === 0 && !enviados.length);
n = await A.revisarPropios(new Date("2026-10-15T20:30:00Z")); /* 22:30: pasada la ventana */
dice("ni más tarde", n === 0);

/* Semanal: lunes 19/10/2026 a las 9:30 al entrenador y a la dirección. */
enviados = [];
n = await A.revisarPropios(new Date("2026-10-19T07:35:00Z"));
dice("el semanal suena el lunes a su hora, al entrenador y a la dirección", deQuien() === "recDIR,recENT", deQuien());
enviados = [];
n = await A.revisarPropios(new Date("2026-10-20T07:35:00Z"));
dice("el martes no", !enviados.length);

/* Apagado no suena; y revisarReglas también los manda. */
r = await call(`?res=avisos-propios&id=${idEnt}`, { method: "PATCH", token: tEnt, body: { activo: false } });
dice("el entrenador apaga el suyo", r.body.ok === true);
enviados = [];
await A.revisarPropios(new Date("2026-10-26T07:35:00Z"));
dice("apagado no suena", !enviados.length);
await q(`insert into partidos (id, fecha, hora, local, visitante, lugar, equipo) values ('recPSAB32', '2026-10-24', '', 'Chamartín', 'Otro', '', '{recSEN}')`);
enviados = [];
const h = await A.revisarReglas(new Date("2026-10-22T16:05:00Z"));
dice("la pasada de las reglas incluye los propios", h.propios === 1 && enviados.some((e) => e.titulo === "Hacer convocatoria"), JSON.stringify(h));
r = await call(`?res=avisos-propios&id=${idConv}`, { method: "DELETE", token: tClub });
dice("la cuenta del club lo borra", r.body.ok === true && (await q(`select count(*)::int n from avisos_propios`))[0].n === 1);

/* ---- apagar un aviso para uno mismo ---- */
r = await call("?res=avisos-silenciados", { method: "POST", token: tEnt, body: { tipo: "conv", silenciado: true } });
dice("el entrenador apaga para sí la convocatoria pendiente", r.body.ok === true);
r = await call("?res=avisos-silenciados", { token: tEnt });
dice("y queda apuntado solo para él", JSON.stringify(r.body.tipos) === '["conv"]', JSON.stringify(r.body));
r = await call("?res=avisos-silenciados", { method: "POST", token: tEnt, body: { tipo: "inventado", silenciado: true } });
dice("un tipo que no existe no se apunta", r.body.reason === "tipo_no_valido");
await q(`insert into partidos (id, fecha, hora, local, visitante, lugar, equipo) values ('recPSIL', '2026-11-07', '10:00', 'Chamartín', 'Callado FC', '', '{recSEN}')`);
enviados = [];
let hs = await A.revisarReglas(new Date("2026-11-05T17:10:00Z"));
dice("apagado, la convocatoria pendiente ya no le llega", !enviados.some((e) => e.usuario === "recENT" && e.titulo === "Convocatoria pendiente"), JSON.stringify(hs));
await call("?res=avisos-silenciados", { method: "POST", token: tEnt, body: { tipo: "conv", silenciado: false } });
enviados = [];
hs = await A.revisarReglas(new Date("2026-11-06T11:10:00Z"));
dice("encendido otra vez, le vuelve a llegar", enviados.some((e) => e.usuario === "recENT" && e.titulo === "Convocatoria pendiente"), JSON.stringify(hs));

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
