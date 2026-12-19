import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {etiquetasRapidas} from "./accionesRapidas.js";
import "./accionesRapidas.css";

const normalizar = v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const nombre = p=>{
  const [nombre,apellido] = String(p.n || "").trim().split(/\s+/);
  return [p.d ? "#"+p.d : "",nombre,apellido && Array.from(apellido)[0]+"."].filter(Boolean).join(" ");
};

function PlanClub({club,consultar,tx}) {
  const [plan,setPlan] = useState("");
  useEffect(()=>{
    let activo = true;
    consultar(club).then(d=>{
      if (activo) setPlan(d || "desconocido");
    }).catch(()=>{if (activo) setPlan("desconocido");});
    return ()=>{activo=false;};
  },[club.rec]);
  return <div role="status" className="p-3 rounded-xl" style={{background:"var(--ar-suave)"}}>
    <strong>{club.name}</strong><p>{plan ? tx[plan] || tx.desconocido : "…"}</p>
  </div>;
}

export default function AccionesRapidas({acciones,lang,t,C,Icono,equipo,jugadores,clubes,consultar,ejecutar,hoy,haySesion,propuesta}) {
  const tx = etiquetasRapidas(lang);
  const panel = useRef(null);
  const [paso,cambiar] = useState("");
  const [datos,actualizar] = useState({});
  const [ocupado,esperar] = useState(false);
  const [error,fallo] = useState("");
  const [mensaje,avisar] = useState("");
  const accion = acciones.find(a=>a.id===paso);
  const baja = paso==="baja";
  const seleccion = jugadores.find(p=>p.id===datos.id && (p.rec||"")===datos.rec);
  const lista = (baja || paso==="lesion") ? jugadores.filter(p=>(baja || p.st!=="lesionado") &&
    normalizar("#"+(p.d||"")+" "+(p.n||"")).includes(normalizar(datos.filtro))).sort((a,b)=>a.d-b.d) : [];
  function ir(id="") {
    cambiar(id);
    actualizar({fecha:hoy,hora:"18:30"});
    fallo(""); avisar("");
    panel.current.scrollTop = 0;
    requestAnimationFrame(()=>panel.current?.querySelector("h2")?.focus({preventScroll:true}));
  }
  const campo = key=>({value:datos[key]||"",onChange:e=>actualizar({...datos,[key]:e.target.value})});
  const cerrar = ()=>{ if (!ocupado) panel.current?.close(); };
  async function enviar(e,opcion=accion,continuar=false) {
    e?.preventDefault();
    if (ocupado || !opcion || (opcion.id==="club" && datos.club)) return;
    if (!opcion.pro && !continuar && opcion.id==="entreno" && haySesion && !window.confirm(tx.descartar)) return;
    esperar(true); fallo("");
    try {
      const resultado = await ejecutar(opcion,baja && seleccion ? {...datos,identificacion:nombre(seleccion)} : datos,seleccion,continuar);
      if (!panel.current?.open || resultado?.cancelado) return;
      if (resultado?.cerrar) { panel.current.close(); return; }
      if (!resultado?.mensaje) { fallo(t("lz.saveFail")); return; }
      avisar(resultado.mensaje);
      actualizar({club:resultado.club});
    } catch { fallo(t("lz.saveFail")); }
    finally { esperar(false); }
  }
  const bloqueado = ocupado || (paso==="alta" && !datos.nombre?.trim()) ||
    (paso==="club" && !datos.nombre?.trim()) || ((baja || paso==="lesion") && !seleccion);
  const titulo = accion ? tx[paso] : tx.titulo;
  return createPortal(<>
    <button type="button" className="cb-rapido" aria-label={tx.titulo} title={tx.titulo} aria-haspopup="dialog"
      onClick={()=>{ir();panel.current.showModal();}}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>
    </button>
    <dialog ref={panel} className="cb-acciones" aria-labelledby="ar-titulo"
      style={{"--ar-line":C.line,"--ar-fondo":C.panel,"--ar-suave":C.panel2,"--ar-text":C.chalk,"--ar-red":C.red,"--ar-dim":C.dim}}
      onCancel={e=>{if(ocupado)e.preventDefault();}} onClose={()=>{cambiar("");actualizar({});avisar("");fallo("");}}
      onClick={e=>{if(e.target===panel.current){const r=e.target.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientY>r.bottom||e.clientX>r.right) cerrar();}}}>
      <header>
        {accion && <button type="button" disabled={ocupado} aria-label={tx.titulo} onClick={()=>ir()}>‹</button>}
        <div className="min-w-0 flex-1"><h2 id="ar-titulo" tabIndex={-1}>{titulo}</h2>
          {equipo && paso!=="club" && <small className="truncate">{equipo}</small>}</div>
        <button type="button" disabled={ocupado} onClick={cerrar} aria-label={t("p.close")}>×</button>
      </header>
      {!accion ? <div className="ar-grid">{acciones.map(a=>
        <button type="button" disabled={ocupado} key={a.id} data-accion={a.id} className={"ar-item "+(a.id==="baja"?"ar-baja":"")}
          onClick={()=>a.pro || a.id==="lista" ? enviar(null,a) : ir(a.id)}>
          <span className="ar-fila justify-between w-full" style={a.id==="baja"?{width:"auto"}:{}}>
            {a.id==="baja" ? <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/></svg> : <Icono n={a.icono} s={23}/>}
            {a.pro && <span className="ar-insignia">PRO</span>}
          </span><span>{tx[a.id]}{a.id==="club" && <small>{tx.consultar}</small>}</span>
        </button>)}</div>
      : mensaje ? <div className="space-y-3">
        <p role="status">{mensaje}</p>
        {datos.club && <PlanClub club={datos.club} consultar={consultar} tx={tx}/>}
        <button type="button" className="ar-enviar w-full" onClick={cerrar}>{t("p.close")}</button>
      </div>
      : <form onSubmit={enviar} key={paso}>
        {paso==="alta" && <>
          <label>{t("ln.staffName")}<input {...campo("nombre")} required maxLength={100} autoComplete="off"/></label>
          <label>{t("w.dorsal")}<input {...campo("dorsal")} type="number" inputMode="numeric" min="0" max="999"/></label>
        </>}
        {paso==="entreno" && <>
          {haySesion && <div><p>{tx.aviso}</p>
            <button type="button" className="underline" disabled={ocupado} onClick={()=>enviar(null,accion,true)}>{tx.continuar}</button></div>}
          <div className="grid grid-cols-2 gap-2">
            <label>{t("tr.date")}<input type="date" required {...campo("fecha")}/></label>
            <label>{t("tr.time")}<input type="time" required {...campo("hora")}/></label>
          </div>
          <label>{t("tr.objective")}<input {...campo("objetivo")}/></label>
        </>}
        {(baja || paso==="lesion") && <>
          <label>{tx.elegir}<input type="search" value={datos.filtro || ""} placeholder={tx.buscar} onChange={e=>actualizar({filtro:e.target.value})}/></label>
          <div className="ar-lista">
            {lista.map(p=><button key={p.id} type="button" disabled={ocupado} aria-pressed={seleccion===p}
              onClick={()=>actualizar({...datos,id:p.id,rec:p.rec||""})}>{nombre(p) || "—"} {seleccion===p && "✓"}</button>)}
            {!lista.length && <p>{tx.vacio}</p>}
          </div>
        </>}
        {paso==="club" && <>
          <label>{tx.consultar}<select value={datos.club?.rec || ""} onChange={e=>actualizar({club:clubes.find(c=>c.rec===e.target.value)})}>
            <option value="">{tx.club}</option>
            {clubes.map(c=><option key={c.rec} value={c.rec}>{c.name}</option>)}
          </select></label>
          {datos.club ? <PlanClub key={datos.club.rec} club={datos.club} consultar={consultar} tx={tx}/> : <>
            <label>{t("tm.namePh")}<input required maxLength={160} {...campo("nombre")}/></label>
            <label>{t("tm.comunidadPh")}<input maxLength={120} {...campo("comunidad")}/></label>
          </>}
        </>}
        {!datos.club && <button type="submit" className={"ar-enviar "+(baja?"ar-peligro":"")} disabled={bloqueado}>
          {ocupado ? t("a.sending") : paso==="entreno" ? tx.planificar : propuesta ? t("tr.sendProposal") : titulo}
          {seleccion && " · "+nombre(seleccion)}
        </button>}
      </form>}
      {error && <p role="alert" className="mt-3" style={{color:C.red}}>{error}</p>}
    </dialog>
  </>,document.body);
}
