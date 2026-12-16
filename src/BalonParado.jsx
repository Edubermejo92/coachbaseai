import { useId, useRef, useState } from "react";
import "./balonParado.css";

const textos = {
  es: ["Situación", "Elige una jugada para colocarla en la pizarra", "Guardar dibujo actual como"],
  en: ["Set piece", "Choose a play to put on the board", "Save current drawing as"],
  fr: ["Situation", "Choisissez une combinaison à placer sur le tableau", "Enregistrer le schéma actuel comme"],
  de: ["Situation", "Wähle einen Spielzug für die Taktiktafel", "Aktuelle Zeichnung speichern als"],
  pt: ["Situação", "Escolha uma jogada para colocar no quadro", "Guardar o desenho atual como"],
};

function Miniatura({ jugada, Marcas }) {
  const { tb, tokens, shapes, lado } = jugada;
  const id = useId();
  // En banda y puerta se muestra la mitad del campo que abrirá el editor.
  const izq = lado === "izq";
  return (
    <svg aria-hidden="true" viewBox={tb ? "0 0 1000 640" : izq ? "-18 -18 880 676" : "138 -18 880 676"}>
      <defs>
        <marker id={id} markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto">
          <path d="M0 0L4 2L0 4Z" fill="#ffdf72"/>
        </marker>
      </defs>
      {tb ? <Marcas tb={tb} grosor={6}/> : (
        <g fill="none" stroke="#fff9" strokeWidth="5" transform={izq ? undefined : "translate(1000 0) scale(-1 1)"}>
          <rect width="1000" height="640"/><path d="M500 0V640 M0 130H157V510H0 M0 234H52V406H0"/>
          <circle cx="500" cy="320" r="87"/><circle cx="105" cy="320" r="5"/>
        </g>
      )}
      {shapes.map((s,i) => <polyline key={i} points={s.pts.map(p=>p.x+","+p.y).join(" ")}
        stroke="#ffdf72" strokeWidth="11" strokeDasharray={s.tool==="pass" ? "23 14" : undefined}
        markerEnd={"url(#"+id+")"} fill="none"/>)}
      {tokens.map(({x,y,type},i) => <circle key={i} cx={x} cy={y} r={type==="ball" ? 16 : 20}
        fill={{home:"#fff",away:"#192c44",ball:"#ffdf72"}[type]} stroke={type==="away" ? "#8bcbff" : "#14352f"} strokeWidth="5"/>)}
    </svg>
  );
}

export default function BalonParado({ titulo, lang, t, C, tipos, actual, preparar, Marcas, cargar, guardar, disabled }) {
  const ref = useRef(null);
  const [abierto, abrir] = useState(false);
  const [seleccion, seleccionar] = useState(actual);
  const { tipo, fase, lado } = seleccion;
  const [situacion, indicacion, guardarComo] = textos[lang] || textos.es;
  const nombre = a => a.name[lang] || a.name.es;
  const nombreTipo = nombre(tipos.find(a=>a.k===tipo));
  const opciones = abierto ? preparar(seleccion) : [];
  const grupo = (clave, etiqueta, opciones) => (
    <div role="group" aria-label={etiqueta} className="bp-grupo">
      {opciones.map(([valor, texto]) => (
        <button key={valor} type="button" aria-pressed={seleccion[clave]===valor}
          onClick={()=>seleccionar({...seleccion, [clave]:valor})}>{texto}</button>
      ))}
    </div>
  );
  return (
    <>
      <button type="button" className="bp-abrir" aria-haspopup="dialog" disabled={disabled}
        style={{background:C.mando, color:C.sobre}}
        onClick={()=>{ seleccionar(actual); abrir(true); ref.current.showModal(); ref.current.scrollTop=0; }}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
          <path d="M6 19V3l13 4-13 4M2 21l4-2 16 2M11 20a5 5 0 0 1-3 2"/>
        </svg>
        {titulo}
      </button>
      <dialog ref={ref} className="bp-panel" aria-label={titulo} onClose={()=>abrir(false)}
        onClick={e=>{ if(e.target===ref.current) ref.current.close(); }}
        style={{"--bp-bg":C.panel,"--bp-soft":C.panel2,"--bp-fg":C.chalk,"--bp-line":C.line,"--bp-dim":C.dim}}>
        <div>
          <header><h2>{titulo}</h2><button type="button" onClick={()=>ref.current.close()}>{t("p.close")}</button></header>
          <div className="bp-cuerpo">
            <select aria-label={situacion} value={tipo} onChange={e=>seleccionar({...seleccion,tipo:e.target.value})}>
              {tipos.map(a=><option key={a.k} value={a.k}>{nombre(a)}</option>)}
            </select>
            <div className="bp-filtros">
              {grupo("fase",t("w.abpForAgainst"),[["ata",t("w.abpAttack")],["def",t("w.abpDefense")]])}
              {tipo!=="penalti" && grupo("lado",t("w.abpSide"),[["izq",t("w.abpLeft")],["der",t("w.abpRight")]])}
            </div>
            <p>{indicacion}</p>
            <div className="bp-variantes">
              {opciones.map((op,i)=>(
                <button key={i} type="button" className="bp-jugada" onClick={()=>{ cargar(op,seleccion); ref.current.close(); }}>
                  <Miniatura jugada={op} Marcas={Marcas}/>
                  <span>{op.nombre?.[lang] || op.nombre?.es || nombreTipo}</span>
                </button>
              ))}
            </div>
            <button type="button" className="bp-guardar" onClick={()=>{ ref.current.close(); guardar(tipo,fase,lado); }}>
              {guardarComo} <strong>{nombreTipo} · {fase==="ata" ? t("w.abpAttack") : t("w.abpDefense")}</strong>
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
