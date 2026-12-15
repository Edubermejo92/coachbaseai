import { useEffect, useState } from "react";

export default function EstadisticasRffm({ equipo, jugadores, obtener, Card, C, children, tienePartidos }) {
  const [datos, guardar] = useState();
  const [liga, elegir] = useState(true);
  const [intento, repetir] = useState(0);
  useEffect(() => {
    if (!equipo) return;
    let activo = true;
    guardar(undefined);
    obtener(equipo).then(v => { if (activo) guardar(v); })
      .catch(() => { if (activo) guardar({ error:true }); });
    return () => { activo = false; };
  }, [equipo, obtener, intento]);
  if (!equipo || datos===null || (datos?.error && !tienePartidos)) return children;
  if (!datos) return <div role="status" className="lg:col-span-2 text-sm" style={{color:C.dim}}>Cargando estadísticas…</div>;
  const b=datos.balance;
  const directa=b?.fuente==="clasificacion";
  return <>
    <div className="lg:col-span-2 min-w-0">
      <div role="group" aria-label="Partidos incluidos" className="grid grid-cols-2 p-1 rounded-xl gap-1 sm:max-w-md" style={{background:C.panel2}}>
        {["Liga RFFM","Todos los partidos"].map((etiqueta,i)=>{
          const activo=liga===(i===0);
          return <button key={etiqueta} type="button" aria-pressed={activo} onClick={()=>elegir(i===0)}
            className="min-h-11 rounded-lg text-sm font-semibold px-1" style={{background:activo?C.mando:"transparent",color:activo?C.sobre:C.chalk}}>{etiqueta}</button>;
        })}
      </div>
      {!liga && <p className="text-xs mt-2" style={{color:C.dim}}>Incluye amistosos y actas de la app. Las fichas individuales usan tus registros y ajustes.</p>}
    </div>
    {!liga ? children : datos.error ? (
      <div className="lg:col-span-2 text-sm" role="status">No se pudo consultar la RFFM.{" "}
        <button className="underline min-h-11" onClick={()=>repetir(n=>n+1)}>Reintentar</button>
      </div>
    ) : <>
      <Card title="Balance de Liga · RFFM" className="lg:col-span-2">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="min-w-0"><p className="text-sm font-semibold break-words">{datos.nombre}</p>
            <p className="text-xs mt-1" style={{color:C.dim}}>{datos.titulo}{directa && " · J"+b.jornada}</p>
          </div>
          {directa && <strong className="text-lg tabular-nums">{b.posicion}.º · {b.puntos} pts</strong>}
        </div>
        {b ? <>
          <dl className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[["Jugados",b.jugados],["Ganados",b.ganados,C.green],["Empates",b.empatados],["Perdidos",b.perdidos,C.red],["A favor",b.gf],["En contra",b.gc]].map(([label,n,color])=>(
              <div key={label} className="flex flex-col-reverse rounded-lg text-center px-1 py-2" style={{background:C.panel2}}>
                <dt className="text-xs" style={{color:C.dim}}>{label}</dt>
                <dd className="font-display text-xl tabular-nums" style={{color:color||C.chalk}}>{n}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between flex-wrap gap-x-3 text-xs">
            <span style={{color:C.dim}}>{directa?"Clasificación":"Resultados del calendario"} · {new Date(b.actualizado).toLocaleString("es-ES",{dateStyle:"short",timeStyle:"short"})}</span>
            <a className="inline-flex items-center min-h-11 underline" href={b.enlace} target="_blank" rel="noopener noreferrer">Ver {directa?"clasificación":"calendario"} en la RFFM ↗</a>
          </div>
        </> : <p className="text-sm">Balance pendiente de sincronización.</p>}
      </Card>
      <GoleadoresRffm datos={datos} jugadores={jugadores} Card={Card} C={C}/>
    </>}
  </>;
}

function GoleadoresRffm({ datos, jugadores, Card, C }) {
  const tabla = datos.goleadores;
  const filas = (tabla?.jugadores || []).map(f => ({...f, jugador:jugadores.find(p=>p.rec===f.id)}));
  const total = filas.reduce((n,f)=>n+f.goles,tabla?.sinAsignar || 0);
  const pendientes = filas.filter(f=>!f.jugador).reduce((n,f)=>n+f.goles,tabla?.sinAsignar || 0);
  const fecha = tabla && new Date(tabla.actualizado);
  return (
    <Card title="Goles de Liga · RFFM" className="lg:col-span-2">
      {!tabla ? <p className="text-sm" style={{color:C.dim}}>Sin datos de goleadores disponibles para este grupo.</p> : <>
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
