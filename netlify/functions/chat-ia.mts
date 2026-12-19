/* ================= ASISTENTE IA (chat PRO con Claude Haiku 5.5) =================
   /.netlify/functions/chat-ia
     GET  ?action=estado&equipo=rec      → servicio, si puede usarlo y su cupo del mes
     GET  ?action=historial&equipo=rec   → sus últimas consultas de ese equipo
     POST ?action=preguntar  { equipo, pregunta, conversacion, idioma, minutos?, estadoApp?, permisos? }
                             → { respuesta, acciones: [...] } (las acciones las ejecuta la app)
     POST ?action=borrar     { id? }     → borra una consulta o todo su historial

   Todo pasa por la sesión firmada (x-cb-token): quién pregunta, su rol y su
   correo salen SIEMPRE del token verificado, nunca de lo que mande el móvil.
   Y todo se vuelve a comprobar aquí, aunque la app ya lo haga: que es
   cuerpo técnico, que es PRO, que el equipo es suyo y que le quedan
   consultas. La clave de Anthropic (ANTHROPIC_API_KEY) solo existe en
   Netlify; el navegador nunca la ve.

   Variables de Netlify:
     ANTHROPIC_API_KEY  la clave (sin ella el servicio sale «no disponible»)
     CHAT_IA_ACTIVO     "no" lo apaga sin desplegar (por defecto, encendido)
     CHAT_IA_LIMITE     consultas al mes por persona (por defecto, 100)

   Qué se manda a la IA y qué no: ver netlify/lib/chat-ia.mts. */
import Anthropic from "@anthropic-ai/sdk";
import { conCors } from "../lib/cors.mts";
import { cuentaBorrada } from "../lib/cuentas-borradas.mts";
import { leerSesion, type Sesion } from "../lib/sesion.mts";
import { rest, supabaseActivo } from "../lib/supabase-airtable.mts";
import {
  MODELO, LIMITE_MES, MAX_PREGUNTA, POR_MINUTO, TURNOS_MEMORIA, ROLES_CHAT,
  INSTRUCCIONES, BIBLIOTECA, crearSeudonimos, prepararEquipo, estadoUso, limpiarMinutosApp,
  tipoConsulta, duracionPedida, jugadoresPedidos,
  herramientas, limpiarEstadoApp, textoEstadoApp, interpretarHerramientas,
  hoyMadrid, mesMadrid, idiomaDe, sinAcentos, costeDe,
} from "../lib/chat-ia.mts";

const j = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const enc = encodeURIComponent;
const ES_REC = /^rec[A-Za-z0-9]{2,}$/;

const config = () => {
  const n = Number(Netlify.env.get("CHAT_IA_LIMITE"));
  return {
    clave: Netlify.env.get("ANTHROPIC_API_KEY") || "",
    encendido: String(Netlify.env.get("CHAT_IA_ACTIVO") || "si").trim().toLowerCase() !== "no",
    limite: Number.isFinite(n) && n >= 0 ? Math.floor(n) : LIMITE_MES,
  };
};
/* activo · apagado (interruptor) · no_configurado (sin clave o sin base) */
const servicio = () => {
  const c = config();
  if (!c.encendido) return "apagado";
  if (!c.clave || !supabaseActivo()) return "no_configurado";
  return "activo";
};

/* ---------- ¿Quién es y qué puede? ---------- */
const CON_PRO = ["activa", "periodo de prueba"];
type Perfil = { permitido: boolean; premium: boolean; motivo: string; usuario: any; clubId: string | null };
async function perfilDe(s: Sesion): Promise<Perfil> {
  const rol = String(s.rol || "");
  const [usuario] = await rest(`usuarios?select=id,email,estado,plan,prueba_hasta,club,equipo&id=eq.${enc(s.id)}`);
  const clubId = (usuario?.club || [])[0] || null;
  if (!usuario || sinAcentos(usuario.estado) === "suspendido") return { permitido: false, premium: false, motivo: "cuenta", usuario, clubId };
  if (!ROLES_CHAT.includes(rol)) return { permitido: false, premium: false, motivo: "rol", usuario, clubId };
  if (rol === "master") return { permitido: true, premium: true, motivo: "master", usuario, clubId };
  /* El mismo criterio que la app (isPro en App.jsx), sin familia ni jugador:
     prueba vigente, suscripción de Stripe vigente o el club de la casa. */
  const prueba = String(usuario.prueba_hasta || "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(prueba) && prueba >= hoyMadrid()) return { permitido: true, premium: true, motivo: "prueba", usuario, clubId };
  const email = String(s.email || usuario.email || "").trim().toLowerCase();
  if (email) {
    const subs = await rest(`suscripciones?select=email,estado,periodo_fin&email=ilike.${enc(email.replace(/[\\%_*]/g, (c) => `\\${c}`))}`).catch(() => []);
    const vigente = (subs || []).some((r: any) => String(r.email || "").trim().toLowerCase() === email
      && CON_PRO.includes(sinAcentos(r.estado)) && (!r.periodo_fin || new Date(r.periodo_fin) > new Date()));
    if (vigente) return { permitido: true, premium: true, motivo: "suscripcion", usuario, clubId };
  }
  if (clubId) {
    const [club] = await rest(`clubes?select=nombre&id=eq.${enc(clubId)}`).catch(() => []);
    if (sinAcentos(club?.nombre).includes("chamartin vergara")) return { permitido: true, premium: true, motivo: "club", usuario, clubId };
  }
  return { permitido: true, premium: false, motivo: "no_premium", usuario, clubId };
}

/* El equipo tiene que ser el suyo; la dirección y la cuenta del club
   alcanzan a todas las categorías de su club (igual que puedeEquipo en
   airtable.mts). */
async function equipoPermitido(s: Sesion, p: Perfil, equipo: string): Promise<any | null> {
  if (!ES_REC.test(equipo)) return null;
  const [eq] = await rest(`equipos?select=*&id=eq.${enc(equipo)}`);
  if (!eq) return null;
  if (s.rol === "master") return eq;
  if (s.equipo && String(s.equipo) === equipo) return eq;
  if (["director", "club"].includes(String(s.rol)) && p.clubId && (eq.club || []).includes(p.clubId)) return eq;
  return null;
}

async function usadasDelMes(usuario: string) {
  const [f] = await rest(`chat_ia_uso?select=consultas&usuario=eq.${enc(usuario)}&mes=eq.${enc(mesMadrid())}`);
  return Number(f?.consultas) || 0;
}

/* ---------- Los datos del equipo, de Supabase ---------- */
async function datosDelEquipo(eq: any, clubId: string | null) {
  const de = (t: string, cols = "*") => rest(`${t}?select=${cols}&equipo=cs.${enc(`{${eq.id}}`)}&limit=500`).catch(() => []);
  const [jugadores, actas, partidos, convocatorias, entrenos, club] = await Promise.all([
    /* De la ficha del jugador solo lo deportivo: ni salud, ni foto, ni
       familia, ni pagos. */
    de("jugadores", "id,nombre,dorsal,posicion,estado,apoyo,ajustes"),
    de("actas", "id,fecha,rival,goles_favor,goles_contra,datos"),
    de("partidos", "id,referencia,fecha,hora,jornada,local,visitante,goles_local,goles_visitante"),
    de("convocatorias", "id,fecha,rival,convocados"),
    de("entrenamientos", "id,fecha,objetivo,duracion,bloques,plantilla"),
    clubId ? rest(`clubes?select=id,nombre&id=eq.${enc(clubId)}`).then((x: any[]) => x[0] || null).catch(() => null) : null,
  ]);
  /* Las plantillas de entrenamiento que el club comparte con sus equipos. */
  const delClub = clubId
    ? await rest(`entrenamientos?select=id,fecha,objetivo,duracion,bloques,plantilla&club=cs.${enc(`{${clubId}}`)}&plantilla=eq.true&limit=30`).catch(() => [])
    : [];
  const vistos = new Set((entrenos || []).map((e: any) => e.id));
  const recientes = [...(entrenos || [])].sort((a: any, b: any) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
  return {
    jugadores, actas, partidos, convocatorias, club,
    entrenamientos: [...recientes.slice(0, 10), ...(delClub || []).filter((e: any) => !vistos.has(e.id)).slice(0, 10)],
  };
}

/* La sesión de entrenamiento que el entrenador tiene abierta en el móvil
   (opcional): solo títulos, minutos y objetivo, recortados. */
const sesionLimpia = (x: any) => {
  if (!x || typeof x !== "object" || !Array.isArray(x.bloques)) return null;
  return {
    objetivo: String(x.objetivo || "").slice(0, 120),
    bloques: x.bloques.slice(0, 12).map((b: any) => ({ titulo: String(b?.titulo || "").slice(0, 80), min: Number(b?.min) || 0 })),
  };
};

const atender = async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "";
  const s = await leerSesion(req);
  if (!s) return j({ ok: false, motivo: "sesion" }, 401);
  if (await cuentaBorrada(String(s.id)).catch(() => false)) return j({ ok: false, motivo: "sesion" }, 401);
  if (!supabaseActivo()) return j({ ok: false, motivo: "no_configurado", servicio: "no_configurado" }, 503);

  let perfil: Perfil;
  try { perfil = await perfilDe(s); } catch (e) {
    console.error("[chat-ia] perfil:", e);
    return j({ ok: false, motivo: "caido", servicio: servicio() }, 503);
  }
  const { limite } = config();

  /* ---------- ESTADO ---------- */
  if (action === "estado" && req.method === "GET") {
    let usadas = 0, tablas = true;
    try { usadas = await usadasDelMes(s.id); } catch { tablas = false; }
    return j({
      ok: true, servicio: tablas ? servicio() : "no_configurado",
      permitido: perfil.permitido, premium: perfil.premium, motivo: perfil.motivo,
      uso: estadoUso(usadas, limite), modelo: MODELO,
    });
  }

  if (!perfil.permitido) return j({ ok: false, motivo: perfil.motivo }, 403);

  /* ---------- HISTORIAL ---------- */
  if (action === "historial" && req.method === "GET") {
    const equipo = String(url.searchParams.get("equipo") || "");
    const filtro = ES_REC.test(equipo) ? `&equipo=eq.${enc(equipo)}` : "";
    try {
      const filas = await rest(`chat_ia_mensajes?select=id,conversacion,pregunta,respuesta,creado,equipo&usuario=eq.${enc(s.id)}${filtro}&order=creado.desc&limit=40`);
      return j({ ok: true, mensajes: (filas || []).reverse() });
    } catch {
      return j({ ok: true, mensajes: [] });
    }
  }

  /* ---------- BORRAR ---------- */
  if (action === "borrar" && req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    const id = Number(b?.id);
    await rest(`chat_ia_mensajes?usuario=eq.${enc(s.id)}${Number.isInteger(id) && id > 0 ? `&id=eq.${id}` : ""}`, { method: "DELETE" }).catch(() => null);
    return j({ ok: true });
  }

  /* ---------- PREGUNTAR ---------- */
  if (action === "preguntar" && req.method === "POST") {
    if (!perfil.premium) return j({ ok: false, motivo: "no_premium" }, 403);
    const sv = servicio();
    if (sv !== "activo") return j({ ok: false, motivo: sv, servicio: sv }, 503);
    const b = await req.json().catch(() => null);
    const pregunta = String(b?.pregunta || "").replace(/\s+$/g, "").trim();
    if (!pregunta) return j({ ok: false, motivo: "pregunta" }, 400);
    if (pregunta.length > MAX_PREGUNTA) return j({ ok: false, motivo: "larga", max: MAX_PREGUNTA }, 400);
    const plan = b?.planificacion;
    if (plan !== undefined && (!plan || typeof plan.pre !== "boolean" || !Number.isInteger(plan.total)
      || (plan.pre ? plan.total < 1 || plan.total > 12 : plan.total !== 10))) {
      return j({ok:false,motivo:"planificacion"},400);
    }
    const conversacion = String(b?.conversacion || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 40);
    const eq = await equipoPermitido(s, perfil, String(b?.equipo || s.equipo || ""));
    if (!eq) return j({ ok: false, motivo: "equipo" }, 403);

    /* Freno por minuto: un bucle o un dedo nervioso no se come el mes. */
    const haceUnMinuto = new Date(Date.now() - 60_000).toISOString();
    const recientes = await rest(`chat_ia_mensajes?select=id&usuario=eq.${enc(s.id)}&creado=gt.${enc(haceUnMinuto)}&limit=${POR_MINUTO}`).catch(() => []);
    if ((recientes || []).length >= POR_MINUTO) return j({ ok: false, motivo: "rapido" }, 429);

    /* Reserva atómica de la consulta del mes. */
    const mes = mesMadrid();
    let n: number;
    try {
      n = Number(await rest("rpc/chat_ia_reservar", { method: "POST", body: { p_usuario: s.id, p_mes: mes, p_limite: limite } }));
    } catch (e) {
      console.error("[chat-ia] reservar:", e);
      return j({ ok: false, motivo: "no_configurado", servicio: "no_configurado" }, 503);
    }
    if (n < 0) return j({ ok: false, motivo: "limite", uso: estadoUso(limite, limite) }, 429);

    const cerrar = (ok: boolean, u: any = {}) => rest("rpc/chat_ia_cerrar", { method: "POST", body: {
      p_usuario: s.id, p_mes: mes, p_ok: ok,
      p_entrada: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0),
      p_salida: u.output_tokens || 0, p_cache: u.cache_read_input_tokens || 0,
    } }).then((x: any) => Number(x)).catch(() => (ok ? n : n - 1));

    try {
      // Una propuesta estructurada sin memoria ni permisos para ejecutar acciones.
      if (plan) {
        const jugadores = await rest(`jugadores?select=id,nombre,dorsal&equipo=cs.${enc(`{${eq.id}}`)}&limit=500`);
        const seud = crearSeudonimos(jugadores.map((x:any)=>({rec:x.id,nombre:x.nombre,dorsal:x.dorsal})));
        const campos = ["objetivo","indicador","tarea"];
        const client = new Anthropic({apiKey:config().clave,maxRetries:0,timeout:50000});
        const resp = await client.messages.create({
          model:MODELO,max_tokens:3500,
          system:`Eres especialista en planificación de fútbol. Redacta en el idioma ${idiomaDe(b.idioma)}.
Propón exactamente ${plan.total} ${plan.pre?"semanas de pretemporada":"meses de temporada de septiembre a junio"} en orden.
Categoría y formato: ${seud.seudonimizar(String(eq.categoria||"").slice(0,40)+" "+String(eq.formato||"").slice(0,30))}.
El dato PJ indica el número de partidos programados. Respeta las prioridades, progresión, objetivo colectivo y calendario de cada periodo. Adapta el esfuerzo a la edad y la recuperación, en especial cerca de partidos.
Para cada periodo define una conducta observable (objetivo), un indicador medible con criterio de éxito (indicador) y un ejercicio breve aplicable (tarea).
Varía las tareas y aumenta gradualmente la dificultad. Sin nombres, información personal, diagnósticos ni resultados inventados.
Texto plano. Máximo 75 caracteres para tarea y 150 para cada otro campo.`,
          messages:[{role:"user",content:seud.seudonimizar(pregunta)}],
          tool_choice:{type:"tool",name:"proponer_plan"},
          tools:[{name:"proponer_plan",description:"Propuesta para revisión del entrenador",input_schema:{
            type:"object",required:["periodos"],properties:{periodos:{type:"array",items:{
              type:"object",required:campos,properties:Object.fromEntries(campos.map(k=>[k,{type:"string"}]))
            }}}
          }}],
        });
        const datos:any = resp.content.find(x=>x.type==="tool_use" && x.name==="proponer_plan");
        const ps = datos?.input?.periodos;
        if (resp.stop_reason!=="tool_use" || !Array.isArray(ps) || ps.length!==plan.total ||
            !ps.every(p=>campos.every(k=>typeof p?.[k]==="string" && p[k].trim() && p[k].length<=(k==="tarea"?80:220)))) {
          const usadas = await cerrar(false,resp.usage);
          return j({ok:false,motivo:"formato",uso:estadoUso(usadas,limite)},502);
        }
        const periodos = ps.map(p=>({objetivo:p.objetivo.trim(),indicador:p.indicador.trim(),tarea:p.tarea.trim()}));
        const respuesta = periodos.map((p,i)=>(i+1)+". "+p.objetivo+" · "+p.tarea+" · "+p.indicador).join("\n");
        const usadas = await cerrar(true,resp.usage);
        await rest("chat_ia_mensajes",{method:"POST",body:[{usuario:s.id,equipo:eq.id,conversacion,pregunta:seud.seudonimizar(pregunta),respuesta,
          tokens_entrada:resp.usage.input_tokens,tokens_salida:resp.usage.output_tokens}]}).catch(()=>null);
        return j({ok:true,periodos,uso:estadoUso(usadas,limite)});
      }
      const datos = await datosDelEquipo(eq, perfil.clubId);
      const seud = crearSeudonimos((datos.jugadores || []).map((x: any) => ({ rec: x.id, nombre: x.nombre, dorsal: x.dorsal })));
      const recs = new Set<string>((datos.jugadores || []).map((x: any) => String(x.id)));
      const prep = prepararEquipo({
        hoy: hoyMadrid(), idioma: idiomaDe(b?.idioma), equipo: eq, club: datos.club,
        jugadores: datos.jugadores, actas: datos.actas, partidos: datos.partidos,
        convocatorias: datos.convocatorias, entrenamientos: datos.entrenamientos,
        sesionActual: sesionLimpia(b?.sesion),
        minutosApp: limpiarMinutosApp(b?.minutos, recs),
      }, seud);
      const contexto = prep.texto;
      /* El asistente como agente: herramientas para cambiar la alineación,
         la convocatoria y el entrenamiento (solo las que su rol permite en
         la app), y lo que hay ahora en sus pantallas. */
      const tipo = tipoConsulta(pregunta);
      const total = duracionPedida(pregunta);
      const nJug = jugadoresPedidos(pregunta);
      const pm = b?.permisos || {};
      // Las versiones anteriores sin sección y la portada tienen alcance general.
      const seccion = b.seccion === undefined ? "inicio" : /^[a-z]{2,30}$/.test(b.seccion) && typeof b.seccion==="string" ? b.seccion : "otra";
      const permite = (k:string) => pm[k] === true && (seccion==="inicio" || seccion===k);
      const actual = limpiarEstadoApp(b?.estadoApp, recs);
      const tools = herramientas({
        alineacion: permite("alineacion"), convocatoria: permite("convocatoria"), entrenamiento: permite("entrenamiento"),
      }, seccion==="entrenamiento").filter(t => !b.editandoPublicada || t.name!=="publicar_entrenamiento");
      const estado = textoEstadoApp(actual, seud);
      const foco = `[Sección activa: ${seccion}. Interpreta «aquí» y «esto» según esta pantalla. Solo cambia datos si lo piden y tienes la herramienta. Si falta, orienta sin afirmar que hiciste cambios.${seccion==="entrenamiento" ? " Para cambios parciales usa ajustar_entrenamiento. Reserva crear_entrenamiento para una sesión nueva o una sustitución completa. No combines ambas herramientas." : ""}${b.editandoPublicada ? " La sesión abierta ya está publicada. El entrenador debe guardar la edición." : ""}]`;

      /* Memoria corta: los últimos turnos de ESTA conversación, con los
         nombres otra vez cambiados por códigos. */
      const previos = conversacion
        ? await rest(`chat_ia_mensajes?select=pregunta,respuesta&usuario=eq.${enc(s.id)}&equipo=eq.${enc(eq.id)}&conversacion=eq.${enc(conversacion)}&order=creado.desc&limit=${TURNOS_MEMORIA}`).catch(() => [])
        : [];
      const messages: Anthropic.MessageParam[] = [];
      for (const m of [...(previos || [])].reverse()) {
        messages.push({ role: "user", content: seud.seudonimizar(String(m.pregunta).slice(0, MAX_PREGUNTA)) });
        messages.push({ role: "assistant", content: seud.seudonimizar(String(m.respuesta).slice(0, 4000)) });
      }
      const pista = total ? `\n[Duración pedida: ${total} minutos exactos.]` : "";
      messages.push({ role: "user", content: `${b.seccion ? foco+"\n" : ""}${seud.seudonimizar(pregunta)}${pista}${estado ? `\n\n${estado}` : ""}` });

      /* Netlify corta a los 60 s. Alineaciones y sesiones piensan un poco
         más (esfuerzo medio); el resto, rápido. */
      const largo = tipo !== "libre";
      const client = new Anthropic({ apiKey: config().clave, maxRetries: largo ? 0 : 1, timeout: largo ? 50_000 : 30_000 });
      /* Instrucciones y biblioteca son iguales para todos los entrenadores
         (caché compartida); el bloque del equipo, igual para toda la
         conversación (caché por equipo). */
      const sistema = [
        { type: "text", text: INSTRUCCIONES },
        { type: "text", text: BIBLIOTECA, cache_control: { type: "ephemeral" } },
        { type: "text", text: contexto, cache_control: { type: "ephemeral" } },
      ];
      const pedir = (conHerr: boolean) => client.messages.create({
        model: MODELO,
        max_tokens: largo ? 6000 : 3000,
        output_config: { effort: largo ? "medium" : "low" },
        system: sistema,
        ...(conHerr && tools.length ? { tools, tool_choice: { type: "auto" } } : {}),
        messages,
      } as any);
      let resp: Anthropic.Message;
      try {
        resp = await pedir(true);
      } catch (e) {
        /* Si la API no aceptara las herramientas, la misma pregunta sin
           ellas: mejor una respuesta que ninguna. */
        if (!tools.length || !(e instanceof Anthropic.BadRequestError)) throw e;
        console.error("[chat-ia] herramientas rechazadas, se repite sin ellas:", e.message);
        resp = await pedir(false);
      }

      const u: any = resp.usage || {};
      if (resp.stop_reason === "refusal") {
        const usadas = await cerrar(false, u);
        return j({ ok: false, motivo: "rechazo", uso: estadoUso(usadas, limite) }, 200);
      }
      let texto = resp.content.filter((x: any) => x.type === "text").map((x: any) => x.text).join("\n").trim();
      const usos = resp.content.filter((x: any) => x.type === "tool_use").map((x: any) => ({ name: x.name, input: x.input }));
      const autorizados = usos.filter((u:any)=>tools.some(t=>t.name===u.name));
      const ajuste = autorizados.some((u:any)=>u.name==="ajustar_entrenamiento");
      const hecho = interpretarHerramientas(ajuste ? autorizados.filter((u:any)=>u.name==="ajustar_entrenamiento") : autorizados,
        prep, { total, jugadores: nJug, bloques: actual?.entreno.bloques.length });
      if (hecho.texto) texto = [texto, hecho.texto].filter(Boolean).join("\n\n");
      if (!texto) {
        const usadas = await cerrar(false, u);
        return j({ ok: false, motivo: "vacia", uso: estadoUso(usadas, limite) }, 502);
      }
      if (resp.stop_reason === "max_tokens") texto += "\n\n…";
      const respuesta = seud.restaurar(texto);
      const usadas = await cerrar(true, u);
      const [fila] = await rest("chat_ia_mensajes", { method: "POST", prefer: "return=representation", body: [{
        usuario: s.id, equipo: eq.id, conversacion, pregunta, respuesta,
        tokens_entrada: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0),
        tokens_salida: u.output_tokens || 0,
      }] }).catch((e: any) => { console.error("[chat-ia] guardar:", e); return [null]; });
      /* Lo de hace más de un año se borra: no hace falta guardarlo más. */
      const haceUnAño = new Date(Date.now() - 365 * 86400_000).toISOString();
      rest(`chat_ia_mensajes?usuario=eq.${enc(s.id)}&creado=lt.${enc(haceUnAño)}`, { method: "DELETE" }).catch(() => null);
      console.log(`[chat-ia] ${s.id} ${eq.id} ok · in ${u.input_tokens || 0} cache+${u.cache_creation_input_tokens || 0}/${u.cache_read_input_tokens || 0} out ${u.output_tokens || 0} · $${costeDe({ entrada: u.input_tokens, salida: u.output_tokens, cacheLectura: u.cache_read_input_tokens, cacheEscritura: u.cache_creation_input_tokens }).toFixed(5)}`);
      return j({ ok: true, respuesta, acciones: hecho.acciones, id: fila?.id ?? null, creado: fila?.creado ?? new Date().toISOString(), uso: estadoUso(usadas, limite) });
    } catch (e: any) {
      const usadas = await cerrar(false);
      /* Sin la clave buena o sin saldo en Anthropic, el panel dice «no
         disponible» en vez de un error. */
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
        console.error("[chat-ia] clave de Anthropic rechazada:", e.message);
        return j({ ok: false, motivo: "no_configurado", servicio: "no_configurado", uso: estadoUso(usadas, limite) }, 503);
      }
      if (e instanceof Anthropic.RateLimitError) {
        console.error("[chat-ia] límite de Anthropic:", e.message);
        return j({ ok: false, motivo: "saturado", uso: estadoUso(usadas, limite) }, 503);
      }
      console.error("[chat-ia] fallo:", e?.status || "", e?.message || e);
      return j({ ok: false, motivo: "caido", uso: estadoUso(usadas, limite) }, 503);
    }
  }

  return j({ ok: false, motivo: "accion" }, 400);
};

export default conCors(atender);
