import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./panelClub.css";

const dia = new Intl.DateTimeFormat("es-ES",{weekday:"short",day:"numeric",month:"short",year:"numeric",timeZone:"Europe/Madrid"});
const fecha = f => f ? dia.format(new Date(f+"T12:00:00Z")) : "Fecha pendiente";
const minutosMadrid = new Intl.DateTimeFormat("sv-SE",{
  timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",
});
const inicio = p => p.fecha+" "+(p.hora || "23:59");
export function siguiente(partidos, ahora = new Date()) {
  const limite = minutosMadrid.format(ahora);
  return partidos?.filter(p=>!p.marcador && p.fecha && inicio(p)>=limite)
    .sort((a,b)=>inicio(a).localeCompare(inicio(b)))[0];
}

function Enlace({href,children,...props}) {
  return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children} <span aria-hidden="true">↗</span></a>;
}

function Proximo({partido:p}) {
  return <article className="pc-proximo">
    <div className="pc-etiqueta">Próximo partido {p && <> · Jornada {p.jornada} <span>{p.casa?"Casa":"Fuera"}</span></>}</div>
    {p ? <>
      <h3>{p.rival}</h3>
      <p>{fecha(p.fecha)} · {p.hora || "Hora pendiente"}</p>
      <p>{p.campo ? "Campo · "+p.campo : "Campo pendiente"}</p>
    </> : <h3>Sin próximos partidos con fecha publicada</h3>}
  </article>;
}

function Calendario({lista,proximo}) {
  const [filtro,cambiar]=useState("Todos");
  const visibles=lista.filter(p=>filtro==="Todos" || (filtro==="Con resultado" ? p.marcador : !p.marcador));
  return <>
    <div className="pc-opciones">
      <strong>{visibles.length} {visibles.length===1?"partido":"partidos"}</strong>
      <select aria-label="Filtrar partidos" value={filtro} onChange={e=>cambiar(e.target.value)}>
        {["Todos","Sin resultado","Con resultado"].map(t=><option key={t}>{t}</option>)}
      </select>
    </div>
    <p className="pc-nota">Marcador en orden local – visitante. La RFFM puede publicar el acta después del partido.</p>
    <ol className="pc-partidos">
      {visibles.map((p,i)=><li key={p.acta || i} className={p===proximo?"pc-propio":""}>
        <div className="pc-jornada">J{p.jornada}</div>
        <div className="pc-cruce">
          <div className="pc-fecha">{fecha(p.fecha)} · {p.hora || "Hora pendiente"}</div>
          <strong>{p.rival}</strong>
          <div className="pc-campo"><b>{p.casa?"Casa":"Fuera"}</b> · {p.campo || "Campo pendiente"}</div>
        </div>
        <div className="pc-resultado">
          {p.marcador && <strong aria-label={"Local "+p.marcador[0]+", visitante "+p.marcador[1]}>{p.marcador.join(" – ")}</strong>}
          {p.acta ? <Enlace href={p.acta} aria-label={"Acta de la jornada "+p.jornada+" en la RFFM"}>Acta</Enlace>
            : <span>Sin acta</span>}
        </div>
      </li>)}
    </ol>
  </>;
}

const columnas=[["pj","PJ","Jugados"],["g","G","Ganados"],["e","E","Empatados"],["p","P","Perdidos"],
  ["gf","GF","Goles a favor"],["gc","GC","Goles en contra"],["puntos","Pts","Puntos"]];
function Clasificacion({datos}) {
  const [detalle,alternar]=useState(false);
  return <>
    <div className="pc-opciones">
      <strong>Jornada {datos.jornada}</strong>
      <button className="pc-detalle" aria-pressed={detalle} onClick={()=>alternar(!detalle)}>{detalle?"Resumir":"Ver desglose"}</button>
    </div>
    <table className="pc-tabla">
      <caption className="sr-only">Clasificación de {datos.titulo}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Equipo</th>
        {columnas.map(([k,t,l])=><th key={k} className={"pc-"+k} scope="col" aria-label={l}>{t}</th>)}
      </tr></thead>
      <tbody>{datos.clasificacion.map((f,i)=><tr key={i} className={f.propio?"pc-propio":""}>
        <td>{f.posicion??"—"}</td>
        <th scope="row">{f.equipo}
          {detalle && <span className="pc-detalle">{columnas.slice(1,-1).map(([k,t])=>t+" "+(f[k]??"—")).join(" · ")}</span>}
        </th>
        {columnas.map(([k])=><td key={k} className={"pc-"+k}>{f[k]??"—"}</td>)}
      </tr>)}</tbody>
    </table>
  </>;
}

function Goleadores({lista}) {
  const [grupo,cambiar]=useState(false);
  const visibles=lista.filter(f=>grupo || f.propio);
  return <>
    <div className="pc-opciones">
      <strong>{visibles.length} {visibles.length===1?"goleador":"goleadores"}</strong>
      <select aria-label="Filtrar goleadores" value={grupo?"grupo":"equipo"} onChange={e=>cambiar(e.target.value==="grupo")}>
        <option value="equipo">Mi equipo</option><option value="grupo">Todo el grupo</option>
      </select>
    </div>
    {!visibles.length && <p>La RFFM no ha publicado goleadores para esta selección.</p>}
    <ol className="pc-goles">{visibles.map((f,i)=><li key={i} className={grupo && f.propio?"pc-propio":""}>
      <div><strong>{f.nombre}</strong>{grupo && <p>{f.equipo}</p>}</div>
      <b>{f.goles} {f.goles===1?"gol":"goles"}</b>
    </li>)}</ol>
  </>;
}

const vistas=[["partidos","Calendario","calendario"],["clasificacion","Clasificación","clasificacion"],["goleadores","Goleadores","goleadores"]];
export default function PanelClub({club,equipo,color:C,consultar,cerrar}) {
  const dialogo=useRef(null);
  const cuerpo=useRef(null);
  const consulta=useRef(consultar);
  const [vista,elegir]=useState(0);
  const [datos,guardar]=useState(null);
  const [fallo,avisar]=useState(false);
  const [intento,repetir]=useState(0);
  useEffect(()=>{
    const el=dialogo.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  useEffect(()=>{
    let activo=true;
    consulta.current().then(d=>{if(activo) guardar(d);}).catch(()=>{if(activo) avisar(true);});
    return ()=>{activo=false;};
  },[intento]);
  function reintentar() { avisar(false); guardar(null); repetir(n=>n+1); }
  const [clave,titulo,enlace]=vistas[vista];
  const proximo=siguiente(datos?.partidos);
  return createPortal(<dialog className="pc-club" ref={dialogo} aria-labelledby="pc-titulo" onCancel={cerrar}
    style={{"--pc-fondo":C.panel,"--pc-suave":C.panel2,"--pc-texto":C.chalk,"--pc-gris":C.dim,"--pc-linea":C.line,"--pc-verde":C.green}}>
    <header>
      <div>
        <p className="pc-etiqueta">Panel del club · RFFM</p>
        <h2 id="pc-titulo">{club} · {equipo}</h2>
        {datos && <p className="pc-nota">{datos.titulo}</p>}
      </div>
      <button aria-label="Cerrar panel del club" onClick={cerrar}>×</button>
    </header>
    {!datos ? <div className="pc-estado" role="status">{fallo
      ? <>No se ha podido abrir el panel. <button onClick={reintentar}>Reintentar</button></>
      : "Consultando la RFFM…"}</div> :
      <div className="pc-cuerpo" ref={cuerpo}>
        {datos.partidos && <Proximo partido={proximo}/>}
        <nav aria-label="Secciones de la competición">
          {vistas.map(([k,t],i)=><button key={k} aria-pressed={vista===i}
            onClick={()=>{elegir(i);cuerpo.current.scrollTop=0;}}>{t}</button>)}
        </nav>
        <section aria-label={titulo}>
          {!datos[clave] ? <p className="pc-estado">La RFFM no ha devuelto los datos de {titulo.toLowerCase()}. <button onClick={reintentar}>Reintentar</button></p>
            : vista===0 ? <Calendario lista={datos.partidos} proximo={proximo}/>
            : vista===1 ? <Clasificacion datos={datos}/>
            : <Goleadores lista={datos.goleadores}/>}
        </section>
        <footer>
          <Enlace href={datos.enlaces[enlace]}>{titulo} en la RFFM</Enlace>
          <Enlace href={datos.enlaces.resultados}>Resultados y jornadas</Enlace>
        </footer>
      </div>}
  </dialog>,document.body);
}
