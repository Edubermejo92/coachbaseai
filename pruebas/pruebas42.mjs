/* Asistente IA (chat PRO con Claude Haiku): qué se le manda a la IA, quién
   puede usarlo y el cupo del mes. Sin red: Supabase de mentira (PGlite con
   las migraciones de verdad) y una API de Anthropic de mentira que guarda lo
   que recibe para comprobar que no lleva nombres ni datos de salud. */
import { execSync } from "node:child_process";
import { crearFakeSupabase, SB } from "./fakesupabase.mjs";
import { T } from "./fakeair.mjs";

let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };
const tmp = (n) => new URL(n, import.meta.url).pathname;

/* ================= 1. Piezas puras ================= */
execSync(`npx esbuild ${tmp("../netlify/lib/chat-ia.mts")} --bundle --format=esm --platform=node --target=node20 --outfile=${tmp("chatlib.tmp.mjs")}`, { stdio: "pipe" });
const L = await import(tmp("chatlib.tmp.mjs"));

const plantilla = [
  { rec: "recA", nombre: "Santiago Bonilla Ruiz", dorsal: 7 },
  { rec: "recB", nombre: "Enrique López", dorsal: 4 },
  { rec: "recC", nombre: "Santiago Pérez", dorsal: 11 },
  { rec: "recD", nombre: "Francisco de la Torre", dorsal: 1 },
];
const s = L.crearSeudonimos(plantilla);
dice("códigos por dorsal (JG01 el 1, JG02 el 4…)", s.codigoDe("recD") === "JG01" && s.codigoDe("recB") === "JG02" && s.codigoDe("recA") === "JG03" && s.codigoDe("recC") === "JG04");
dice("«Santiago Bo» (apellido abreviado) → su código", s.seudonimizar("¿Cuántos minutos lleva Santiago Bo?") === "¿Cuántos minutos lleva JG03?", s.seudonimizar("¿Cuántos minutos lleva Santiago Bo?"));
dice("nombre completo, sin tildes ni mayúsculas", s.seudonimizar("santiago bonilla ruiz y SANTIAGO PEREZ") === "JG03 y JG04", s.seudonimizar("santiago bonilla ruiz y SANTIAGO PEREZ"));
dice("nombre de pila único → código («enrique y Francisco»)", s.seudonimizar("enrique y Francisco") === "JG02 y JG01");
dice("apellido único → código («Lopez», «Torre»)", s.seudonimizar("Lopez o Torre") === "JG02 o JG01");
dice("un nombre de pila repetido no se adivina («Santiago» a secas)", s.seudonimizar("Santiago juega") === "Santiago juega");
dice("no toca palabras que solo contienen el nombre", s.seudonimizar("Enriqueta y Torreón") === "Enriqueta y Torreón");
const s2 = L.crearSeudonimos([{ rec: "r1", nombre: "Jugador 1", dorsal: 1 }, { rec: "r7", nombre: "Jugador 7", dorsal: 7 }, { rec: "r17", nombre: "Jugador 17", dorsal: 17 }, { rec: "h1", nombre: "Hugo Martín", dorsal: 20 }, { rec: "h2", nombre: "Hugo Martínez", dorsal: 21 }]);
dice("nombres que comparten palabra: cada uno el suyo («Jugador 7» ≠ «Jugador 17»)", s2.seudonimizar("¿Y Jugador 7, Jugador 17 y jugador 1?") === "¿Y JG02, JG03 y JG01?", s2.seudonimizar("¿Y Jugador 7, Jugador 17 y jugador 1?"));
dice("una abreviatura que vale para dos no se adivina («Hugo Mart»)", s2.seudonimizar("Hugo Mart juega") === "Hugo Mart juega" && s2.seudonimizar("Hugo Martínez juega") === "JG05 juega" && s2.seudonimizar("Hugo Martin juega") === "JG04 juega", s2.seudonimizar("Hugo Mart juega") + " / " + s2.seudonimizar("Hugo Martin juega"));
dice("«Jugador» a secas (de todos) no se toca", s2.seudonimizar("cada Jugador cuenta") === "cada Jugador cuenta");
dice("restaurar pone el nombre de la ficha", s.restaurar("JG03 y JG02, con JG99") === "Santiago Bonilla Ruiz y Enrique López, con JG99");

const hoy = "2026-12-12";
const acta = {
  fecha: "2026-12-06", rival: "A.D. Esperanza", casa: true, us: 3, them: 1,
  jugadores: [
    { rec: "recA", d: 7, n: "Santiago Bonilla Ruiz", titular: true, minutos: 70, goles: 2 },
    { rec: "recB", d: 4, n: "Enrique López", titular: true, minutos: 70, goles: 1 },
    { rec: "recD", d: 1, n: "Francisco de la Torre", titular: false, minutos: 10, goles: 0 },
  ],
  acta: [{ type: "gol", asistDorsal: 4 }],
};
const datos = {
  hoy, idioma: "es",
  equipo: { id: "recIB", nombre: "Infantil B", categoria: "Infantil", formato: "Fútbol 11", sistema: "1-4-3-3",
    asistencia: JSON.stringify({ "2026-12-01": { recA: "presente", recB: "lesion", recC: "presente" }, "2026-12-03": { recA: "presente", recB: "enfermedad" } }),
    alineaciones_partidos: JSON.stringify({ p9: { fecha: "2026-11-29", lineup: { 1: "recC", 2: "recA" } } }) },
  club: { nombre: "C.D. Pruebas" },
  jugadores: [
    { id: "recA", nombre: "Santiago Bonilla Ruiz", dorsal: 7, posicion: "Delantero", estado: "Disponible" },
    { id: "recB", nombre: "Enrique López", dorsal: 4, posicion: "Medio", estado: "Disponible", aviso_medico: "asma", molestia: "rodilla" },
    { id: "recC", nombre: "Santiago Pérez", dorsal: 11, posicion: "Extremo", estado: "Lesionado", historial_lesiones: "esguince tobillo" },
    { id: "recD", nombre: "Francisco de la Torre", dorsal: 1, posicion: "Portero", estado: "Disponible" },
  ],
  actas: [{ id: "recACT1", fecha: "2026-12-06", rival: "A.D. Esperanza", datos: JSON.stringify(acta) }],
  partidos: [
    { id: "recP1", fecha: "2026-12-06", jornada: "11", local: "C.D. Pruebas \"B\"", visitante: "A.D. Esperanza", goles_local: 3, goles_visitante: 1 },
    { id: "recP2", fecha: "2026-12-13", hora: "10:00", jornada: "12", local: "Rayo Norte", visitante: "C.D. PRUEBAS \"B\"" },
    { id: "recP3", fecha: "2026-08-20", jornada: "PT", local: "C.D. Pruebas", visitante: "Inicio de la pretemporada" },
  ],
  convocatorias: [{ id: "recCV1", fecha: "2026-12-13", convocados: ["recA", "recB", "recD"] }],
  entrenamientos: [{ id: "recE1", fecha: "2026-12-10", objetivo: "Salida de balón", duracion: 75, bloques: JSON.stringify([{ titulo: "Rondo 4 contra 1 a dos toques" }]) }],
};
const ctx = L.construirContexto(datos, s);
const nombres = ["Santiago", "Bonilla", "Enrique", "López", "Lopez", "Francisco", "Torre", "Pérez"];
dice("el contexto no lleva ningún nombre de jugador", nombres.every((n) => !ctx.includes(n)), nombres.filter((n) => ctx.includes(n)).join(","));
dice("ni datos de salud ni el motivo de una falta", ["asma", "rodilla", "esguince", "Lesionado", "lesion", "enfermedad"].every((x) => !ctx.toLowerCase().includes(x.toLowerCase())));
dice("lesionado → «no disponible»", /JG04 \| 11 \| Extremo \| no disponible/.test(ctx));
dice("minutos del acta + el once de un partido sin acta (≈); la convocatoria futura no suma", /JG03 \| 7 \| Delantero \| disponible \| 1\/1 \| 1 \| ≈105 \| 2 \| 0/.test(ctx), ctx.split("\n").find((x) => x.startsWith("JG03")));
dice("la asistencia de gol va a quien dio el pase (el 4)", /JG02 \| 4 \| Medio \| disponible \| 1\/1 \| 1 \| 70 \| 1 \| 1/.test(ctx));
dice("minutos estimados de un partido sin acta, con «≈»", /JG04 \| 11 \| Extremo \| no disponible \| 0\/1 \| 0 \| ≈35/.test(ctx), ctx.split("\n").find((x) => x.startsWith("JG04")));
dice("asistencia a entrenar en %, sin motivo", ctx.includes("JG03 | 7") && /100% de 2 días/.test(ctx) && /0% de 2 días/.test(ctx));
dice("rival bien detectado (no «vs» nuestro club)", ctx.includes("vs Rayo Norte (fuera)") && ctx.includes("vs A.D. Esperanza (casa)") && !/vs C\.D\. PRUEBAS/i.test(ctx));
dice("los avisos de pretemporada no son partidos", !ctx.includes("pretemporada"));
dice("convocatoria del próximo partido por códigos", ctx.includes("convocatoria guardada (3): JG03, JG02, JG01"));
dice("goleadores y racha ya calculados", ctx.includes("Goleadores: JG03 2, JG02 1"));
dice("balance de la temporada", ctx.includes("1 jugados · 1G 0E 0P · goles 3 a favor, 1 en contra"));
dice("entrenamientos guardados", ctx.includes("Salida de balón · 75'"));
dice("la biblioteca va en las instrucciones fijas", L.BIBLIOTECA.includes("Rondo 4 contra 1 a dos toques") && L.BIBLIOTECA.split("\n").length > 60);
dice("instrucciones: códigos, menores y no inventar", /JG01/.test(L.INSTRUCCIONES) && /menores/.test(L.INSTRUCCIONES) && /inventes/.test(L.INSTRUCCIONES));
const u80 = L.estadoUso(80, 100, new Date("2026-12-12T10:00:00Z"));
dice("cupo: aviso al 80 % y renovación el día 1", u80.aviso && u80.quedan === 20 && u80.renueva === "2027-01-01" && !u80.agotado);
dice("cupo agotado", L.estadoUso(100, 100).agotado && L.estadoUso(100, 100).quedan === 0);
dice("mes en hora de Madrid (31-dic 23:30 UTC ya es enero)", L.mesMadrid(new Date("2026-12-31T23:30:00Z")) === "2027-01");

/* ================= 2. La función del servidor ================= */
const futuro = "2099-01-01";
const DATOS = {
  [T.CLUBES]: [
    { id: "recCLUBA", fields: { Nombre: "C.D. Pruebas" } },
    { id: "recCLUBB", fields: { Nombre: "C.D. Chamartín Vergara" } },
  ],
  [T.EQUIPOS]: [
    { id: "recIB", fields: { Nombre: "Infantil B", "Categoría": "Infantil", Formato: "Fútbol 11", Sistema: "1-4-3-3", Club: ["recCLUBA"] } },
    { id: "recOTRO", fields: { Nombre: "Alevín A", "Categoría": "Alevín", Club: ["recCLUBB"] } },
  ],
  [T.USUARIOS]: [
    { id: "recENT", fields: { Nombre: "Gratis", Email: "gratis@a.com", Rol: "Entrenador principal", Estado: "Activo", Club: ["recCLUBA"], Equipo: ["recIB"] } },
    { id: "recPRO", fields: { Nombre: "Prueba", Email: "pro@a.com", Rol: "Entrenador principal", Estado: "Activo", Club: ["recCLUBA"], Equipo: ["recIB"], "Prueba hasta": futuro } },
    { id: "recSUB", fields: { Nombre: "Paga", Email: "Sub@A.com", Rol: "Segundo entrenador", Estado: "Activo", Club: ["recCLUBA"], Equipo: ["recIB"] } },
    { id: "recDIR", fields: { Nombre: "Dire", Email: "dir@a.com", Rol: "Director deportivo", Estado: "Activo", Club: ["recCLUBA"], "Prueba hasta": futuro } },
    { id: "recFAM", fields: { Nombre: "Familia", Email: "fam@a.com", Rol: "Familia", Estado: "Activo", Club: ["recCLUBA"], Equipo: ["recIB"], "Prueba hasta": futuro } },
    { id: "recCV", fields: { Nombre: "Chamartín", Email: "cv@b.com", Rol: "Entrenador principal", Estado: "Activo", Club: ["recCLUBB"], Equipo: ["recOTRO"] } },
    { id: "recSUSP", fields: { Nombre: "Susp", Email: "susp@a.com", Rol: "Entrenador principal", Estado: "Suspendido", Club: ["recCLUBA"], Equipo: ["recIB"], "Prueba hasta": futuro } },
    { id: "recRAP", fields: { Nombre: "Rápido", Email: "rap@a.com", Rol: "Entrenador principal", Estado: "Activo", Club: ["recCLUBA"], Equipo: ["recIB"], "Prueba hasta": futuro } },
  ],
  [T.JUGADORES]: datos.jugadores.map((x) => ({ id: x.id, fields: {
    Nombre: x.nombre, Dorsal: x.dorsal, "Posición": x.posicion, Estado: x.estado, Equipo: ["recIB"],
    ...(x.aviso_medico ? { "Aviso medico": x.aviso_medico } : {}), ...(x.molestia ? { Molestia: x.molestia } : {}),
    ...(x.historial_lesiones ? { "Historial lesiones": x.historial_lesiones } : {}),
  } })),
  [T.ACTAS]: [{ id: "recACT1", fields: { Fecha: "2026-12-06", Rival: "A.D. Esperanza", "Goles favor": 3, "Goles contra": 1, Datos: JSON.stringify(acta), Equipo: ["recIB"] } }],
  [T.PARTIDOS]: [{ id: "recP2", fields: { Fecha: "2099-12-13", Hora: "10:00", Jornada: "12", Local: "Rayo Norte", Visitante: "C.D. Pruebas \"B\"", Equipo: ["recIB"] } }],
  [T.SUSCRIPCIONES]: [{ id: "recS1", fields: { Email: "sub@a.com", Estado: "Activa" } }],
};
const fake = await crearFakeSupabase(DATOS);

const ENV = { AUTH_SECRET: "secreto-chat", SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: "sb_secret_pruebas", ANTHROPIC_API_KEY: "sk-ant-pruebas" };
globalThis.Netlify = { env: { get: (k) => ENV[k] } };

/* La API de Anthropic de mentira. */
const enviados = [];
let respuestaIA = () => ({ status: 200, body: {
  id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: "end_turn", stop_sequence: null,
  content: [{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text: "JG03 lleva más minutos que JG02. Recomiendo el «Rondo 4 contra 1 a dos toques»." }],
  usage: { input_tokens: 1200, output_tokens: 90, cache_creation_input_tokens: 3000, cache_read_input_tokens: 0 },
} });
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, i = {}) => {
  const url = String(u instanceof Request ? u.url : u);
  if (url.startsWith(SB)) return fake.fetchSupabase(u, i);
  if (url.startsWith("https://api.anthropic.com/")) {
    const body = i.body ? JSON.parse(typeof i.body === "string" ? i.body : new TextDecoder().decode(i.body)) : null;
    const headers = i.headers instanceof Headers ? Object.fromEntries(i.headers) : (i.headers || {});
    enviados.push({ url, body, headers });
    const r = respuestaIA();
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { "content-type": "application/json", "request-id": "req_1" } });
  }
  return realFetch(u, i);
};

execSync(`npx esbuild ${tmp("../netlify/functions/chat-ia.mts")} --bundle --format=esm --platform=node --target=node20 --outfile=${tmp("chatfn.tmp.mjs")}`, { stdio: "pipe" });
const { default: handler } = await import(tmp("chatfn.tmp.mjs"));

/* Tokens firmados igual que el login de airtable.mts. */
const b64u = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const firmar = async (p) => {
  const cuerpo = b64u(new TextEncoder().encode(JSON.stringify({ ...p, exp: Date.now() + 3600_000 })));
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(ENV.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${cuerpo}.${b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(cuerpo))))}`;
};
const tk = {
  ent: await firmar({ id: "recENT", email: "gratis@a.com", rol: "entrenador", equipo: "recIB" }),
  pro: await firmar({ id: "recPRO", email: "pro@a.com", rol: "entrenador", equipo: "recIB" }),
  sub: await firmar({ id: "recSUB", email: "sub@a.com", rol: "segundo", equipo: "recIB" }),
  dir: await firmar({ id: "recDIR", email: "dir@a.com", rol: "director", equipo: null }),
  fam: await firmar({ id: "recFAM", email: "fam@a.com", rol: "familia", equipo: "recIB" }),
  cv: await firmar({ id: "recCV", email: "cv@b.com", rol: "entrenador", equipo: "recOTRO" }),
  susp: await firmar({ id: "recSUSP", email: "susp@a.com", rol: "entrenador", equipo: "recIB" }),
  rap: await firmar({ id: "recRAP", email: "rap@a.com", rol: "entrenador", equipo: "recIB" }),
};
const call = async (qs, { token = "", method = "GET", body } = {}) => {
  const r = await handler(new Request(`https://x/.netlify/functions/chat-ia?${qs}`, {
    method, headers: { "content-type": "application/json", ...(token ? { "x-cb-token": token } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
  return { status: r.status, d: await r.json().catch(() => null) };
};
const preguntar = (token, pregunta, extra = {}) => call("action=preguntar", { token, method: "POST", body: { equipo: "recIB", pregunta, idioma: "es", ...extra } });

let r = await call("action=estado");
dice("sin sesión → 401", r.status === 401);
r = await call("action=estado", { token: tk.ent + "x" });
dice("token manipulado → 401", r.status === 401);

r = await call("action=estado&equipo=recIB", { token: tk.ent });
dice("entrenador gratis: servicio activo, no premium, 0 de 100", r.d?.servicio === "activo" && r.d.permitido && !r.d.premium && r.d.uso?.usadas === 0 && r.d.uso.limite === 100, JSON.stringify(r.d));
r = await preguntar(tk.ent, "¿Quién ha jugado más?");
dice("gratis no puede preguntar (403 no_premium) y no se llama a la IA", r.status === 403 && r.d?.motivo === "no_premium" && enviados.length === 0);

r = await call("action=estado", { token: tk.fam });
dice("familia: no permitido (rol)", r.d?.permitido === false && r.d.motivo === "rol");
r = await preguntar(tk.fam, "hola");
dice("familia no puede preguntar aunque tenga prueba", r.status === 403 && enviados.length === 0);
r = await preguntar(tk.susp, "hola");
dice("cuenta suspendida no puede", r.status === 403 && enviados.length === 0);

r = await call("action=estado", { token: tk.sub });
dice("suscripción de Stripe activa (correo sin distinguir mayúsculas) → premium", r.d?.premium === true && r.d.motivo === "suscripcion", JSON.stringify(r.d));
r = await call("action=estado", { token: tk.cv });
dice("club Chamartín Vergara → premium", r.d?.premium === true && r.d.motivo === "club");

r = await preguntar(tk.pro, "¿Cuántos minutos llevan Santiago Bo y Enrique?");
const env1 = enviados[0];
const texto1 = JSON.stringify(env1?.body || {});
dice("premium (prueba) pregunta → respuesta", r.status === 200 && r.d?.ok, JSON.stringify(r.d));
dice("se pide a claude-haiku-5-5 con la clave solo en la cabecera", env1?.body?.model === "claude-haiku-5-5" && (env1.headers["x-api-key"] === "sk-ant-pruebas" || env1.headers.authorization === "Bearer sk-ant-pruebas") && !texto1.includes("sk-ant"));
dice("a la IA no le llega ningún nombre ni dato de salud", ["Santiago", "Bonilla", "Enrique", "López", "Francisco", "asma", "rodilla", "esguince", "Lesionado", "pro@a.com", "Infantil B\"", "Prueba hasta"].every((x) => !texto1.includes(x)), ["Santiago", "Bonilla", "Enrique", "López", "Francisco", "asma", "rodilla", "esguince", "Lesionado", "pro@a.com"].filter((x) => texto1.includes(x)).join(","));
dice("la pregunta va con códigos", env1?.body?.messages?.at(-1)?.content === "¿Cuántos minutos llevan JG03 y JG02?", env1?.body?.messages?.at(-1)?.content);
dice("instrucciones y biblioteca en caché, datos del equipo aparte", Array.isArray(env1?.body?.system) && env1.body.system.length === 3 && env1.body.system[1].cache_control?.type === "ephemeral" && env1.body.system[2].text.includes("DATOS DEL EQUIPO"));
dice("esfuerzo bajo y tope de salida", env1?.body?.output_config?.effort === "low" && env1.body.max_tokens <= 4000);
dice("la respuesta vuelve con los nombres", r.d?.respuesta?.startsWith("Santiago Bonilla Ruiz lleva más minutos que Enrique López"), r.d?.respuesta);
dice("cuenta la consulta: 1 de 100", r.d?.uso?.usadas === 1 && r.d.uso.quedan === 99);
const [usoFila] = (await fake.pg.query(`select * from public.chat_ia_uso where usuario='recPRO'`)).rows;
dice("guarda los tokens del mes", Number(usoFila?.tokens_entrada) === 4200 && Number(usoFila?.tokens_salida) === 90, JSON.stringify(usoFila));

r = await call("action=historial&equipo=recIB", { token: tk.pro });
dice("historial con la pregunta y la respuesta en claro", r.d?.mensajes?.length === 1 && r.d.mensajes[0].pregunta.includes("Santiago Bo") && r.d.mensajes[0].respuesta.includes("Enrique López"));
r = await call("action=historial&equipo=recIB", { token: tk.sub });
dice("el historial es de cada uno", r.d?.mensajes?.length === 0);

/* Memoria de la conversación */
await preguntar(tk.pro, "Primera", { conversacion: "c-1" });
await preguntar(tk.pro, "¿Y Enrique?", { conversacion: "c-1" });
const env3 = enviados.at(-1).body;
dice("la conversación recuerda los turnos anteriores (con códigos)", env3.messages.length === 3 && env3.messages[1].role === "assistant" && env3.messages[1].content.includes("JG03") && !JSON.stringify(env3.messages).includes("Santiago") && env3.messages[2].content === "¿Y JG02?");

/* Equipos */
r = await preguntar(tk.pro, "hola", { equipo: "recOTRO" });
dice("otro equipo → 403 equipo", r.status === 403 && r.d?.motivo === "equipo");
r = await preguntar(tk.dir, "¿Qué sistema nos encaja?");
dice("la dirección del club pregunta por un equipo de su club", r.status === 200 && r.d?.ok);
r = await call("action=preguntar", { token: tk.cv, method: "POST", body: { equipo: "recIB", pregunta: "hola" } });
dice("un entrenador de otro club no llega a este equipo", r.status === 403 && r.d?.motivo === "equipo");

/* Validaciones */
r = await preguntar(tk.pro, "x".repeat(1001));
dice("pregunta de más de 1000 caracteres → 400", r.status === 400 && r.d?.motivo === "larga");
r = await preguntar(tk.pro, "   ");
dice("pregunta vacía → 400", r.status === 400);

/* Fallos de la IA: no cuentan */
let antes = (await call("action=estado", { token: tk.pro })).d.uso.usadas;
respuestaIA = () => ({ status: 400, body: { type: "error", error: { type: "invalid_request_error", message: "x" } } });
r = await preguntar(tk.pro, "hola");
let despues = (await call("action=estado", { token: tk.pro })).d.uso.usadas;
dice("si la IA falla, 503 y la consulta no cuenta", r.status === 503 && r.d?.motivo === "caido" && despues === antes, `${antes}→${despues}`);
respuestaIA = () => ({ status: 401, body: { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } } });
r = await preguntar(tk.pro, "hola");
dice("clave de Anthropic mala → «no disponible» y no cuenta", r.status === 503 && r.d?.motivo === "no_configurado" && (await call("action=estado", { token: tk.pro })).d.uso.usadas === antes);
respuestaIA = () => ({ status: 200, body: { id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: "refusal", stop_sequence: null, content: [], usage: { input_tokens: 10, output_tokens: 0 } } });
r = await preguntar(tk.pro, "algo raro");
dice("rechazo de la IA → aviso y no cuenta", r.d?.motivo === "rechazo" && r.d.uso.usadas === antes);
respuestaIA = () => ({ status: 200, body: { id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: "end_turn", stop_sequence: null, content: [{ type: "text", text: "Hecho" }], usage: { input_tokens: 10, output_tokens: 5 } } });

/* Freno por minuto */
for (let i = 0; i < 5; i++) await preguntar(tk.rap, `p${i}`);
const n0 = enviados.length;
r = await preguntar(tk.rap, "sexta");
dice("más de 5 por minuto → 429 rapido y sin llamar a la IA", r.status === 429 && r.d?.motivo === "rapido" && enviados.length === n0);

/* Límite del mes */
ENV.CHAT_IA_LIMITE = "2";
r = await call("action=estado", { token: tk.sub });
dice("el límite sale de CHAT_IA_LIMITE", r.d?.uso?.limite === 2);
await preguntar(tk.sub, "uno"); await preguntar(tk.sub, "dos");
const n1 = enviados.length;
r = await preguntar(tk.sub, "tres");
dice("al llegar al límite: 429 limite, sin llamar a la IA", r.status === 429 && r.d?.motivo === "limite" && r.d.uso.quedan === 0 && enviados.length === n1);
const [{ consultas }] = (await fake.pg.query(`select consultas from public.chat_ia_uso where usuario='recSUB'`)).rows;
dice("el contador no se pasa del tope", consultas === 2);
delete ENV.CHAT_IA_LIMITE;

/* Interruptor y clave */
ENV.CHAT_IA_ACTIVO = "no";
r = await call("action=estado", { token: tk.pro });
const r2 = await preguntar(tk.pro, "hola");
dice("CHAT_IA_ACTIVO=no apaga el servicio", r.d?.servicio === "apagado" && r2.status === 503 && r2.d?.motivo === "apagado");
delete ENV.CHAT_IA_ACTIVO;
delete ENV.ANTHROPIC_API_KEY;
r = await call("action=estado", { token: tk.pro });
dice("sin ANTHROPIC_API_KEY → no_configurado", r.d?.servicio === "no_configurado");
ENV.ANTHROPIC_API_KEY = "sk-ant-pruebas";

/* Borrar */
r = await call("action=borrar", { token: tk.pro, method: "POST", body: {} });
r = await call("action=historial&equipo=recIB", { token: tk.pro });
dice("borrar el historial", r.d?.mensajes?.length === 0);
dice("borrar el historial no devuelve consultas del mes", (await call("action=estado", { token: tk.pro })).d.uso.usadas > 0);

/* Al borrar la cuenta se va todo lo suyo */
await fake.pg.query(`delete from public.usuarios where id='recRAP'`);
const resto = (await fake.pg.query(`select (select count(*) from public.chat_ia_mensajes where usuario='recRAP') + (select count(*) from public.chat_ia_uso where usuario='recRAP') as n`)).rows[0].n;
dice("borrar la cuenta borra su historial y su contador", Number(resto) === 0);

const fs = await import("node:fs");
for (const f of ["chatlib.tmp.mjs", "chatfn.tmp.mjs"]) fs.rmSync(tmp(f), { force: true });
console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
