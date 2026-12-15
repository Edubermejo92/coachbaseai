import { useEffect, useState } from "react";

export default function GoleadoresRffm({ equipo, jugadores, obtener, Card, C }) {
  const [datos, guardar] = useState(null);
  const [intento, repetir] = useState(0);
  useEffect(() => {
    let activo = true;
    obtener(equipo).then(v => { if (activo) guardar(v); })
      .catch(() => { if (activo) guardar({ error:true }); });
    return () => { activo = false; };
  }, [equipo, obtener, intento]);
  if (!datos) return null;
  const tabla = datos.goleadores;
  const filas = (tabla?.jugadores || []).map(f => ({...f, jugador:jugadores.find(p=>p.rec===f.id)}));
  const total = filas.reduce((n,f)=>n+f.goles,tabla?.sinAsignar || 0);
  const pendientes = filas.filter(f=>!f.jugador).reduce((n,f)=>n+f.goles,tabla?.sinAsignar || 0);
  const fecha = tabla && new Date(tabla.actualizado);
  return (
    <Card title="Goles de Liga · RFFM" className="lg:col-span-2">
      {datos.error ? <div role="status" className="text-sm">
        No se han podido consultar los goles.{" "}
        <button className="underline min-h-11" onClick={()=>repetir(n=>n+1)}>Reintentar</button>
      </div> : !tabla ? <p className="text-sm" style={{color:C.dim}}>Sin datos de goleadores disponibles para este grupo.</p> : <>
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="text-sm font-semibold break-words min-w-0">{datos.titulo}</div>
          <strong className="shrink-0 tabular-nums text-lg">{total} {total===1?"gol":"goles"}</strong>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {filas.filter(f=>f.jugador).map(({jugador:p,goles,id})=>(
            <li key={id} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm" style={{background:C.panel2}}>
              <span className="tabular-nums text-xs" style={{color:C.dim}}>#{p.d}</span>
              <span className="flex-1 min-w-0 break-words">{p.n}</span>
              <strong className="text-xl tabular-nums" style={{color:C.chalk}}>{goles}</strong>
            </li>
          ))}
        </ul>
        {pendientes>0 && <p className="mt-2 text-sm">Goles sin identificar en la plantilla ({pendientes})</p>}
        <p className="mt-3 text-xs" style={{color:C.dim}}>Solo goles atribuidos por la RFFM. No se suman a las actas de la app.</p>
        <div className="flex flex-wrap justify-between items-center gap-x-3 text-xs">
          <span style={{color:C.dim}}>{fecha.getTime()!==Date.parse(datos.actualizado)?"Última copia":"Actualizado"} · {fecha.toLocaleString("es-ES",{dateStyle:"short",timeStyle:"short"})}</span>
          <a className="inline-flex items-center min-h-11 underline" href={tabla.enlace} target="_blank" rel="noopener noreferrer">Ver goleadores en la RFFM ↗</a>
        </div>
      </>}
    </Card>
  );
}
