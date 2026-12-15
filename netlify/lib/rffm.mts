import { rest } from "./supabase-airtable.mts";

const base = "https://www.rffm.es";
const codigo = (v: unknown) => typeof v === "string" && /^[1-9]\d{0,11}$/.test(v);
function exigir(ok: unknown) { if (!ok) throw new Error("rffm_datos"); }
const nombre = (v: unknown) => typeof v === "string" ? v.trim().slice(0, 170) : "";
const cache = new Map<string,{hasta:number, datos:any}>();

// Solo rutas de competición públicas. No se aceptan URLs del cliente.
async function leer(ruta: string) {
  const copia = cache.get(ruta);
  if (copia && copia.hasta > Date.now()) return copia.datos;
  const r = await fetch(base + ruta, { signal: AbortSignal.timeout(8500), redirect: "error" });
  exigir(r.ok);
  let datos;
  if (ruta.startsWith("/api/")) datos = await r.json();
  else {
    const html = await r.text();
    const raw = html.match(/<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    const p = JSON.parse(raw || "{}")?.props?.pageProps;
    exigir(p);
    if (ruta.includes("/calendario?")) {
      const consulta = new URL(base + ruta).searchParams;
      consulta.forEach((v,k) => exigir(String(p.query?.[k]) === v));
      datos = extraerCalendario(p.calendar);
    } else if (ruta.includes("/clasificaciones?")) {
      const q = new URL(base + ruta).searchParams;
      const s = p.standings;
      exigir(p.season?.cod_temporada === q.get("temporada") && String(p.idGameType) === (q.get("tipojuego") || "1")
        && s?.estado === "1" && s.codigo_competicion === q.get("competicion") && s.codigo_grupo === q.get("grupo")
        && (!q.has("jornada") || String(s.jornada) === q.get("jornada")) && Array.isArray(s.clasificacion));
      datos = { jornada:s.jornada, filas:s.clasificacion };
    } else if (ruta.includes("/goleadores?")) {
      const q = new URL(base + ruta).searchParams;
      exigir(p.season?.cod_temporada === q.get("temporada") && String(p.idGameType) === (q.get("tipojuego") || "1")
        && p.competition?.codigo === q.get("competicion") && p.group?.codigo === q.get("grupo")
        && p.group.clasificacion_goleadores === "1" && p.scorers?.estado === "1" && Array.isArray(p.scorers.goles));
      datos = p.scorers.goles.map(({ codigo_equipo, codigo_jugador, jugador, goles, nombre_equipo }:any) =>
        ({ codigo_equipo, codigo_jugador, jugador, goles, nombre_equipo }));
    } else datos = { temporadas: p.seasons.slice(0,3).map((s:any) => ({ codigo:s.cod_temporada, nombre:s.nombre })),
      modalidades:p.gameTypes.map((g:any) => ({ codigo:g.codigo_tipo_juego, nombre:g.nombre })) };
  }
  exigir(datos);
  if (cache.size >= 30) cache.delete(cache.keys().next().value!);
  cache.set(ruta,{datos,hasta:Date.now()+ (/\/(calendario|goleadores|clasificaciones)\?/.test(ruta) ? 300000 : 3600000)});
  return datos;
}

function fechaISO(v: string) {
  const m = /^(\d\d)-(\d\d)-(\d{4})$/.exec(v);
  if (!m) return "";
  const iso = m[3]+"-"+m[2]+"-"+m[1];
  return Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().slice(0,10) === iso ? iso : "";
}
const goles = (v: unknown) => v != null && /^\d{1,3}$/.test(String(v)) ? Number(v) : null;

export function extraerCalendario(c:any) {
  exigir(c?.estado === "1" && Array.isArray(c.rounds));
  const equipos = new Map<string,string>();
  const partidos = new Map<string,any>();
  const pendientes = [];
  for (const j of c.rounds) for (const m of j.equipos || []) {
    const a = String(m.codigo_equipo_local), b = String(m.codigo_equipo_visitante);
    const local = nombre(m.equipo_local), visitante = nombre(m.equipo_visitante);
    if (!codigo(a) || !codigo(b) || a === b || !local || !visitante) continue;
    equipos.set(a,local); equipos.set(b,visitante);
    const fecha = fechaISO(m.fecha);
    const id = codigo(String(m.codacta)) ? String(m.codacta) : null;
    const partido = { id, a,b,local,visitante,fecha,
      hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(m.hora) ? m.hora : "",
      lugar:nombre(m.campo), jornada:String(j.codjornada), gl:goles(m.goles_casa), gv:goles(m.goles_visitante) };
    // Los cruces sin fecha o sin código se muestran, pero no se insertan como partidos.
    if (fecha && id) partidos.set(id,partido);
    else pendientes.push(partido);
  }
  exigir(partidos.size + pendientes.length > 0 && partidos.size + pendientes.length <= 1500);
  return { titulo:[c.temporada,c.competicion,c.grupo].map(nombre).join(" · "),
    equipos:Array.from(equipos,([codigo,nombre])=>({codigo,nombre})).sort((a,b)=>a.nombre.localeCompare(b.nombre,"es")),
    partidos:[...partidos.values()], pendientes };
}

async function calendario(s:any) {
  const { temporada,tipojuego,competicion,grupo } = s;
  exigir([temporada,tipojuego,competicion,grupo].every(codigo));
  const ruta = "/competicion/calendario?" + new URLSearchParams({temporada,tipojuego,competicion,grupo});
  return { ...await leer(ruta), enlace:base+ruta };
}
export async function opcionesRffm(p:URLSearchParams) {
  const t=p.get("temporada"), m=p.get("tipojuego"), c=p.get("competicion");
  const lista = (datos:any[]) => datos.filter(x=>codigo(x.codigo)).map(x=>({codigo:x.codigo,nombre:nombre(x.nombre)}));
  switch (p.get("lista")) {
    case "base": return leer("/competicion/resultados-y-jornadas");
    case "competiciones":
      exigir(codigo(t) && codigo(m));
      return lista(await leer(`/api/competitions?temporada=${t}&tipojuego=${m}`));
    case "grupos":
      exigir(codigo(c));
      return lista(await leer(`/api/groups?competicion=${c}`));
    case "equipos": {
      const cal=await calendario(Object.fromEntries(p));
      return cal.equipos.map((e:any)=>({...e,total:cal.partidos.filter((p:any)=>[p.a,p.b].includes(e.codigo)).length}));
    }
    default: throw new Error("lista");
  }
}

export async function vinculoRffm(team:string) {
  const [v]=await rest(`rffm_equipos?select=seleccion,actualizado,total&equipo=eq.${team}`);
  return v || null;
}

// Abreviar en el servidor, antes de serializar. Un formato desconocido
// no debe acabar enviando el campo original al navegador.
function nombrePublico(valor:unknown) {
  const partes=nombre(valor).split(",").map(x=>x.trim());
  if (partes.length!==2) return "Nombre reservado";
  const inicial=partes[0].match(/^\p{L}/u)?.[0];
  const pila=partes[1].split(/\s+/)[0];
  if (!inicial || !/^\p{L}[\p{L}\p{M}’'-]*$/u.test(pila)) return "Nombre reservado";
  return pila[0].toLocaleUpperCase("es")+pila.slice(1).toLocaleLowerCase("es")+" "+inicial.toLocaleUpperCase("es")+".";
}

// Lectura independiente del límite de importación y de los cambios en las actas locales.
export async function panelRffm(s:any) {
  const {temporada,tipojuego,competicion,grupo,equipo}=s;
  exigir([temporada,tipojuego,competicion,grupo,equipo].every(codigo));
  const contexto=new URLSearchParams({temporada,competicion,grupo});
  const consulta=new URLSearchParams(contexto);
  if (tipojuego!=="1") consulta.set("tipojuego",tipojuego);
  const rutas={
    calendario:"/competicion/calendario?"+new URLSearchParams({temporada,tipojuego,competicion,grupo,equipo}),
    clasificacion:"/competicion/clasificaciones?"+consulta,
    goleadores:"/competicion/goleadores?"+consulta,
    resultados:"/competicion/resultados-y-jornadas",
  };
  const [cal,tabla,lista]=await Promise.all([rutas.calendario,rutas.clasificacion,rutas.goleadores]
    .map(r=>leer(r).catch(()=>null)));
  const propios=cal && [...cal.partidos,...cal.pendientes].filter(m=>m.a===equipo || m.b===equipo);
  const partidos=propios?.length ? propios.map((m:any)=>({
    jornada:m.jornada, fecha:m.fecha, hora:m.hora, campo:m.lugar, casa:m.a===equipo,
    rival:m.a===equipo ? m.visitante : m.local,
    marcador:m.gl===null || m.gv===null ? null : [m.gl,m.gv],
    acta:m.id ? base+"/acta-partido/"+m.id+"?"+contexto : null,
  })).sort((a:any,b:any)=>Number(a.jornada)-Number(b.jornada)) : null;
  const clasificacion=tabla?.filas.some((f:any)=>f.codequipo===equipo) ? tabla.filas.map((f:any)=>({
    propio:f.codequipo===equipo, equipo:nombre(f.nombre), posicion:goles(f.posicion),
    pj:goles(f.jugados), g:goles(f.ganados), e:goles(f.empatados), p:goles(f.perdidos),
    gf:goles(f.goles_a_favor), gc:goles(f.goles_en_contra),
    puntos:/^-?\d+$/.test(String(f.puntos)) ? Number(f.puntos) : null,
  })) : null;
  const equipos=new Map(cal?.equipos.map((e:any)=>[e.codigo,e.nombre]));
  const goleadores=lista?.filter((f:any)=>codigo(f.codigo_equipo) && goles(f.goles)!==null)
    .map((f:any)=>({propio:f.codigo_equipo===equipo,nombre:nombrePublico(f.jugador),
      equipo:equipos.get(f.codigo_equipo) || nombre(f.nombre_equipo), goles:goles(f.goles)}))
    .sort((a:any,b:any)=>b.goles-a.goles) ?? null;
  return { titulo:cal?.titulo || s.titulo, nombre:s.nombre, partidos, clasificacion, goleadores,
    jornada:clasificacion ? tabla.jornada : null,
    enlaces:Object.fromEntries(Object.entries(rutas).map(([k,r])=>[k,base+r])) };
}

// La RFFM publica «APELLIDOS, NOMBRE». Se admiten nombres de pila abreviados
// al primer nombre y la omisión del segundo apellido, nunca coincidencias difusas.
const normalizar = (s:string) => nombre(s).toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u0302\u0308]/g,"").normalize("NFC").replace(/\s+/g," ");

export function repartirGoles(filas:any[], equipo:string, plantilla:any[]) {
  const vistos = new Set<string>();
  const lista = filas.filter(f=>f.codigo_equipo===equipo).map(f=>{
    const n = goles(f.goles);
    exigir(codigo(f.codigo_jugador) && !vistos.has(f.codigo_jugador) && n !== null);
    vistos.add(f.codigo_jugador);
    const partes = normalizar(f.jugador).split(",").map(x=>x.trim());
    const opciones = new Set<string>();
    if (partes.length === 2 && partes.every(Boolean)) {
      const [apellidos,pila] = partes;
      const primero = apellidos.match(/^(?:(?:de|del|la|las|los|y) )*\S+/)?.[0] || apellidos;
      for (const a of [apellidos,primero]) for (const p of [pila,pila.split(" ")[0]]) opciones.add(p+" "+a);
    }
    return { goles:n!, candidatos:plantilla.filter(p=>opciones.has(normalizar(p.nombre))).map(p=>p.id) };
  });
  let sinAsignar = 0;
  const jugadores = [];
  for (const f of lista) {
    const [id] = f.candidatos;
    if (f.candidatos.length===1 && !lista.some(o=>o!==f && o.candidatos.includes(id))) {
      jugadores.push({id,goles:f.goles});
    } else sinAsignar += f.goles;
  }
  return { jugadores:jugadores.sort((a,b)=>b.goles-a.goles), sinAsignar };
}

async function leerGoleadores(team:string,s:any) {
  const {temporada,tipojuego,competicion,grupo,equipo}=s;
  const ruta="/competicion/goleadores?"+new URLSearchParams({temporada,tipojuego,competicion,grupo});
  const filas=await leer(ruta);
  const plantilla=await rest("jugadores?select=id,nombre&equipo=cs."+encodeURIComponent("{"+team+"}"));
  return {...repartirGoles(filas,equipo,plantilla), enlace:base+ruta};
}

// El calendario completo de la Federación permite reconstruir el balance
// incluso si la clasificación está temporalmente vacía. No intervienen actas locales.
export async function balanceLiga(s:any, partidos:any[]) {
  const {temporada,tipojuego,competicion,grupo,equipo}=s;
  const b={jugados:0,ganados:0,empatados:0,perdidos:0,gf:0,gc:0};
  let ultima=0;
  for (const m of partidos) {
    if ((m.a!==equipo && m.b!==equipo) || m.gl==null || m.gv==null) continue;
    const [gf,gc]=m.a===equipo ? [m.gl,m.gv] : [m.gv,m.gl];
    b.jugados++; b.gf+=gf; b.gc+=gc;
    if (gf>gc) b.ganados++; else if (gf<gc) b.perdidos++; else b.empatados++;
    if (codigo(m.jornada)) ultima=Math.max(ultima,Number(m.jornada));
  }
  const respaldo={...b,enlace:s.enlace,fuente:"calendario"};
  if (!ultima) return respaldo;
  const jornada=String(ultima);
  const ruta="/competicion/clasificaciones?"+new URLSearchParams({temporada,tipojuego,competicion,grupo,jornada});
  const tabla=await leer(ruta).catch(()=>null);
  const fila=tabla?.filas.find((f:any)=>f.codequipo===equipo);
  if (!fila) return respaldo;
  const campos=[fila.jugados,fila.ganados,fila.empatados,fila.perdidos,fila.goles_a_favor,fila.goles_en_contra,fila.posicion,fila.puntos];
  if (!campos.every((v,i)=>(i===7 ? /^-?\d+$/ : /^\d+$/).test(String(v)))) return respaldo;
  const [jugados,ganados,empatados,perdidos,gf,gc,posicion,puntos]=campos.map(Number);
  if (jugados!==ganados+empatados+perdidos || jugados<b.jugados || !posicion) return respaldo;
  return {jugados,ganados,empatados,perdidos,gf,gc,posicion,puntos,jornada,enlace:base+ruta,fuente:"clasificacion"};
}

// Duración reglamentaria de la competición, independiente de los minutos
// disputados por cada jugador. Solo el formato de dos partes encaja en el reloj.
export function minutosParte(c:any) {
  const minutos=Number(c?.minutos_juego);
  return Number(c?.numero_partes)===2 && Number.isInteger(minutos) && minutos>0 && minutos<=120 && minutos%2===0
    ? minutos/2 : null;
}

export async function sincronizarRffm(team:string,s:any,autor:string|null) {
  const {temporada,tipojuego,competicion,grupo,equipo}=s;
  exigir([temporada,tipojuego,competicion,grupo,equipo].every(codigo));
  const [cal,competiciones]=await Promise.all([
    calendario(s),
    leer(`/api/competitions?temporada=${temporada}&tipojuego=${tipojuego}`).catch(()=>[]),
  ]);
  const competicionOficial=Array.isArray(competiciones) && competiciones.find(c=>c.codigo===competicion);
  const parte=minutosParte(competicionOficial) || (autor===null ? s.parte : null);
  const elegido=cal.equipos.find((e:any)=>e.codigo===equipo);
  exigir(elegido);
  const partidos=cal.partidos.filter((p:any)=>p.a===equipo || p.b===equipo);
  exigir(partidos.length && partidos.length<=100);
  const seleccion={temporada,tipojuego,competicion,grupo,equipo,parte,nombre:elegido.nombre,titulo:cal.titulo,enlace:cal.enlace};
  // El calendario sigue funcionando si falla la tabla pública de goleadores.
  const desglose=leerGoleadores(team,seleccion).catch(()=>null);
  const clasificacion=balanceLiga(seleccion,partidos);
  const resultado=await rest("rpc/rffm_sincronizar",{method:"POST",body:{
    p_equipo:team,p_seleccion:seleccion,p_autor:autor,p_partidos:partidos.map((m:any)=>({...m,parte})),
  }});
  if (!resultado?.actualizado) return resultado;
  const [datos,balance]=await Promise.all([desglose,clasificacion]);
  // Impide que una lectura lenta sobrescriba otra sincronización o un cambio de grupo.
  await rest("rffm_equipos?equipo=eq."+encodeURIComponent(team)+"&actualizado=eq."+encodeURIComponent(resultado.actualizado), {
    method:"PATCH",prefer:"return=minimal",body:{
      balance:{...balance,actualizado:resultado.actualizado},
      ...(datos ? {goleadores:{...datos,actualizado:resultado.actualizado}} : {})
    }
  }).catch(()=>console.warn("[RFFM] No se guardaron las estadísticas"));
  return resultado;
}
