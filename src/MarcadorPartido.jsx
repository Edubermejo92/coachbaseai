import { useEffect, useRef, useState } from "react";
import "./marcadorPartido.css";

const etiquetas = {
  es: ["Marcador", "Iniciar", "Pausar", "Seguir", "Ajustar", "Parte", "Sin goleador asignado", "Elige la alineación para hacer cambios.", "¿Cambiar de parte? El reloj del nuevo periodo empezará a cero.", "Los ajustes del marcador no añaden goles al acta."],
  en: ["Scoreboard", "Start", "Pause", "Resume", "Adjust", "Period", "No scorer assigned", "Set a lineup to make substitutions.", "Switch periods? The new period starts at zero.", "Score corrections do not add goals to the match report."],
  fr: ["Score", "Démarrer", "Pause", "Reprendre", "Ajuster", "Période", "Sans buteur", "Choisissez une composition pour effectuer un changement.", "Changer de période ? Le chrono repartira de zéro.", "Corriger le score n’ajoute pas de but à la feuille de match."],
  de: ["Spielstand", "Start", "Pause", "Weiter", "Anpassen", "Spielabschnitt", "Ohne Torschützen", "Wähle die Aufstellung, um zu wechseln.", "Spielabschnitt wechseln? Die Uhr beginnt wieder bei null.", "Korrekturen am Spielstand fügen dem Spielbericht keine Tore hinzu."],
  pt: ["Resultado", "Iniciar", "Pausa", "Retomar", "Ajustar", "Período", "Sem marcador atribuído", "Escolhe o onze para fazer substituições.", "Mudar de período? O relógio recomeçará do zero.", "Corrigir o resultado não adiciona golos à ficha de jogo."],
};

const cierre = {
  es: ["Finalizar partido", "¿Finalizar el partido y guardar el acta? Se detendrá el reloj.", "También se cerrará la retransmisión para las familias.", "No se pudo guardar el acta. Comprueba el espacio disponible y vuelve a intentarlo."],
  en: ["End match", "End the match and save the report? The clock will stop.", "The broadcast for families will also end.", "Could not save the report. Check your storage and try again."],
  fr: ["Terminer le match", "Terminer le match et enregistrer la feuille de match ? Le chrono s’arrêtera.", "Le direct pour les familles se terminera également.", "Enregistrement impossible. Vérifiez l’espace disponible et réessayez."],
  de: ["Spiel beenden", "Spiel beenden und Spielbericht speichern? Die Uhr stoppt.", "Die Übertragung für die Familien endet ebenfalls.", "Der Spielbericht konnte nicht gespeichert werden. Prüfe den Speicherplatz und versuche es erneut."],
  pt: ["Terminar jogo", "Terminar o jogo e guardar a ficha? O relógio vai parar.", "A transmissão para as famílias também terminará.", "Não foi possível guardar a ficha. Verifica o espaço disponível e tenta novamente."],
};

export function textosPartido(lang) {
  const [finalizar, confirmarFin, finDirecto, errorGuardar] = cierre[lang] || cierre.es;
  const [titulo, iniciar, pausar, seguir, ajustar, parte, sinAutor, faltaOnce, confirmar, aviso] = etiquetas[lang] || etiquetas.es;
  return { finalizar, confirmarFin, finDirecto, errorGuardar, titulo, iniciar, pausar, seguir, ajustar, parte, sinAutor, faltaOnce, confirmar, aviso };
}

function IconoAccion({ tipo }) {
  const balon = <><circle cx="12" cy="12" r="10"/><path d="m12 7 5 4-2 5H9l-2-5z" fill="currentColor"/><path d="M12 7V2m5 9 4.5-2M15 16l3 4m-9-4-3 4m1-9L2.5 9"/></>;
  const iconos = {
    gol: balon, golRival: balon,
    cambio: <path d="M3 7h17l-5-5m6 15H4l5 5"/>,
    tarjeta: <><rect x="4" y="6" width="11" height="15" rx="2" fill="#ffce55" stroke="#a87500"/><rect x="11" y="2" width="10" height="15" rx="2" fill="#ff7476" stroke="#9b3338" transform="rotate(10 16 10)"/></>,
    ajustar: <path d="M3 7h4m5 0h9M3 17h9m5 0h4M8 4v6m8 4v6"/>,
    nota: <path d="M12 4H4v16h16v-8M10 14l1-4 8-8 3 3-8 8z"/>,
    radio: <><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4m8.4-8.4a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/></>,
    volver: <path d="M9 4 3 10l6 6M4 10h10q7 0 7 9"/>,
  };
  return <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{iconos[tipo]}</svg>;
}

// El selector se abre sobre el marcador sin cambiar la posición de la página.
export function PanelJugada({ titulo, cerrar, C, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return <dialog ref={ref} className="cb-jugada" aria-label={titulo}
    style={{background:C.panel, color:C.chalk, borderColor:C.line}}
    onCancel={e=>{ e.preventDefault(); cerrar(); }}
    onClick={e=>{ if (e.target === e.currentTarget) cerrar(); }}>
    <div className="p-3 sm:p-4">
      <h2 className="font-bold text-base">{titulo}</h2>
      {children}
    </div>
  </dialog>;
}

export default function MarcadorPartido({ t, tx, lang, C, equipos, lados, nombre, score, ajustarMarcador, penaltis,
  reloj, periodos, cambiarPeriodo, directo, acciones, nota, elegir, ultimo, deshacer, pizarra, finales, editable, cerrado, nuevo }) {
  const [ajustando, setAjustando] = useState(false);
  const { periodo, secs, running, descanso, tiempo, restante, minuto, duracion, fin, iniciar, corregir, ajustar } = reloj;
  const tanda = periodo === "pen";
  const progreso = Math.min(100, 100 * secs / Math.max(1,fin));
  const largo = lados.some(l => nombre(l).length > 18 || score[l] >= 10);
  return <section lang={lang} className="cb-partido" data-sec={tx.titulo} aria-label={tx.titulo}
    style={{"--mp-linea":C.line,"--mp-panel":C.panel,"--mp-tinta":C.chalk,"--mp-sec":C.panel2,"--mp-dim":C.dim}}>
    <div className="mp-marcador">
      {directo && <button className="mp-directo" onClick={directo.abrir} title={directo.ayuda}>
        <IconoAccion tipo="radio"/><span>{directo.texto}</span><span aria-hidden="true">›</span>
      </button>}
      <div className={'mp-equipos'+(largo ? ' mp-largo' : '')}>
        {equipos[0]}
        <div className="mp-score" aria-live="polite" aria-atomic="true">
          {score[lados[0]]}<span>–</span>{score[lados[1]]}
        </div>
        {equipos[1]}
      </div>
      {penaltis && <div className="mp-pen">{penaltis}</div>}
      {cerrado ? (
        <div className="mp-cerrado" role="status">
          <strong>{t("vf.final")}</strong><span>{t("mt.closeActaSaved")}</span>
        </div>
      ) : <>
      <div className="mp-crono">
        <label className="mp-parte">
          <span>{periodos.find(p=>p.k===periodo)?.name[lang]} ▾</span>
          <select aria-label={tx.parte} value={periodo} onChange={e=>{
            const k = e.target.value;
            if (k === periodo) return;
            if (k === "pen" || descanso || (!running && !secs) || window.confirm(tx.confirmar)) cambiarPeriodo(k);
          }}>
            {periodos.map(p=><option key={p.k} value={p.k}>{p.name[lang]}</option>)}
          </select>
        </label>
        {!tanda && <>
          {editable ? <button className="mp-tiempo" aria-label={t("mt.clockSet")} onClick={corregir}>{tiempo}</button>
            : <span className="mp-tiempo">{tiempo}</span>}
          <button className="mp-play" data-running={running} onClick={iniciar}>
            <span aria-hidden="true">{descanso ? "✕" : running ? "Ⅱ" : "▶"}</span>
            {descanso ? t("vf.half") : running ? tx.pausar : secs ? tx.seguir : tx.iniciar}
          </button>
        </>}
      </div>
      {!tanda && <>
        <div className="mp-barra" aria-hidden="true"><div style={{width:progreso+"%",background:secs>=fin ? "#ffc168" : "#c2f78b"}}/></div>
        <div className="mp-restante"><span>Min {minuto}′ · {duracion}</span><span>{restante}</span></div>
      </>}
      </>}
    </div>
    {cerrado ? (editable && <button className="mp-nuevo" onClick={nuevo}>↺ {t("mt.newMatch")}</button>) :
    <div className="mp-controles">
      <div className="mp-acciones">
        {acciones.map(({tipo,label})=><button key={tipo} data-jugada={tipo} onClick={()=>elegir(tipo)}>
          <IconoAccion tipo={tipo.startsWith("pen") ? "gol" : tipo}/><span>{label}</span>
        </button>)}
      </div>
      {ultimo && <div role="status" className="mp-ultimo">
        <strong>{ultimo.min}′</strong><span>{ultimo.texto}</span>
        {deshacer && <button onClick={deshacer}><IconoAccion tipo="volver"/>{t("w.undo")}</button>}
      </div>}
      <div className="mp-utiles">
        {pizarra}
        {editable && <button onClick={()=>setAjustando(!ajustando)} aria-expanded={ajustando}><IconoAccion tipo="ajustar"/>{tx.ajustar}</button>}
        {editable && !tanda && <button onClick={()=>elegir("nota")}><IconoAccion tipo="nota"/>{nota}</button>}
      </div>
      {editable && ajustando && <div className="mp-ajustes">
        {lados.map(l=><div key={l}><span>{nombre(l)}</span>
          <button disabled={!score[l]} aria-label={"-1 "+nombre(l)} onClick={()=>ajustarMarcador(l,-1)}>−</button>
          <strong>{score[l]}</strong>
          <button aria-label={"+1 "+nombre(l)} onClick={()=>ajustarMarcador(l,1)}>+</button>
        </div>)}
        <p>{tx.aviso}</p>
        {!tanda && <div><button onClick={corregir}>{t("mt.clockSet")}</button>
          <button aria-label="-1 min" onClick={()=>ajustar(-1)}>−1′</button>
          <button aria-label="+1 min" onClick={()=>ajustar(1)}>+1′</button>
        </div>}
        <p>{t("mt.sideHint")}</p><p>{t("mt.bgHint")}</p>
      </div>}
      {finales}
    </div>}
  </section>;
}
