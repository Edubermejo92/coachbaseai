import {useState} from "react";
import {textosFavoritos} from "./favoritosEntreno.js";

export function Estrella({llena}) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill={llena ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    <path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7L12 18l-6.2 3.4 1.2-7-5.1-5 7-1Z"/>
  </svg>;
}

export function MarcarEntreno({p,favoritos,lang,C,etiqueta=false,inicio=false}) {
  if (!p?.rec) return null;
  const tx = textosFavoritos(lang);
  const marcado = favoritos.tiene(p.rec);
  const texto = marcado ? tx.quitar : tx.poner;
  return <button type="button" className="cb-favorito inline-flex items-center justify-center gap-2 min-w-11 min-h-11 shrink-0 rounded-xl border text-sm font-semibold active:scale-95"
    style={{color:marcado ? "#704800" : inicio ? "white" : C.chalk, background:marcado ? "#ffde77" : inicio ? "#143e36" : C.panel2,
      borderColor:marcado ? "#e1b54f" : inicio ? "#ffffff40" : C.line,padding:etiqueta ? "6px 12px" : 0}}
    title={texto} aria-label={texto+" · "+(p.objetivo || p.nombre || p.fecha || "")}
    aria-pressed={marcado} onClick={()=>favoritos.marcar(p.rec,!marcado)}>
    <Estrella llena={marcado}/>{etiqueta && texto}
  </button>;
}

function VistaPrevia({p,t,C,partes,abrir,tablero}) {
  let bloques;
  try { bloques = JSON.parse(p.bloques); } catch { bloques = []; }
  if (!Array.isArray(bloques) || !bloques.length) return <p className="p-3 text-sm">{t("tr.emptyTemplate")}</p>;
  return <div className="px-3 pb-3 text-sm" style={{overflowWrap:"anywhere"}}>
    {p.plantilla && p.objetivo && p.objetivo !== p.nombre && <p className="py-2">{p.objetivo}</p>}
    {partes.map(fase=>{
      const grupo = bloques.filter(b=>b && (partes.includes(b.fase) ? b.fase : "principal") === fase);
      return grupo.length > 0 && <div key={fase}>
        <h4 className="mt-3 mb-1 text-xs font-semibold uppercase tracking-wide" style={{color:C.dim}}>{t("tr.part."+fase)}</h4>
        {grupo.map((b,i)=><div key={i} className="flex items-center gap-3 border-t py-2" style={{borderColor:C.line}}>
          {tablero(b)}
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{b.name}</div>
            {Array.isArray(b.materials) && b.materials.length > 0 && <div className="mt-1 text-xs" style={{color:C.dim}}>{b.materials.join(" · ")}</div>}
          </div>
          {b.dur > 0 && <span className="text-xs tabular-nums">{b.dur} min</span>}
        </div>)}
      </div>;
    })}
    <button type="button" onClick={()=>abrir(p)} className="mt-2 w-full min-h-11 rounded-lg border text-sm font-bold active:scale-[.98]"
      style={{borderColor:C.line,background:C.panel}}>{t(p.plantilla ? "pl.use" : "tr.load")}</button>
  </div>;
}

export default function FavoritosEntreno({sesiones,favoritos,lang,t,C,fecha,partes,abrir,tablero}) {
  const tx = textosFavoritos(lang);
  const [abierto,setAbierto] = useState(false);
  const [vista,setVista] = useState(null);
  const lista = favoritos.lista(sesiones);
  return <section className="cb-favoritos lg:col-span-2 min-w-0 rounded-xl border" data-sec={tx.titulo}
    style={{color:C.chalk,background:C.panel,borderColor:C.line,scrollMarginTop:"calc(var(--cb-header, 57px) + 3.5rem)"}}>
    <button type="button" aria-expanded={abierto} onClick={()=>setAbierto(!abierto)}
      className="w-full flex items-center gap-3 px-4 py-3 text-left font-semibold active:scale-[.99]">
      <span className="rounded-lg p-1.5" style={{background:"#ffde77",color:"#704800"}}><Estrella llena/></span>
      <span className="flex-1">{tx.titulo}</span>
      <span className="rounded-full px-2.5 py-1 text-xs" style={{background:C.panel2}}>{lista.length}</span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" style={{transform:abierto?"rotate(180deg)":""}}><path d="m4 7 6 6 6-6"/></svg>
    </button>
    {abierto && <div className="px-3 pb-3 space-y-2">
      {favoritos.pendiente() && <p role="status" className="text-xs" style={{color:C.dim}}>{tx.pendiente}</p>}
      {!lista.length && <p className="px-1 text-sm" style={{color:C.dim}}>{tx.vacio}</p>}
      {lista.map(p=><article key={p.rec} className="rounded-lg border" style={{borderColor:C.line,background:C.panel2}}>
        <div className="flex items-center gap-2 pr-2">
          <button type="button" aria-expanded={vista===p.rec} onClick={()=>setVista(vista===p.rec ? null : p.rec)}
            className="flex items-center gap-2 flex-1 min-w-0 text-left p-3">
            <span className="flex-1 min-w-0">
              <span className={vista===p.rec ? "block font-semibold text-sm" : "font-semibold text-sm line-clamp-2"} style={{overflowWrap:"anywhere"}}>{p.plantilla ? p.nombre : p.objetivo || p.nombre}</span>
              <span className="block mt-1 text-xs" style={{color:C.dim}}>{[p.plantilla ? t("pl.title") : fecha(p.fecha,lang),p.hora,p.duracion > 0 && p.duracion+"\u00a0min"].filter(Boolean).join(" · ")}</span>
            </span>
            <span aria-hidden="true" className="text-xl">{vista===p.rec ? "−" : "+"}</span>
          </button>
          <MarcarEntreno {...{p,favoritos,lang,C}}/>
        </div>
        {vista===p.rec && <VistaPrevia {...{p,t,C,partes,abrir,tablero}}/>}
      </article>)}
    </div>}
  </section>;
}
