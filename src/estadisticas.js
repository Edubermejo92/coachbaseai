/* ============================================================
   Estadísticas · lo que de verdad ha pasado esta temporada
   ------------------------------------------------------------
   Todo lo de aquí sale del HISTÓRICO de partidos: cada partido guardado
   lleva la ficha de cada jugador -titular, minutos, goles, tarjetas- y el
   acta entera, con el dorsal de quien dio cada pase de gol.

   Por qué vive aquí y no en App.jsx: hasta ahora la pantalla de
   Estadísticas enseñaba los minutos del campo "Minutos" de la ficha del
   jugador, y ese campo NO lo escribe nadie. Se lee de Airtable, se vuelve a
   guardar tal cual y nunca se suma: en un equipo de verdad salía 0' para
   todos, y la tarjeta "menor participación" era seis jugadores a cero
   ordenados por dorsal. La demo lo tapaba porque se lo inventa al arrancar.
   Los minutos de verdad llevaban ahí desde siempre, un nivel más abajo: en
   `historial[].jugadores[].minutos`, que es lo que ya mira el jugador en su
   propia ficha. Esto los saca de ahí, y de paso las asistencias de gol.

   Son funciones puras: se prueban sin navegador (ver pruebas/pruebas30).
   ============================================================ */

/* Un partido cuenta para las estadísticas cuando se guardó con la ficha de
   sus jugadores. Los de antes de que existiera esa ficha -o los que se
   anotaron solo con el resultado- no tienen nada que contar. */
export const partidosConFicha = (historial) =>
  (Array.isArray(historial) ? historial : []).filter((m) => Array.isArray(m?.jugadores) && m.jugadores.length);

/* La ficha de un jugador dentro de un partido. Se busca primero por el `rec`
   de Airtable, que es lo único que no cambia: el `id` es su puesto en la
   lista de ESTE dispositivo y puede bailar al reordenar la plantilla, y el
   dorsal puede cambiar a mitad de temporada. Por eso el dorsal va de último
   y solo como red de seguridad para lo guardado hace tiempo. */
export const fichaEnPartido = (m, p) => {
  if (!m || !p || !Array.isArray(m.jugadores)) return null;
  if (p.rec) {
    const x = m.jugadores.find((j) => j && j.rec && j.rec === p.rec);
    if (x) return x;
  }
  if (p.id != null) {
    const x = m.jugadores.find((j) => j && j.id != null && j.id === p.id);
    if (x) return x;
  }
  if (p.d != null && p.d !== "") {
    const x = m.jugadores.find((j) => j && String(j.d) === String(p.d));
    if (x) return x;
  }
  return null;
};

/* Las asistencias de gol no están en la ficha del jugador, sino en el acta:
   cada gol guarda el dorsal de quien dio el pase. Se cuentan igual que en la
   ficha del propio jugador, por dorsal y dentro de ese mismo partido. */
export const asistenciasEnPartido = (m, p) => {
  if (!m || !Array.isArray(m.acta) || p == null || p.d == null || p.d === "") return 0;
  return m.acta.filter((e) => e && e.type === "gol" && String(e.asistDorsal ?? "") === String(p.d)).length;
};

/* ---- Lo que no pasó por la app ----
   No todos los partidos se llevan con el móvil: el de la primera jornada,
   el amistoso de pretemporada, el día que se quedó sin batería. Para que la
   temporada no salga coja hay dos puertas, y las dos dicen de dónde vienen
   los números para que nadie confunda lo medido con lo escrito a mano:
   · un resultado apuntado en el calendario cuenta para el balance, aunque no
     se sepa quién jugó (`marcadoresDelCalendario`);
   · y a cada jugador se le pueden sumar minutos, goles y asistencias a mano
     (`ajusteDe`), que se SUMAN a lo que digan las actas en vez de
     sustituirlo: así, si mañana ese partido se registra de verdad, lo nuevo
     se añade en lugar de quedarse congelado. */
export const AJUSTE_CERO = { minutos: 0, goles: 0, asistencias: 0 };
export const ajusteDe = (p) => {
  if (!p || !p.ajustes) return AJUSTE_CERO;
  let a = p.ajustes;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch { return AJUSTE_CERO; } }
  if (!a || typeof a !== "object") return AJUSTE_CERO;
  const n = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Math.round(Number(x))) : 0);
  return { minutos: n(a.minutos), goles: n(a.goles), asistencias: n(a.asistencias) };
};
export const hayAjuste = (p) => {
  const a = ajusteDe(p);
  return a.minutos > 0 || a.goles > 0 || a.asistencias > 0;
};

/* Los partidos del calendario con resultado escrito a mano que NO están ya
   en el histórico: si el partido se llevó con la app, manda el acta y este
   no cuenta, para no sumarlo dos veces. Cada partido llega ya normalizado
   desde la app -{ id, rec, hg, ag, casa }-, que es la que sabe de avisos y
   de si jugamos en casa. */
export const marcadoresDelCalendario = (fixtures, historial) => {
  const yaEstan = new Set();
  const diasConActa = new Set();
  for (const m of Array.isArray(historial) ? historial : []) {
    if (!m) continue;
    if (m.partido != null && m.partido !== "") yaEstan.add(String(m.partido));
    /* Y por fecha, que es lo único que siempre hay. Un partido llevado con
       la app pero sin enlazar a su jornada -un amistoso apuntado a mano- no
       tiene `partido`, y sin esto se contaría dos veces: una por el acta y
       otra por el resultado del calendario. Dos partidos el mismo día casi
       no pasan en fútbol base, y quedarse corto es mejor que inflar. */
    if (m.fecha) diasConActa.add(String(m.fecha));
  }
  const out = [];
  for (const f of Array.isArray(fixtures) ? fixtures : []) {
    if (!f || f.hg == null || f.ag == null || f.hg === "" || f.ag === "") continue;
    const hg = Number(f.hg), ag = Number(f.ag);
    if (!Number.isFinite(hg) || !Number.isFinite(ag)) continue;
    if (yaEstan.has(String(f.rec ?? "")) || yaEstan.has(String(f.id ?? ""))) continue;
    if (f.fecha && diasConActa.has(String(f.fecha))) continue;
    out.push({ deCalendario: true, us: f.casa === false ? ag : hg, them: f.casa === false ? hg : ag });
  }
  return out;
};

const rivalClave = valor => String(valor || "").normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
const golValido = n => (typeof n === "number" || typeof n === "string") && /^\d+$/.test(String(n).trim());
const conResultado = m => golValido(m.us) && golValido(m.them);
const temporada = fecha => Number(fecha.slice(0,4)) - (fecha.slice(5,7)<"07" ? 1 : 0);

// Balance, lista y asistente comparten los mismos encuentros. El calendario
// aporta el marcador de Liga y el acta de CoachBase aporta la ficha local.
export function partidosDeTemporada(fixtures, historial, hoy) {
  const jugados = [], revision = [], fichas = [];
  const registros = new Set();
  const calendario = fixtures.filter(f=>f && String(f.jornada).toUpperCase()!=="PT").map(f=>({
    ...f, us:f.casa===false ? f.ag : f.hg, them:f.casa===false ? f.hg : f.ag,
  }));
  const hastaHoy = m => !hoy || !m.fecha || m.fecha<=hoy;
  const coincide = (m,f) => rivalClave(m.rival) && rivalClave(m.rival)===rivalClave(f.rival);
  const enlazados = new Set();
  const agregar = m => {
    if (hastaHoy(m) && conResultado(m)) jugados.push({...m,us:Number(m.us),them:Number(m.them)});
  };
  for (const m of historial) {
    if (!m || !hastaHoy(m)) continue;
    const clave = m.id ?? m.rec;
    if (clave!=null && registros.has(clave)) continue;
    if (clave!=null) registros.add(clave);
    const enlace = m.partido && calendario.find(f=>[f.id,f.rec].some(id=>id!=null && String(id)===String(m.partido)));
    const delDia = calendario.filter(f=>m.fecha && f.fecha===m.fecha && coincide(m,f));
    const f = enlace || (delDia.length===1 ? delDia[0] : null);
    // Un 0-0 sin juego registrado puede ser una prueba del reloj. Solo se
    // aparta si la misma jornada y rival tienen resultado oficial en otra fecha.
    if (!f && !m.partido && m.fecha && /^\d+$/.test(m.j) && conResultado(m) && +m.us===0 && +m.them===0 &&
        Array.isArray(m.acta) && m.acta.every(e=>e?.type==="periodo") &&
        (!m.jugadores || (Array.isArray(m.jugadores) && !m.jugadores.some(j=>j?.minutos>0 || j?.goles>0 || j?.tarjetas>0))) &&
        calendario.some(c=>c.rffm && c.fecha && c.fecha!==m.fecha && temporada(c.fecha)===temporada(m.fecha)
          && hastaHoy(c) && conResultado(c) && String(c.jornada)===String(m.j) && coincide(m,c))) {
      revision.push(m);
      continue;
    }
    if (f && enlazados.has(f)) continue;
    if (f) enlazados.add(f);
    const oficial = f?.rffm && conResultado(f);
    const resultado = f && (oficial || !conResultado(m)) ? f : m;
    const fila = {...m, us:resultado.us, them:resultado.them, jornada:f?.jornada || m.j,
      fecha:f?.fecha || m.fecha, rival:f?.rival || m.rival, casa:f?.casa ?? m.casa,
      origen:oficial ? "RFFM" : resultado===m ? "CoachBase" : "calendario"};
    fichas.push(fila);
    agregar(fila);
  }
  for (const f of calendario) {
    if (!enlazados.has(f)) agregar({...f,origen:f.rffm ? "RFFM" : "calendario"});
  }
  jugados.sort((a,b)=>String(b.fecha||"").localeCompare(String(a.fecha||"")));
  return {jugados, revision, fichas, balance:resumenTemporada(jugados)};
}

/* Todo lo de un jugador en la temporada. `convocado` son los partidos en los
   que aparece en el acta; `partidos` los que hay en total, para poder decir
   "convocado 5 de 7". */
export const totalesDe = (historial, p) => {
  const aMano = ajusteDe(p);
  const out = { partidos: 0, convocado: 0, titular: 0, tarjetas: 0,
    minutos: aMano.minutos, goles: aMano.goles, asistencias: aMano.asistencias, aMano: hayAjuste(p) };
  for (const m of partidosConFicha(historial)) {
    out.partidos += 1;
    const j = fichaEnPartido(m, p);
    if (j) {
      out.convocado += 1;
      out.titular += j.titular ? 1 : 0;
      out.minutos += Number(j.minutos) || 0;
      out.goles += Number(j.goles) || 0;
      out.tarjetas += Number(j.tarjetas) || 0;
    }
    out.asistencias += asistenciasEnPartido(m, p);
  }
  return out;
};

/* Los minutos de la temporada, que es lo que se pinta en "menor
   participación" y en la ficha del jugador. */
export const minutosDe = (historial, p) => totalesDe(historial, p).minutos;

// Un cero registrado en el acta sí cuenta. Una convocatoria o una ficha
// sin tiempo anotado no demuestran que un jugador haya disputado minutos.
export function minutosRegistrados(historial, p) {
  let total = ajusteDe(p).minutos || null;
  for (const partido of partidosConFicha(historial)) {
    const ficha = fichaEnPartido(partido,p);
    if (!ficha || (p.rec && ficha.rec && ficha.rec !== p.rec)) continue;
    const m = ficha.minutos;
    if ((typeof m !== "number" && typeof m !== "string") || !String(m).trim() || !Number.isFinite(+m) || +m < 0) continue;
    total = (total ?? 0) + Number(m);
  }
  return total;
}

export function participacionRegistrada(historial, jugadores) {
  const plantilla = jugadores.filter(p=>!p.apoyo);
  const filas = plantilla.map(p=>({p, min:minutosRegistrados(historial,p)})).filter(f=>f.min!==null);
  const completa = filas.length===plantilla.length && filas.some(f=>f.min>0);
  return { total:plantilla.length, conDatos:filas.length,
    orden:completa ? filas.sort((a,b)=>a.min-b.min || a.p.d-b.p.d) : [] };
}

/* ---- Minutos estimados: convocados y alineaciones de cada partido ----
   Muchos partidos no se llevan con «Iniciar partido», pero sí se prepara la
   convocatoria y el once de cada jornada. Sin acta no se saben los minutos
   de verdad, así que se estima (acordado con el club): si no se ha editado
   a mano, TODOS los convocados de un partido han jugado, y cada uno cuenta
   MIN_ESTIMADOS_PARTIDO minutos -de media, lo reglamentario de un tiempo-.
   Si de un partido no hay convocatoria guardada, cuentan los del once de su
   alineación. Un partido con acta no se estima: manda el acta, para no
   sumarlo dos veces.
   Fuentes (cada una con su fecha):
   · alineaciones: { clavePartido: { fecha, lineup: { puesto: rec } } }
     (res=alineaciones-partidos);
   · convocatorias: filas de la nube { Fecha, Convocados: [rec] } (las que
     se mandan por WhatsApp) o del historial del móvil { fecha, recs, ids }
     (`ids` es el puesto en la plantilla: lo antiguo, antes de guardar recs). */
export const MIN_ESTIMADOS_PARTIDO = 35;
const ES_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const lista = (x) => (Array.isArray(x) ? x : []);
/* `hasta` (AAAA-MM-DD, opcional): no se estima nada posterior. Una
   convocatoria se manda el viernes para el partido del sábado; hasta que
   se juega, esos convocados no han jugado nada todavía. */
export const partidosEstimados = ({ alineaciones, convocatorias, historial, hasta } = {}) => {
  const conActa = new Set();
  const diasConActa = new Set();
  for (const m of partidosConFicha(historial)) {
    if (m.partido != null && m.partido !== "") conActa.add(String(m.partido));
    if (m.fecha) diasConActa.add(String(m.fecha));
  }
  /* Un partido por fecha (en fútbol base no hay dos el mismo día); lo que
     no trae fecha va por su clave. */
  const porDia = new Map();
  const entrada = (clave) => {
    if (!porDia.has(clave)) porDia.set(clave, { clave, recs: new Set(), ids: new Set(), convocatoria: false, once: false, claves: new Set() });
    return porDia.get(clave);
  };
  for (const [k, a] of Object.entries(alineaciones && typeof alineaciones === "object" ? alineaciones : {})) {
    if (!a || !a.lineup || typeof a.lineup !== "object") continue;
    const e = entrada(ES_FECHA.test(String(a.fecha || "")) ? String(a.fecha) : `p:${k}`);
    e.claves.add(String(k));
    e.once = true;
    for (const v of Object.values(a.lineup)) {
      const x = String(v ?? "");
      if (!x) continue;
      if (/^\d+$/.test(x)) e.ids.add(x); else e.recs.add(x);
    }
  }
  for (const c of lista(convocatorias)) {
    if (!c || typeof c !== "object") continue;
    const fecha = String(c.Fecha ?? c.fecha ?? "");
    if (!ES_FECHA.test(fecha)) continue;
    const recs = [...lista(c.Convocados), ...lista(c.recs)].map(String).filter(Boolean);
    const ids = recs.length ? [] : lista(c.ids).map(String).filter(Boolean);
    if (!recs.length && !ids.length) continue;
    const e = entrada(fecha);
    if (!e.convocatoria) { e.recs = new Set(); e.ids = new Set(); }
    e.convocatoria = true;
    recs.forEach((r) => e.recs.add(r));
    ids.forEach((i) => e.ids.add(i));
  }
  const tope = ES_FECHA.test(String(hasta || "")) ? String(hasta) : null;
  return [...porDia.values()].filter((e) =>
    !(ES_FECHA.test(e.clave) && diasConActa.has(e.clave)) && ![...e.claves].some((k) => conActa.has(k))
    && !(tope && ES_FECHA.test(e.clave) && e.clave > tope));
};
/* ¿Jugó (se estima que jugó) ese partido? Por su rec; lo antiguo guardado
   por puesto, por su id. */
export const participaEn = (e, p) => {
  if (!e || !p) return false;
  if (p.rec && e.recs.has(String(p.rec))) return true;
  return p.id != null && e.ids.has(String(p.id));
};
export const minutosEstimadosDe = (fuentes, p, porPartido = MIN_ESTIMADOS_PARTIDO) =>
  partidosEstimados(fuentes).filter((e) => participaEn(e, p)).length * porPartido;
/* Los minutos de la temporada con la regla acordada: lo de las actas, más
   lo puesto a mano; y si a mano no hay nada, lo estimado. `estimados` dice
   cuántos de esos minutos son estimación (para enseñarlos con «≈»). */
export const minutosConEstimacion = (fuentes, p) => {
  const reales = minutosDe(fuentes?.historial, p);
  if (ajusteDe(p).minutos > 0) return { minutos: reales, estimados: 0 };
  const estimados = minutosEstimadosDe(fuentes, p);
  return { minutos: reales + estimados, estimados };
};

/* La tabla de la temporada, una fila por jugador. Se construye desde los
   partidos y no desde la plantilla de hoy a propósito: quien se fue en
   enero jugó lo que jugó, y borrarlo de la tabla sería falsear la
   temporada. */
export const tablaTemporada = (historial, plantilla = []) => {
  const mapa = new Map();
  for (const m of partidosConFicha(historial)) {
    /* Dentro de un partido, el dorsal sí identifica: es el que llevaba ese
       día. Así una asistencia va a quien la dio aunque haya cambiado de
       dorsal más adelante. */
    const porDorsal = new Map();
    for (const j of m.jugadores) {
      if (!j) continue;
      const k = j.rec || (j.id != null ? `id:${j.id}` : `dn:${j.d}-${j.n}`);
      const a = mapa.get(k) || { rec: j.rec || null, id: j.id ?? null, d: j.d, n: j.n,
        convocado: 0, titular: 0, minutos: 0, goles: 0, asistencias: 0, tarjetas: 0, aMano: false };
      a.convocado += 1;
      a.titular += j.titular ? 1 : 0;
      a.minutos += Number(j.minutos) || 0;
      a.goles += Number(j.goles) || 0;
      a.tarjetas += Number(j.tarjetas) || 0;
      /* El dorsal y el nombre con los que se le llama son los del partido
         MÁS RECIENTE en el que aparece, no los del último que toque
         recorrer: el histórico llega del más nuevo al más viejo, y dar por
         hecho el orden es pedir que un día salga con el dorsal del año
         pasado. Se compara por fecha y punto. */
      if (!a._fecha || String(m.fecha || "") >= a._fecha) { a.d = j.d; a.n = j.n; a._fecha = String(m.fecha || ""); }
      mapa.set(k, a);
      if (j.d != null && j.d !== "") porDorsal.set(String(j.d), a);
    }
    for (const e of Array.isArray(m.acta) ? m.acta : []) {
      if (!e || e.type !== "gol") continue;
      const d = e.asistDorsal;
      if (d == null || d === "") continue;
      const a = porDorsal.get(String(d));
      if (a) a.asistencias += 1;
    }
  }
  /* Lo puesto a mano se suma encima, y quien no tiene ni un partido con acta
     pero sí ajuste entra igual: si todos sus partidos se jugaron sin la app,
     no estar en la tabla sería decir que no jugó. */
  const filas = [...mapa.values()];
  for (const p of Array.isArray(plantilla) ? plantilla : []) {
    const a = ajusteDe(p);
    if (!hayAjuste(p)) continue;
    let fila = filas.find((f) => (p.rec && f.rec === p.rec) || (p.id != null && f.id === p.id));
    if (!fila) {
      fila = { rec: p.rec || null, id: p.id ?? null, d: p.d, n: p.n,
        convocado: 0, titular: 0, minutos: 0, goles: 0, asistencias: 0, tarjetas: 0, aMano: false };
      filas.push(fila);
    }
    fila.minutos += a.minutos; fila.goles += a.goles; fila.asistencias += a.asistencias;
    fila.aMano = true;
  }
  return filas.map(({ _fecha, ...f }) => f).sort((x, y) =>
    y.goles - x.goles || y.asistencias - x.asistencias || y.minutos - x.minutos || y.titular - x.titular || x.d - y.d);
};

/* El balance de la temporada: lo primero que mira cualquier entrenador y lo
   único que no estaba en la pantalla. Solo cuenta lo que tiene resultado;
   los penaltis de una eliminatoria no cambian quién ganó el partido -eso es
   un empate con tanda, y así se cuenta aquí-. */
export const resumenTemporada = (historial) => {
  const out = { jugados: 0, ganados: 0, empatados: 0, perdidos: 0, gf: 0, gc: 0 };
  for (const m of Array.isArray(historial) ? historial : []) {
    /* `Number(null)` es 0, que es un número perfectamente finito: sin esta
       comprobación un partido anotado sin marcador contaría como 0-0. */
    if (m?.us == null || m?.them == null || m.us === "" || m.them === "") continue;
    const us = Number(m.us), them = Number(m.them);
    if (!Number.isFinite(us) || !Number.isFinite(them)) continue;
    out.jugados += 1;
    out.gf += us; out.gc += them;
    if (us > them) out.ganados += 1;
    else if (us < them) out.perdidos += 1;
    else out.empatados += 1;
  }
  return out;
};
