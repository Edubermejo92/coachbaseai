import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./controlesPizarra.css";

const textos = {
  es: ["Herramientas","Eliminar","Toca la ficha o el trazo que quieras eliminar.","Arrastra una ficha para moverla.","Arrastra sobre el campo para dibujar.","Toca el campo para colocar el elemento.","Toca una ficha para cambiar su dorsal.","Toca una portería, escalera o valla para girarla.","Fichas y material","Dibujar","Color y grosor","Borrar todo","¿Borrar todas las fichas, dibujos y pasos de esta pizarra? Las jugadas guardadas se conservan. Puedes deshacerlo.","Añade o centra el balón","Balón parado"],
  en: ["Tools","Delete","Tap a token or drawing to delete it.","Drag a token to move it.","Drag on the pitch to draw.","Tap the pitch to place an item.","Tap a player to change their number.","Tap a goal, ladder or hurdle to rotate it.","Players and equipment","Draw","Colour and width","Clear all","Clear all tokens, drawings and steps on this board? Saved plays are kept. You can undo this.","Add or centre the ball","Set pieces"],
  fr: ["Outils","Supprimer","Touchez un pion ou un tracé à supprimer.","Faites glisser un pion pour le déplacer.","Faites glisser pour dessiner.","Touchez le terrain pour placer un élément.","Touchez un joueur pour changer son numéro.","Touchez un but, une échelle ou une haie pour pivoter.","Joueurs et matériel","Dessiner","Couleur et épaisseur","Tout effacer","Effacer tous les pions, dessins et étapes du tableau ? Les séquences enregistrées sont conservées. Vous pourrez annuler.","Ajouter ou centrer le ballon","Coups de pied arrêtés"],
  pt: ["Ferramentas","Eliminar","Toque na peça ou no traço a eliminar.","Arraste uma peça para a mover.","Arraste para desenhar no campo.","Toque no campo para colocar um elemento.","Toque num jogador para alterar o número.","Toque na baliza, escada ou barreira para rodar.","Jogadores e material","Desenhar","Cor e espessura","Apagar tudo","Apagar todas as peças, desenhos e passos do quadro? As jogadas guardadas são mantidas. Pode desfazer.","Adicionar ou centrar a bola","Bola parada"],
  de: ["Werkzeuge","Löschen","Figur oder Linie zum Löschen antippen.","Figur zum Verschieben ziehen.","Zum Zeichnen über das Feld ziehen.","Zum Platzieren aufs Feld tippen.","Spieler zum Ändern der Nummer antippen.","Tor, Leiter oder Hürde zum Drehen antippen.","Spieler und Material","Zeichnen","Farbe und Stärke","Alles löschen","Alle Figuren, Zeichnungen und Schritte auf der Tafel löschen? Gespeicherte Spielzüge bleiben erhalten. Dies lässt sich rückgängig machen.","Ball hinzufügen oder zentrieren","Standards"],
};
export const balonParado = lang => (textos[lang] || textos.es)[14];

function Icono({accion}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {accion==="erase" ? <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/> :
      <path transform={accion==="redo"?"translate(24 0) scale(-1 1)":undefined} d="M9 4 3 10l6 6M4 10h10a7 7 0 0 1 7 7v2"/>}
  </svg>;
}

export default function ControlesPizarra({ C, t, lang, tools, tool, setTool, undo, redo, canUndo, canRedo,
  addBall, clear, empty, snapGrid, setSnapGrid, palette, color, setColor, width, setWidth, full, bloqueada }) {
  const dialogo=useRef(null);
  const [titulo,eliminar,borrar,mover,dibujar,colocar,dorsal,girar,material,dibujo,trazo,vaciar,confirmar,balon]=textos[lang] || textos.es;
  const dibujos=["arrow","pass","dribble","free","zone","circle","text"];
  const desplazar = {
    es:"Desliza en el césped o arrastra una ficha.",
    en:"Swipe the pitch to scroll or drag a player.",
    fr:"Balayez le terrain ou déplacez un pion.",
    de:"Zum Scrollen über den Rasen wischen oder eine Figur ziehen.",
    pt:"Deslize no campo ou arraste uma peça.",
  }[lang];
  const indicacion={erase:borrar,move:full ? mover : desplazar || mover,dorsal,girar,text:colocar}[tool] || (dibujos.includes(tool)?dibujar:colocar);
  const actual=tool==="erase"?eliminar:tools.find(([id])=>id===tool)?.[1];
  const vars={"--wb-bg":C.panel,"--wb-soft":C.panel2,"--wb-fg":C.chalk,"--wb-dim":C.dim,"--wb-line":C.line,
    "--wb-danger":C.red,"--wb-active":C.mando,"--wb-on":C.sobre};
  const cerrar=()=>dialogo.current.close();
  const elegir=id=>{setTool(id); cerrar();};
  const botonVaciar = <button type="button" className="wb-borrar wb-vaciar" disabled={empty || bloqueada}
    onClick={()=>{
      if (!window.confirm(confirmar)) return;
      clear();
      elegir("move");
    }}><Icono accion="erase"/>{vaciar}</button>;
  const retroceder=()=>{
    if(tool==="erase") setTool("move");
    undo();
  };
  useEffect(()=>{
    if (bloqueada) return;
    function atajo(e) {
      if (e.defaultPrevented || e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey)) return;
      if (e.target.closest?.('input,textarea,select,[contenteditable],[role="textbox"]') ||
          document.querySelector('dialog[open],[role="dialog"][aria-modal="true"]')) return;
      const key=e.key.toLowerCase();
      if (key!=="z" && key!=="y") return;
      e.preventDefault();
      if (key==="y" || e.shiftKey) { if (canRedo) redo(); }
      else if (canUndo) retroceder();
    }
    window.addEventListener("keydown",atajo);
    return ()=>window.removeEventListener("keydown",atajo);
  },[bloqueada,canUndo,canRedo,undo,redo,tool]);
  const herramienta=([id,label,icon])=><button type="button" key={id} aria-pressed={tool===id} onClick={()=>elegir(id)}>
    <span aria-hidden="true">{icon}</span>{label}
  </button>;
  const pelota=<button type="button" title={balon} onClick={()=>{addBall();elegir("move");}}>
    <span aria-hidden="true">⚽</span>{t("w.ball")}</button>;
  return <>
    <div className={"wb-editar"+(full?" wb-completa":"")} style={vars}>
      <div className="wb-cambios" lang={lang}>
        <button type="button" className="wb-deshacer" onClick={retroceder} disabled={!canUndo}
          aria-keyshortcuts="Control+z Meta+z" title={t("w.undo")+" (Ctrl+Z / ⌘Z)"}><Icono accion="undo"/>{t("w.undo")}</button>
        <button type="button" onClick={redo} disabled={!canRedo} aria-keyshortcuts="Control+y Control+Shift+z Meta+Shift+z"
          title={t("w.redo")+" (Ctrl+Y / ⇧⌘Z)"}><Icono accion="redo"/>{t("w.redo")}</button>
        <button type="button" className="wb-borrar" aria-pressed={tool==="erase"}
          title={borrar} onClick={()=>setTool(tool==="erase"?"move":"erase")}><Icono accion="erase"/>{eliminar}</button>
      </div>
      <div className="wb-rapidas" lang={lang}>
        {tools.filter(([id])=>id==="move").map(herramienta)}
        {tool==="erase" ? botonVaciar : <>
          {tools.filter(([id])=>["arrow","pass"].includes(id)).map(herramienta)}
          {pelota}
          <button type="button" className="wb-abrir" aria-haspopup="dialog"
            onClick={()=>{dialogo.current.showModal();dialogo.current.scrollTop=0;}}>{titulo}<span aria-hidden="true">▾</span></button>
        </>}
      </div>
      <p className={full && ["move","arrow","erase"].includes(tool) ? "sr-only" : "wb-ayuda"} role="status" style={{color:tool==="erase"?C.red:C.dim}}>
        <strong>{actual}</strong> · {indicacion}
      </p>
    </div>
    {createPortal(<dialog className="wb-caja" aria-labelledby="wb-tools-title" ref={dialogo} style={vars}
      onKeyDown={e=>{if(e.key==="Escape")e.stopPropagation();}}>
      <header><h2 id="wb-tools-title">{titulo}</h2><button type="button" onClick={cerrar}>{t("p.close")}</button></header>
      {full && <p className="wb-ayuda" style={{color:C.dim}}><strong>{actual}</strong> · {indicacion}</p>}
      <h3>{dibujo}</h3>
      <div className="wb-bandeja">{tools.filter(([id])=>dibujos.includes(id)).map(herramienta)}
        <button type="button" aria-pressed={snapGrid} onClick={()=>setSnapGrid(v=>!v)}><span aria-hidden="true">▦</span>{t("w.grid")}</button>
      </div>
      <h3>{material}</h3>
      <div className="wb-bandeja">{pelota}{tools.filter(([id])=>!dibujos.includes(id)).map(herramienta)}</div>
      <h3>{trazo}</h3>
      <div className="wb-bandeja">
        {palette.map(([c,n])=><button type="button" key={c} onClick={()=>setColor(c)} aria-pressed={color===c}>
          <span className="wb-muestra" style={{background:c}}/>{n}</button>)}
      </div>
      <div className="wb-grosor">
        {[3,5,8].map(w=><button type="button" key={w} aria-pressed={width===w} onClick={()=>setWidth(w)}>
          <span style={{height:w}}/>{t("w.width")} {w}</button>)}
      </div>
      {botonVaciar}
    </dialog>,document.body)}
  </>;
}
