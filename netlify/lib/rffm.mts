import { rest } from "./supabase-airtable.mts";

const base = "https://www.rffm.es";
const codigo = (v: unknown) => typeof v === "string" && /^[1-9]\d{0,11}$/.test(v);
function exigir(ok: unknown) { if (!ok) throw new Error("rffm_datos"); }
const nombre = (v: unknown) => typeof v === "string" ? v.trim().slice(0, 170) : "";
const cache = new Map<string,{hasta:number, datos:any}>();

// Solo el selector público y el calendario. No se aceptan URLs del cliente.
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
    } else datos = { temporadas: p.seasons.slice(0,3).map((s:any) => ({ codigo:s.cod_temporada, nombre:s.nombre })),
      modalidades:p.gameTypes.map((g:any) => ({ codigo:g.codigo_tipo_juego, nombre:g.nombre })) };
  }
  exigir(datos);
  if (cache.size >= 30) cache.delete(cache.keys().next().value!);
  cache.set(ruta,{datos,hasta:Date.now()+ (ruta.includes("/calendario?") ? 300000 : 3600000)});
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
  for (const j of c.rounds) for (const m of j.equipos || []) {
    const a = String(m.codigo_equipo_local), b = String(m.codigo_equipo_visitante);
    const local = nombre(m.equipo_local), visitante = nombre(m.equipo_visitante);
    if (!codigo(a) || !codigo(b) || a === b || !local || !visitante) continue;
    equipos.set(a,local); equipos.set(b,visitante);
    const fecha = fechaISO(m.fecha);
    if (!fecha || !codigo(String(m.codacta))) continue;
    partidos.set(String(m.codacta), { id: String(m.codacta), a,b,local,visitante,fecha,
      hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(m.hora) ? m.hora : "",
      lugar:nombre(m.campo), jornada:String(j.codjornada), gl:goles(m.goles_casa), gv:goles(m.goles_visitante) });
  }
  exigir(partidos.size && partidos.size <= 1500);
  return { titulo:[c.temporada,c.competicion,c.grupo].map(nombre).join(" · "),
    equipos:Array.from(equipos,([codigo,nombre])=>({codigo,nombre})).sort((a,b)=>a.nombre.localeCompare(b.nombre,"es")),
    partidos:[...partidos.values()] };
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
  return rest("rpc/rffm_sincronizar",{method:"POST",body:{
    p_equipo:team,p_seleccion:seleccion,p_autor:autor,p_partidos:partidos.map((m:any)=>({...m,parte})),
  }});
}
