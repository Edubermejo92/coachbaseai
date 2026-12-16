// El listado general de equipos es público. Solo sirve como respaldo dentro
// del club identificado por la sesión, nunca para ampliar sus permisos.
export function categoriasInicio(categorias, equipos, clubRec, actual) {
  const opciones = new Map();
  const agregar = (rec, nombre) => {
    if (rec && nombre?.trim()) opciones.set(rec, {rec, nombre:nombre.trim()});
  };
  if (actual && (!clubRec || !actual.clubRec || actual.clubRec === clubRec)) agregar(actual.rec, actual.name);
  if (clubRec) {
    for (const e of equipos) if (e.clubRec === clubRec) agregar(e.rec, e.name);
    for (const c of categorias) agregar(c.rec, c.nombre);
  }
  return [...opciones.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre,undefined,{numeric:true}));
}

export function resumenCalendario(partidos, hoy) {
  const validos = partidos.filter(f=>f.date && f.home && f.away && String(f.j).trim().toUpperCase() !== "PT")
    .sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
  const conResultado = f => [f.hg, f.ag].every(g=>/^\d+$/.test(String(g).trim()));
  return {
    proximo: validos.find(f=>f.date >= hoy && !conResultado(f)),
    anterior: validos.filter(f=>f.date <= hoy && conResultado(f)).at(-1),
  };
}
