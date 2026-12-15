/* ================= AVISOS CON LA APP CERRADA (WEB PUSH) =================
   Lo que la app no puede hacer sola: avisar a alguien que no la tiene
   abierta. Tres caminos, todos aquí:

   1. Reglas que revisa una función programada cada 5 minutos (avisos-reglas):
      - Convocatoria pendiente: hay partido el sábado o el domingo y la
        convocatoria de ese día no se ha mandado. Jueves desde las 18:00 y
        viernes desde las 12:00 (hora de Madrid).
      - Día de partido: 3 horas antes del inicio (a las 9:00 si no hay hora).
      - Parte de material: a las 21:30, si hoy tocaba entreno (Dias de
        entreno del equipo) y no hay parte.
      - Resumen al club: a las 9:00, las categorías que ayer no mandaron parte.
   2. Avisos a hora fija que pide un móvil (avisos-reloj, cada minuto): el
      final de la parte y el descuento del Modo partido, para que suenen
      aunque el sistema haya cerrado la app.
   3. Avisos al momento: una propuesta nueva del segundo entrenador avisa a
      quien tiene que aprobarla.
   4. Avisos propios (tabla avisos_propios): los que añade el club, la
      dirección o el entrenador -"Hacer convocatoria" dos días antes de cada
      partido, "Preparar el entreno" cada lunes- y a qué perfiles llegan.
      Se revisan en la misma pasada que las reglas (revisarPropios).

   Convocatoria, partido y parte de material van al cuerpo técnico del equipo
   (entrenador, segundo y delegado, también como rol adicional); nunca a
   familias ni jugadores. Solo funciona con los datos en Supabase.

   Cada aviso tiene una clave: se apunta en push_enviados ANTES de mandarlo,
   así que aunque la función pase diez veces por la misma ventana, llega una
   vez. Si el envío falla, se borra la marca y se reintenta en la siguiente
   pasada. */
import { categorias, idiomas, avisoMaterial } from "../../src/materialAfiliado.js";
import { rest } from "./supabase-airtable.mts";
import { enviarWebPush } from "./webpush.mts";

const TZ = "Europe/Madrid";
const STAFF = ["Entrenador principal", "Segundo entrenador", "Delegado"];
const ES_REC = /^rec[A-Za-z0-9]+$/;
const enc = encodeURIComponent;

/* `tipo`: de qué aviso se trata, para respetar a quien lo ha apagado para sí
   (tabla avisos_silenciados; ver TIPOS_AVISO). Sin tipo, llega siempre. */
export type Aviso = { titulo: string; cuerpo: string; tag: string; url?: string; clave: string; tipo?: string };
export const TIPOS_AVISO = ["conv", "dia", "parte", "resumen", "prop"];

/* ---------- claves VAPID (en Supabase Vault) ---------- */
let vapid: { pub: string; priv: string } | null = null;
async function claves() {
  if (vapid) return vapid;
  const [pub, priv] = await Promise.all([
    rest("rpc/_secreto", { method: "POST", body: { nombre: "vapid_publica" } }),
    rest("rpc/_secreto", { method: "POST", body: { nombre: "vapid_privada" } }),
  ]);
  if (!pub || !priv) throw new Error("Faltan las claves VAPID en Supabase Vault (vapid_publica / vapid_privada)");
  vapid = { pub: String(pub), priv: String(priv) };
  return vapid;
}
export const clavePublica = async () => (await claves()).pub;

/* ---------- envío ---------- */
type Sub = { endpoint: string; p256dh: string; auth: string; usuario: string };
async function mandar(sub: Sub, aviso: Aviso): Promise<"ok" | "caducada" | "error"> {
  /* Las pruebas cambian el envío real por uno de mentira. */
  const prueba = (globalThis as any).__enviarPushPrueba;
  if (prueba) return prueba(sub, aviso);
  const { pub, priv } = await claves();
  try {
    const r = await enviarWebPush(
      sub,
      JSON.stringify({ title: aviso.titulo, body: aviso.cuerpo, tag: aviso.tag, url: aviso.url || "/", clave: aviso.clave }),
      { pub, priv, sujeto: Netlify.env.get("APP_URL") || "https://coachbase-ai.netlify.app" },
    );
    /* 404/410: el navegador ya no reconoce esa suscripción (se desinstaló la
       app, se borraron datos…). Se quita para no insistir. */
    if (r.caducada) return "caducada";
    if (!r.ok) { console.error(`[avisos] el servicio de push contestó ${r.estado}`); return "error"; }
    return "ok";
  } catch (e: any) {
    console.error(`[avisos] envío fallido: ${String(e?.message || e).slice(0, 200)}`);
    return "error";
  }
}

/* true si la clave es nueva (y queda apuntada); false si ya se mandó. */
async function marcar(clave: string): Promise<boolean> {
  const filas = await rest("push_enviados?on_conflict=clave", {
    method: "POST", body: [{ clave }], prefer: "resolution=ignore-duplicates,return=representation",
  });
  return Array.isArray(filas) && filas.length > 0;
}
const desmarcar = (clave: string) => rest(`push_enviados?clave=eq.${enc(clave)}`, { method: "DELETE" }).catch(() => {});
const borrarSub = (endpoint: string) => rest(`push_suscripciones?endpoint=eq.${enc(endpoint)}`, { method: "DELETE" }).catch(() => {});

/* Manda un aviso a estas personas (a todos sus móviles), una sola vez cada
   una. Devuelve a cuántas les ha llegado. */
export async function avisarUsuarios(usuarios: string[], aviso: Aviso): Promise<number> {
  let ids = [...new Set(usuarios.filter((x) => ES_REC.test(x)))];
  if (!ids.length) return 0;
  if (aviso.tipo) {
    const callados = await rest(`avisos_silenciados?select=usuario&tipo=eq.${enc(aviso.tipo)}&usuario=in.(${ids.join(",")})`).catch(() => []);
    const fuera = new Set((callados || []).map((x: any) => x.usuario));
    ids = ids.filter((u) => !fuera.has(u));
    if (!ids.length) return 0;
  }
  const subs: Sub[] = await rest(`push_suscripciones?select=endpoint,p256dh,auth,usuario&usuario=in.(${ids.join(",")})`);
  let n = 0;
  for (const u of ids) {
    const suyas = subs.filter((s) => s.usuario === u);
    if (!suyas.length) continue;
    const clave = `${aviso.clave}|${u}`;
    if (!(await marcar(clave))) continue;
    let alguno = false, fallo = false;
    for (const s of suyas) {
      const r = await mandar(s, aviso);
      if (r === "ok") alguno = true;
      else if (r === "caducada") await borrarSub(s.endpoint);
      else fallo = true;
    }
    if (alguno) n++;
    else if (fallo) await desmarcar(clave);
  }
  return n;
}

/* Avisos de una retransmisión en directo (ver vivo.mts) a quien los pidió
   en la página pública: sin cuenta, solo su suscripción de push. Uno por
   móvil y aviso, aunque el entrenador mande el mismo estado dos veces. */
export async function avisarVivo(codigo: string, aviso: Aviso): Promise<number> {
  const subs: { endpoint: string; p256dh: string; auth: string }[] =
    await rest(`vivo_avisos?select=endpoint,p256dh,auth&codigo=eq.${enc(codigo)}`);
  if (!subs.length || !(await marcar(aviso.clave))) return 0;
  let n = 0, fallos = 0;
  /* De diez en diez: un grupo de familias entero no debe tardar un minuto. */
  for (let i = 0; i < subs.length; i += 10) {
    await Promise.all(subs.slice(i, i + 10).map(async (s) => {
      const r = await mandar({ ...s, usuario: "" }, aviso);
      if (r === "ok") n++;
      else if (r === "caducada") await rest(`vivo_avisos?codigo=eq.${enc(codigo)}&endpoint=eq.${enc(s.endpoint)}`, { method: "DELETE" }).catch(() => {});
      else fallos++;
    }));
  }
  if (!n && fallos) await desmarcar(aviso.clave);
  return n;
}

/* ---------- quién es quién ---------- */
const tieneAlguno = (u: any, roles: string[]) =>
  roles.includes(u.rol) || (u.roles_adicionales || []).some((r: string) => roles.includes(r));
async function personasDe(campo: "equipo" | "club", id: string, roles: string[]): Promise<string[]> {
  if (!ES_REC.test(id)) return [];
  const us = await rest(`usuarios?select=id,rol,roles_adicionales&estado=eq.Activo&${campo}=cs.${enc(`{${id}}`)}`);
  return us.filter((u: any) => tieneAlguno(u, roles)).map((u: any) => u.id);
}
export const staffDe = (equipo: string) => personasDe("equipo", equipo, STAFF);

/* ---------- la hora de Madrid ---------- */
const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short",
});
const DOW: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export function enMadrid(d: Date) {
  const p: Record<string, string> = {};
  for (const x of fmt.formatToParts(d)) p[x.type] = x.value;
  return { fecha: `${p.year}-${p.month}-${p.day}`, dow: DOW[p.weekday], min: Number(p.hour) * 60 + Number(p.minute) };
}
/* "2026-10-17" + "11:30" en Madrid → el instante UTC. Dos vueltas bastan
   para caer en el desfase correcto también los días de cambio de hora. */
export function deMadrid(fecha: string, hhmm: string): Date {
  const [y, m, d] = fecha.split("-").map(Number);
  const [hh, mi] = hhmm.split(":").map(Number);
  const objetivo = Date.UTC(y, m - 1, d, hh, mi);
  let t = objetivo;
  for (let i = 0; i < 2; i++) {
    const l = enMadrid(new Date(t));
    const [ly, lm, ld] = l.fecha.split("-").map(Number);
    t += objetivo - Date.UTC(ly, lm - 1, ld, Math.floor(l.min / 60), l.min % 60);
  }
  return new Date(t);
}
const sumarDias = (fecha: string, n: number) => {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const NOMBRE_DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const diaDe = (fecha: string) => NOMBRE_DIA[new Date(`${fecha}T12:00:00Z`).getUTCDay()];
const horaDe = (h: unknown) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(h || "").trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${m[1].padStart(2, "0")}:${m[2]}` : "";
};
const diasEntreno = (v: unknown): number[] => {
  try { const a = JSON.parse(String(v || "[]")); return Array.isArray(a) ? a.map(Number).filter((x) => x >= 0 && x <= 6) : []; }
  catch { return []; }
};
const partidoTxt = (p: any) => `${p.local || "?"} – ${p.visitante || "?"}`;

/* ---------- 1. reglas ---------- */
export async function revisarReglas(ahora = new Date()) {
  const m = enMadrid(ahora);
  const hechos: Record<string, number> = { convocatoria: 0, partido: 0, parte: 0, resumenClub: 0, propios: 0 };
  const P = "id,fecha,hora,local,visitante,lugar,equipo";

  /* Convocatoria pendiente: jueves desde las 18:00 y viernes desde las 12:00. */
  const momento = m.dow === 4 && m.min >= 18 * 60 ? "jue" : m.dow === 5 && m.min >= 12 * 60 ? "vie" : "";
  if (momento) {
    const sab = sumarDias(m.fecha, 6 - m.dow), dom = sumarDias(sab, 1);
    const partidos = await rest(`partidos?select=${P}&fecha=in.(${sab},${dom})`);
    if (partidos.length) {
      const convs = await rest(`convocatorias?select=equipo,fecha&fecha=in.(${sab},${dom})`);
      for (const p of partidos) for (const eq of p.equipo || []) {
        if (convs.some((c: any) => c.fecha === p.fecha && (c.equipo || []).includes(eq))) continue;
        const h = horaDe(p.hora);
        hechos.convocatoria += await avisarUsuarios(await staffDe(eq), {
          titulo: "Convocatoria pendiente",
          cuerpo: `El ${diaDe(p.fecha)}${h ? ` a las ${h}` : ""}: ${partidoTxt(p)}. Todavía no has mandado la convocatoria.`,
          tag: `conv-${p.id}`, url: "/?tab=convocatoria", clave: `conv|${p.id}|${eq}|${momento}`, tipo: "conv",
        });
      }
    }
  }

  /* Día de partido: 3 horas antes; sin hora, a las 9:00. */
  const deHoy = await rest(`partidos?select=${P}&fecha=eq.${m.fecha}`);
  for (const p of deHoy) {
    const h = horaDe(p.hora);
    const inicio = h ? deMadrid(p.fecha, h) : null;
    const desde = inicio ? new Date(inicio.getTime() - 3 * 3600000) : deMadrid(p.fecha, "09:00");
    const hasta = inicio || deMadrid(p.fecha, "23:59");
    if (ahora < desde || ahora >= hasta) continue;
    for (const eq of p.equipo || []) {
      hechos.partido += await avisarUsuarios(await staffDe(eq), {
        titulo: h ? `Partido hoy a las ${h}` : "Partido hoy",
        cuerpo: `${partidoTxt(p)}${p.lugar ? ` · ${p.lugar}` : ""}`,
        tag: `dia-${p.id}`, url: "/?tab=partido", clave: `dia|${p.id}|${eq}`, tipo: "dia",
      });
    }
  }

  /* Partes de material: el del día a las 21:30 y el resumen al club a las 9:00. */
  const tocaParte = m.min >= 21 * 60 + 30, tocaResumen = m.min >= 9 * 60;
  if (tocaParte || tocaResumen) {
    const equipos = await rest(`equipos?select=id,nombre,club,dias_de_entreno`);
    if (tocaParte) {
      const hoyToca = equipos.filter((e: any) => diasEntreno(e.dias_de_entreno).includes(m.dow));
      if (hoyToca.length) {
        const partes = await rest(`partes_entreno?select=equipo&fecha=eq.${m.fecha}`);
        for (const e of hoyToca) {
          if (partes.some((x: any) => (x.equipo || []).includes(e.id))) continue;
          hechos.parte += await avisarUsuarios(await staffDe(e.id), {
            titulo: "Parte de material",
            cuerpo: `Hoy tocaba entreno de ${e.nombre || "tu categoría"} y no hay parte de material. Mándalo antes de acabar el día.`,
            tag: `parte-${e.id}`, url: "/?tab=parte", clave: `parte|${e.id}|${m.fecha}`, tipo: "parte",
          });
        }
      }
    }
    if (tocaResumen) {
      const ayer = sumarDias(m.fecha, -1), dowAyer = (m.dow + 6) % 7;
      const tocabaAyer = equipos.filter((e: any) => diasEntreno(e.dias_de_entreno).includes(dowAyer));
      if (tocabaAyer.length) {
        const partes = await rest(`partes_entreno?select=equipo&fecha=eq.${ayer}`);
        const faltan = tocabaAyer.filter((e: any) => !partes.some((x: any) => (x.equipo || []).includes(e.id)));
        const porClub = new Map<string, string[]>();
        for (const e of faltan) for (const c of e.club || []) porClub.set(c, [...(porClub.get(c) || []), e.nombre || "?"]);
        for (const [club, nombres] of porClub) {
          hechos.resumenClub += await avisarUsuarios(await personasDe("club", club, ["Club", "Director deportivo"]), {
            titulo: "Partes de material sin mandar",
            cuerpo: `Ayer (${diaDe(ayer)}) faltó el parte en: ${nombres.join(", ")}.`,
            tag: `partes-club-${club}`, url: "/?tab=equipo", clave: `partes-club|${club}|${ayer}`, tipo: "resumen",
          });
        }
      }
    }
  }

  hechos.propios = await revisarPropios(ahora, m);

  /* Las marcas de más de 40 días ya no evitan ninguna repetición. */
  await rest(`push_enviados?enviado_en=lt.${enc(new Date(ahora.getTime() - 40 * 86400000).toISOString())}`, { method: "DELETE" }).catch(() => {});
  return hechos;
}

/* ---------- 4. avisos propios ----------
   Cada uno suena a su hora y durante las tres horas siguientes (la función
   pasa cada 5 minutos y puede saltarse alguna pasada); la clave evita que
   llegue dos veces. Los perfiles de categoría (entrenador, segundo,
   delegado) se buscan en la categoría -o en todo el club si el aviso es del
   club-; la dirección y la cuenta del club, siempre en el club. */
export const ROLES_EQUIPO = STAFF;
export const ROLES_CLUB = ["Director deportivo", "Club"];
export const ROLES_AVISO = [...STAFF, ...ROLES_CLUB];
export const PESTANAS_AVISO = ["inicio", "convocatoria", "alineacion", "entrenamiento", "calendario", "partido", "parte", "jugadores"];
async function destinatarios(a: any, equipo: string | null): Promise<string[]> {
  const roles: string[] = Array.isArray(a.roles) ? a.roles : [];
  const deEq = roles.filter((r) => ROLES_EQUIPO.includes(r)), deClub = roles.filter((r) => ROLES_CLUB.includes(r));
  const out = new Set<string>();
  if (deEq.length) for (const u of await (equipo ? personasDe("equipo", equipo, deEq) : personasDe("club", a.club, deEq))) out.add(u);
  if (deClub.length) for (const u of await personasDe("club", a.club, deClub)) out.add(u);
  return [...out];
}
export async function revisarPropios(ahora: Date, m = enMadrid(ahora)): Promise<number> {
  let n = 0;
  const propios = await rest(`avisos_propios?select=*&activo=eq.true`).catch(() => []);
  if (!Array.isArray(propios) || !propios.length) return 0;
  let equipos: any[] | null = null;
  const partidosDe = new Map<string, any[]>();
  for (const a of propios) {
    const h = horaDe(a.hora) || "18:00";
    const desde = Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
    if (m.min < desde || m.min >= desde + 180) continue;
    const url = `/?tab=${PESTANAS_AVISO.includes(a.pestana) ? a.pestana : "inicio"}`;
    if (a.cuando === "semanal") {
      if (Number(a.dia_semana) !== m.dow) continue;
      n += await avisarUsuarios(await destinatarios(a, a.equipo || null), {
        titulo: String(a.titulo || "Aviso"), cuerpo: String(a.cuerpo || ""),
        tag: `propio-${a.id}`, url, clave: `propio|${a.id}|${m.fecha}`, tipo: `propio-${a.id}`,
      });
      continue;
    }
    /* Antes de cada partido: los partidos de dentro de `dias_antes` días de
       las categorías del aviso. */
    const fecha = sumarDias(m.fecha, Math.max(0, Math.min(14, Number(a.dias_antes) || 0)));
    if (!partidosDe.has(fecha)) partidosDe.set(fecha, await rest(`partidos?select=id,fecha,hora,local,visitante,lugar,equipo&fecha=eq.${fecha}`).catch(() => []));
    let alcance: string[];
    if (a.equipo) alcance = [a.equipo];
    else {
      if (!equipos) equipos = await rest(`equipos?select=id,club`).catch(() => []);
      alcance = (equipos || []).filter((e: any) => (e.club || []).includes(a.club)).map((e: any) => e.id);
    }
    for (const p of partidosDe.get(fecha) || []) for (const eq of p.equipo || []) {
      if (!alcance.includes(eq)) continue;
      const hp = horaDe(p.hora);
      const queDia = fecha === m.fecha ? "Hoy" : `El ${diaDe(fecha)}`;
      const partido = `${queDia}${hp ? ` a las ${hp}` : ""}: ${partidoTxt(p)}.`;
      n += await avisarUsuarios(await destinatarios(a, eq), {
        titulo: String(a.titulo || "Aviso"), cuerpo: [String(a.cuerpo || "").trim(), partido].filter(Boolean).join(" "),
        tag: `propio-${a.id}-${p.id}`, url, clave: `propio|${a.id}|${p.id}|${eq}`, tipo: `propio-${a.id}`,
      });
    }
  }
  return n;
}

/* ---------- 2. avisos a hora fija (reloj del Modo partido) ---------- */
export async function enviarProgramados(ahora = new Date()) {
  /* 20 s de adelanto: la función pasa una vez por minuto, así el aviso cae
     en la pasada más cercana y no en la siguiente. */
  const limite = new Date(ahora.getTime() + 20000).toISOString();
  const debidos = await rest(`push_programados?select=*&enviar_en=lte.${enc(limite)}&order=enviar_en.asc`);
  if (!debidos.length) return { enviados: 0 };
  const endpoints = [...new Set(debidos.map((x: any) => x.endpoint))] as string[];
  const subs: Sub[] = [];
  for (const e of endpoints) subs.push(...(await rest(`push_suscripciones?select=endpoint,p256dh,auth,usuario&endpoint=eq.${enc(e)}`)));
  let enviados = 0;
  for (const a of debidos) {
    /* Uno que lleva más de 10 minutos atrasado (la función estuvo parada)
       ya no sirve: avisar del final de la parte con el partido acabado
       confunde más que ayuda. */
    const tarde = ahora.getTime() - new Date(a.enviar_en).getTime() > 10 * 60000;
    const s = subs.find((x) => x.endpoint === a.endpoint);
    if (!tarde && s && (await marcar(`prog|${a.endpoint}|${a.clave}`))) {
      const r = await mandar(s, { titulo: a.titulo, cuerpo: a.cuerpo, tag: a.tag, url: a.tag === "cb-reloj" ? "/?tab=partido" : "/", clave: a.clave });
      if (r === "ok") enviados++;
      else if (r === "caducada") await borrarSub(a.endpoint);
    }
    await rest(`push_programados?id=eq.${a.id}`, { method: "DELETE" });
  }
  return { enviados };
}

/* Sustituye los avisos del reloj de este móvil por los que manda ahora (o
   ninguno, si se ha parado el reloj). */
export async function programarReloj(usuario: string, endpoint: string, avisos: any[]) {
  const suya = await rest(`push_suscripciones?select=endpoint&endpoint=eq.${enc(endpoint)}&usuario=eq.${enc(usuario)}`);
  if (!suya.length) return { ok: false, reason: "sin_suscripcion" };
  await rest(`push_programados?endpoint=eq.${enc(endpoint)}&tag=eq.cb-reloj`, { method: "DELETE" });
  const ahora = Date.now();
  const filas = (Array.isArray(avisos) ? avisos : []).slice(0, 6).map((a) => ({
    usuario, endpoint, tag: "cb-reloj",
    enviar_en: new Date(a?.en).toISOString(),
    titulo: String(a?.titulo || "").slice(0, 120), cuerpo: String(a?.cuerpo || "").slice(0, 240),
    clave: String(a?.clave || "").slice(0, 120),
  })).filter((f) => f.titulo && f.clave && Date.parse(f.enviar_en) > ahora - 60000 && Date.parse(f.enviar_en) < ahora + 5 * 3600000);
  if (filas.length) await rest("push_programados", { method: "POST", body: filas, prefer: "return=minimal" });
  return { ok: true, programados: filas.length };
}

/* ---------- aviso de prueba ----------
   Desde Mi cuenta: el servidor manda un aviso a ESTE móvil medio minuto
   después, por el mismo camino que los de verdad (push_programados y la
   función de cada minuto). Da tiempo a cerrar la app y comprobar que llega
   también así. Uno pendiente por móvil como mucho. */
export async function programarPrueba(usuario: string, endpoint: string, textos: any = {}, ahora = Date.now()) {
  const suya = await rest(`push_suscripciones?select=endpoint&endpoint=eq.${enc(endpoint)}&usuario=eq.${enc(usuario)}`);
  if (!suya.length) return { ok: false, reason: "sin_suscripcion" };
  await rest(`push_programados?endpoint=eq.${enc(endpoint)}&tag=eq.cb-prueba`, { method: "DELETE" });
  const en = new Date(ahora + 30000).toISOString();
  await rest("push_programados", {
    method: "POST", prefer: "return=minimal",
    body: [{
      usuario, endpoint, tag: "cb-prueba", enviar_en: en, clave: `prueba-${ahora}`,
      titulo: String(textos?.titulo || "✅ Los avisos funcionan").slice(0, 120),
      cuerpo: String(textos?.cuerpo || "Este móvil recibe los avisos de CoachBase aunque la app esté cerrada.").slice(0, 240),
    }],
  });
  return { ok: true, en };
}

/* ---------- 3. al momento: propuesta nueva ---------- */
export async function avisarPropuesta(propuesta: string, equipo: string, tipo: string) {
  let a = await personasDe("equipo", equipo, ["Entrenador principal"]);
  if (!a.length) {
    const [eq] = await rest(`equipos?select=club&id=eq.${enc(equipo)}`);
    for (const c of eq?.club || []) a.push(...(await personasDe("club", c, ["Director deportivo"])));
  }
  return avisarUsuarios(a, {
    titulo: "Propuesta pendiente",
    cuerpo: `El segundo entrenador ha propuesto un cambio de ${tipo.toLowerCase()}. Revísalo para aprobarlo o rechazarlo.`,
    tag: `prop-${propuesta}`, url: "/?tab=inicio", clave: `prop|${propuesta}`, tipo: "prop",
  });
}

/* ---------- suscripciones ---------- */
export async function suscribir(usuario: string, sub: any, userAgent: string) {
  const endpoint = String(sub?.endpoint || "");
  const p256dh = String(sub?.keys?.p256dh || ""), auth = String(sub?.keys?.auth || "");
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !p256dh || !auth) return { ok: false, reason: "suscripcion_invalida" };
  /* Un móvil puede cambiar de cuenta: la suscripción pasa a quien la manda. */
  await rest("push_suscripciones?on_conflict=endpoint", {
    method: "POST", prefer: "resolution=merge-duplicates,return=minimal",
    body: [{ usuario, endpoint, p256dh, auth, user_agent: String(userAgent || "").slice(0, 300), actualizado: new Date().toISOString() }],
  });
  return { ok: true };
}
export async function desuscribir(usuario: string, endpoint: string) {
  await rest(`push_suscripciones?endpoint=eq.${enc(endpoint)}&usuario=eq.${enc(usuario)}`, { method: "DELETE" });
  return { ok: true };
}

/* Web Push comercial. No se usa la lista general de destinatarios ni sus
   silencios: el permiso se concede por cuenta y navegador, por separado. */

export async function preferenciasMaterial(usuario: string, b: any) {
  const { endpoint, accion, categoria, idioma } = b || {};
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || endpoint.length > 1000)
    return { ok: false, reason: "endpoint" };
  const filtro = `usuario=eq.${enc(usuario)}&endpoint=eq.${enc(endpoint)}`;
  if (accion === "estado") {
    const [fila] = await rest(`push_suscripciones?select=material_categoria&${filtro}`);
    return { ok: !!fila, categoria: fila?.material_categoria || null };
  }
  const alta = accion === "alta";
  if (alta) {
    if (b.adulto !== true || b.consentimiento !== true || !categorias.includes(categoria) || !idiomas.includes(idioma))
      return { ok: false, reason: "consentimiento" };
    const [apta] = await rest(`push_material?select=id&${filtro}`);
    if (!apta) return { ok: false, reason: "no_disponible" };
  } else if (accion !== "baja") return { ok: false, reason: "accion" };
  // La baja funciona incluso si el usuario ha cambiado de plan o de rol.
  const filas = await rest(`push_suscripciones?${filtro}&select=id`, {
    method: "PATCH", prefer: "return=representation",
    body: { material_categoria: alta ? categoria : null, material_idioma: alta ? idioma : null,
      material_aceptado: alta ? new Date().toISOString() : null },
  });
  return { ok: filas.length === 1, categoria: alta ? categoria : null };
}

export async function revisarMaterial(ahora = new Date()) {
  const m = enMadrid(ahora);
  if (m.dow !== 3 || m.min < 1080 || m.min >= 1110) return 0;
  let enviados = 0;
  // Páginas por id para no saltarse bajas ni bloquear avisos deportivos.
  let desde = "0";
  for (;;) {
    const filas = await rest(`push_material?select=id,usuario,endpoint,p256dh,auth,material_categoria,material_idioma&activo=eq.true&id=gt.${desde}&order=id.asc&limit=25`);
    for (const sub of filas) {
      const aviso = avisoMaterial(sub.material_categoria, sub.material_idioma);
      const clave = `material|${m.fecha}|${sub.usuario}`;
      if (!aviso || !(await marcar(clave))) continue;
      const resultado = await mandar(sub, { ...aviso, clave });
      if (resultado === "ok") enviados++;
      if (resultado === "caducada") { await borrarSub(sub.endpoint); await desmarcar(clave); }
    }
    if (filas.length < 25) return enviados;
    desde = String(filas.at(-1).id);
  }
}
