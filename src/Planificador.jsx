import React, {useState} from "react";
import {crearPlan,periodosPlan} from "./objetivos.js";
import "./planificador.css";

const textos = {
  es:["Plan por objetivos","Inicio","Semanas","Minutos","Días de entrenamiento","Prioridades","Objetivo del equipo (opcional)","Crear propuesta","Crear con IA","1 consulta","Vista previa","Ajustar","Guardar plan","¿Sustituir el plan actual de este equipo?","Indicador","La IA no está disponible. Puedes crear una propuesta sin IA.","La IA requiere PRO.","Ya has usado las consultas del mes.","Se omiten los días de partido. Revisa las cargas previstas según la edad y la recuperación.","Sin sesiones. Revisa los días elegidos y el calendario.","Elige al menos una prioridad.","Tarea","Crear otro plan","Planificación manual"],
  en:["Goal-based plan","Start","Weeks","Minutes","Training days","Priorities","Team goal (optional)","Build draft","Create with AI","1 query","Preview","Adjust","Save plan","Replace this team's current plan?","Indicator","AI is unavailable. You can build a draft without AI.","AI requires PRO.","Monthly query limit reached.","Match days are skipped. Review target loads for age and recovery.","No sessions. Check the days and calendar.","Choose at least one priority.","Drill","Create another plan","Manual planning"],
  fr:["Plan par objectifs","Début","Semaines","Minutes","Jours d’entraînement","Priorités","Objectif de l’équipe (facultatif)","Créer une proposition","Créer avec l’IA","1 requête","Aperçu","Ajuster","Enregistrer le plan","Remplacer le plan actuel de cette équipe ?","Indicateur","IA indisponible. Créez une proposition sans IA.","L’IA nécessite PRO.","Limite mensuelle atteinte.","Les jours de match sont exclus. Adaptez les charges à l’âge et à la récupération.","Aucune séance. Vérifiez les jours et le calendrier.","Choisissez au moins une priorité.","Exercice","Créer un autre plan","Planification manuelle"],
  de:["Zielorientierter Plan","Start","Wochen","Minuten","Trainingstage","Schwerpunkte","Teamziel (optional)","Entwurf erstellen","Mit KI erstellen","1 Anfrage","Vorschau","Anpassen","Plan speichern","Aktuellen Plan dieses Teams ersetzen?","Indikator","KI nicht verfügbar. Erstelle einen Entwurf ohne KI.","KI erfordert PRO.","Monatslimit erreicht.","Spieltage sind ausgenommen. Belastung an Alter und Erholung anpassen.","Keine Einheiten. Tage und Kalender prüfen.","Mindestens einen Schwerpunkt wählen.","Übung","Weiteren Plan erstellen","Manuell planen"],
  pt:["Plano por objetivos","Início","Semanas","Minutos","Dias de treino","Prioridades","Objetivo da equipa (opcional)","Criar proposta","Criar com IA","1 consulta","Pré-visualização","Ajustar","Guardar plano","Substituir o plano atual desta equipa?","Indicador","IA indisponível. Podes criar uma proposta sem IA.","A IA requer PRO.","Limite mensal atingido.","Excluem-se dias de jogo. Ajusta as cargas à idade e à recuperação.","Sem sessões. Revê os dias e o calendário.","Escolhe pelo menos uma prioridade.","Exercício","Criar outro plano","Planeamento manual"],
};
export function etiquetasPlan(lang) {
  const [titulo,inicio,semanas,minutos,dias,prioridades,meta,crear,ia,coste,previa,ajustar,guardar,sustituir,indicador,error,pro,limite,nota,sinSesiones,elegir,tarea,otro,manual]=textos[lang]||textos.es;
  return {titulo,inicio,semanas,minutos,dias,prioridades,meta,crear,ia,coste,previa,ajustar,guardar,sustituir,indicador,error,pro,limite,nota,sinSesiones,elegir,tarea,otro,manual};
}

const alternar = (a,v)=>a.includes(v) ? a.filter(x=>x!==v) : [...a,v];
export default function Planificador({pre,lang,t,C,AC,equipo,pilares,hoy,actual,diasEquipo,fechas,existe,guardar,ocupado,mensaje,cbFetch,pro}) {
  const l = etiquetasPlan(lang);
  const [abierto,abrir] = useState(!existe);
  const [inicio,setInicio] = useState(hoy);
  const [anio,setAnio] = useState(actual);
  const [semanas,setSemanas] = useState(4);
  const [min,setMin] = useState(75);
  const [dias,setDias] = useState(null);
  const [areas,setAreas] = useState([]);
  const [objetivo,setObjetivo] = useState("");
  const [vista,setVista] = useState(null);
  const [espera,setEspera] = useState(false);
  const [error,setError] = useState("");
  const op = {nombres:Object.fromEntries(pilares.map(p=>[p.k,p.name[lang]])),pre,lang,inicio,anio,semanas,min,dias:dias??diasEquipo,areas,objetivo:objetivo.trim(),fechas};
  const formatear = (fecha,opts) => new Date(fecha+"T12:00:00").toLocaleDateString(lang,opts);
  const nombre = k => pilares.find(x=>x.k===k).name[lang];
  const generar = async (ia) => {
    if (espera || ocupado) return;
    if (!areas.length) return setError(l.elegir);
    if (pre && (!inicio || inicio<"2000-01-01" || inicio>"2099-12-31" || !op.dias.length)) return setError(l.sinSesiones);
    const periodos = periodosPlan(op);
    if (pre && !periodos.some(p=>p.entrenos.length)) return setError(l.sinSesiones);
    setError("");
    setEspera(true);
    try {
      let datos;
      if (ia) {
        const pregunta = [pre?t("se.tabPre"):t("se.tabSeason"),op.objetivo,
          ...periodos.map((p,i)=>[i+1,p.titulo,p.pilares.map(nombre).join("+"),p.partidos+" PJ",pre?p.entrenos.length+" × "+min+" min":""].filter(Boolean).join(" · "))].filter(Boolean).join("\n");
        const r = await cbFetch("/.netlify/functions/chat-ia?action=preguntar", {method:"POST",headers:{"content-type":"application/json"},
          body:JSON.stringify({pregunta,idioma:lang,equipo:equipo.rec,planificacion:{pre,total:periodos.length}})});
        const out = await r.json();
        if (!out.ok) return setError(out.motivo==="no_premium"?l.pro:out.motivo==="limite"?l.limite:l.error);
        datos = out.periodos;
        if (!Array.isArray(datos) || datos.length!==periodos.length) throw Error();
      }
      setVista({doc:crearPlan(op,periodos,datos),periodos});
    } catch { setError(l.error); }
    finally { setEspera(false); }
  };
  const aceptar = async ()=>{
    if (ocupado || (existe && !window.confirm(l.sustituir))) return;
    if (await guardar(vista.doc)) {setVista(null);abrir(false);}
  };
  const selector = (label,v,set,values,show=n=>n)=><label>{label}<select value={v} onChange={e=>set(+e.target.value)}>{values.map(n=><option key={n} value={n}>{show(n)}</option>)}</select></label>;
  return <section className="cb-plan" style={{"--p-ac":C.chalk,"--p-on":C.panel,"--p-main":AC==="#FFFFFF"?"#c4f477":"#12533f","--p-text":AC==="#FFFFFF"?"#10342c":"white","--p-line":C.line,"--p-sub":C.dim,"--p-bg":C.panel2,color:C.chalk,background:C.panel}}>
    <button className="cp-head" aria-expanded={abierto} onClick={()=>abrir(!abierto)}>
      <span><small>{equipo.name}</small>{vista?l.previa:existe?l.otro:l.titulo}</span><span aria-hidden>{abierto?"−":"+"}</span>
    </button>
    {abierto && (!vista ? <fieldset disabled={espera||ocupado}>
      {pre ? <>
        <div className="cp-dates">
          <label>{l.inicio}<input type="date" min="2000-01-01" max="2099-12-31" value={inicio} onChange={e=>setInicio(e.target.value)}/></label>
          {selector(l.semanas,semanas,setSemanas,Array.from({length:12},(_,i)=>i+1))}
          {selector(l.minutos,min,setMin,Array.from({length:19},(_,i)=>30+5*i))}
        </div>
        <div>{l.dias}<div className="cp-days">{[1,2,3,4,5,6,0].map(d=>{
          const dia = new Date(2023,0,d+1);
          return <button key={d} aria-label={dia.toLocaleDateString(lang,{weekday:"long"})} aria-pressed={op.dias.includes(d)}
            onClick={()=>setDias(alternar(op.dias,d))}>{dia.toLocaleDateString(lang,{weekday:"short"}).replace(".","").slice(0,2)}</button>;
        })}</div></div>
      </> : selector(t("se.tabSeason"),anio,setAnio,[actual,actual+1,actual+2],a=>a+" / "+(a+1))}
      <div>{l.prioridades}<div className="cp-chips">{pilares.map(({k})=><button key={k} aria-pressed={areas.includes(k)} onClick={()=>{setAreas(alternar(areas,k));setError("");}}>{areas.includes(k)?"✓ ":""}{nombre(k)}</button>)}</div></div>
      <label>{l.meta}<textarea rows="1" maxLength="220" value={objetivo} onChange={e=>setObjetivo(e.target.value)}/></label>
      <div className="cp-actions">
        <button className="cp-main" onClick={()=>generar(false)}>{l.crear}</button>
        <button disabled={!pro || !equipo.rec} onClick={()=>generar(true)}>{espera?t("a.sending"):"✧ "+l.ia}<small>{pro?l.coste:"PRO"}</small></button>
      </div>
      {error && <p role="alert">{error}</p>}
    </fieldset> : <div className="cp-preview">
      {objetivo && <b>{objetivo}</b>}
      {pre && <p>{l.nota}</p>}
      {vista.periodos.map((p,i)=>{
        const d = pre?vista.doc.semanas[i]:vista.doc[p.mes];
        return <details key={p.desde} open={i===0}>
          <summary>{pre?t("pt.week")+" "+(i+1):formatear(p.desde,{month:"long",year:"numeric"})} · {p.titulo}
            <small>{p.pilares.map(nombre).join(" · ")}{p.partidos>0 && " · "+p.partidos+" "+(p.partidos===1?t("se.match"):t("se.matches"))}</small>
          </summary>
          <strong>{pre?d.idea:d.objetivo}</strong>
          {d.tarea && <p>{d.tarea}</p>}
          <p>{l.indicador} · {d.indicador}</p>
          {pre && (!d.sesiones.length ? <p>{l.sinSesiones}</p> : d.sesiones.map(s=><div key={s.id}>
            <b>{formatear(s.fecha,{weekday:"short",day:"numeric",month:"short"})} · {s.durMin}′ · RPE {s.rpe}/10</b>
            <p>{s.bloques.map(([n,m])=>m+"′ "+n).join(" · ")}</p>
          </div>))}
        </details>;
      })}
      <div className="cp-actions">
        <button disabled={ocupado} onClick={()=>setVista(null)}>{l.ajustar}</button>
        <button className="cp-main" disabled={ocupado} onClick={aceptar}>{ocupado?t("a.sending"):l.guardar}</button>
      </div>
      {mensaje && <p role="status">{mensaje}</p>}
    </div>)}
  </section>;
}
