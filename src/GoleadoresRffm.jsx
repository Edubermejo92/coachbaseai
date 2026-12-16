import { useEffect, useState } from "react";

function nombreBreve(p) {
  const [nombre, apellido] = String(p.n || "").trim().split(/\s+/);
  return apellido ? nombre+" "+apellido[0]+"." : nombre;
}

// La tabla pública de goleadores solo acredita PJ de los jugadores que aparecen
// en ella. Ni su ausencia ni sus goles indican cuánto tiempo jugaron.
export function ParticipacionInicio({equipo,obtener,jugadores,Card,C,children,recarga}) {
  const [datos, guardar] = useState();
  useEffect(()=>{
    if (!equipo) return;
    let activo = true;
    obtener(equipo).then(d=>{if (activo) guardar(d);}).catch(()=>{if (activo) guardar({error:true});});
    return ()=>{activo=false;};
  },[equipo,obtener,recarga]);
  if (!equipo || datos===null) return children;
  const tabla = datos?.goleadores;
  const filas = jugadores.filter(p=>!p.apoyo).map(p=>({p,pj:tabla?.jugadores?.find(j=>j.id===p.rec)?.pj}))
    .filter(f=>Number.isInteger(f.pj) && f.pj>=0).sort((a,b)=>a.p.d-b.p.d);
  return <Card title="Participación · Liga RFFM">
    {!datos ? <p role="status">Consultando datos…</p> : datos.error ?
      <p className="text-sm">No se pudo consultar la participación de Liga.</p> : <>
      <p className="text-sm font-semibold">Partidos jugados por los goleadores</p>
      <p className="text-xs my-2" style={{color:C.dim}}>La tabla pública solo incluye goleadores. Sin minutos individuales, no se puede comparar a toda la plantilla.</p>
      {filas.length ? <ul>{filas.map(({p,pj})=><li key={p.rec} className="flex items-center justify-between gap-2 text-sm py-1.5 border-b" style={{borderColor:C.line}}>
        <span>#{p.d} {nombreBreve(p)}</span><strong className="tabular-nums">{pj} PJ</strong>
      </li>)}</ul> : <p className="text-sm">Sin partidos individuales vinculados a la plantilla.</p>}
      {tabla?.actualizado && <p className="text-xs mt-2" style={{color:C.dim}}>Datos del {new Date(tabla.actualizado).toLocaleDateString("es-ES")}</p>}
      {tabla?.enlace && <a className="inline-flex items-center min-h-11 text-sm underline" href={tabla.enlace} target="_blank" rel="noopener noreferrer">Ver goleadores en la RFFM ↗</a>}
    </>}
  </Card>;
}

export function MinutosEquipo({datos, limite, Card, C, lang, titulo}) {
  const [nombre,origen,vacio] = ({
    es:["Minutos registrados","Actas y ajustes de CoachBase","Faltan datos para comparar a toda la plantilla."],
    en:["Recorded minutes","CoachBase match reports and adjustments","Not enough data to compare the whole squad."],
    fr:["Minutes enregistrées","Rapports et ajustements CoachBase","Données insuffisantes pour comparer tout l’effectif."],
    pt:["Minutos registados","Relatórios e ajustes CoachBase","Faltam dados para comparar todo o plantel."],
    de:["Erfasste Minuten","Spielberichte und Korrekturen in CoachBase","Zu wenige Daten für den Vergleich des gesamten Kaders."],
  })[lang] || [];
  return <Card title={datos.orden.length ? titulo : nombre}>
    <p className="text-xs mb-2" style={{color:C.dim}}>{origen} · {datos.conDatos}/{datos.total}</p>
    {!datos.orden.length && <p className="text-sm">{vacio}</p>}
    {datos.orden.slice(0,limite).map(({p,min})=><div key={p.id} className="flex justify-between gap-2 text-sm py-1.5 border-b last:border-0" style={{borderColor:C.line}}>
      <span>#{p.d} {nombreBreve(p)}</span><strong className="tabular-nums">{min} min</strong>
    </div>)}
  </Card>;
}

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
      {!liga && <p className="text-xs mt-2" style={{color:C.dim}}>Incluye Liga, amistosos y partidos registrados en CoachBase. En Liga se prioriza el marcador de la RFFM.</p>}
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
          {filas.filter(f=>f.jugador).map(({jugador:p,goles,id,pj})=>(
            <li key={id} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm" style={{background:C.panel2}}>
              <span className="tabular-nums text-xs" style={{color:C.dim}}>#{p.d}</span>
              <span className="flex-1 min-w-0 break-words">{nombreBreve(p)}</span>
              {Number.isInteger(pj) && <span className="text-xs tabular-nums">{pj} PJ</span>}
              <strong className="text-xl tabular-nums" style={{color:C.chalk}}>{goles}</strong>
            </li>
          ))}
        </ul>
        {pendientes>0 && <p className="mt-2 text-sm">Goles sin identificar en la plantilla ({pendientes})</p>}
        <p className="mt-3 text-xs" style={{color:C.dim}}>PJ indica partidos jugados por cada goleador. La RFFM no detalla los minutos en esta tabla. Los goles de Liga se muestran aparte de las actas de la app.</p>
        <div className="flex flex-wrap justify-between items-center gap-x-3 text-xs">
          <span style={{color:C.dim}}>{fecha.getTime()!==Date.parse(datos.actualizado)?"Última copia":"Actualizado"} · {fecha.toLocaleString("es-ES",{dateStyle:"short",timeStyle:"short"})}</span>
          <a className="inline-flex items-center min-h-11 underline" href={tabla.enlace} target="_blank" rel="noopener noreferrer">Ver goleadores en la RFFM ↗</a>
        </div>
      </>}
    </Card>
  );
}
