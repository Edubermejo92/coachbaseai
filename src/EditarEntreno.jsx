import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./editarEntreno.css";

const textos = {
  es: ["Editar entreno", "¿Descartar los cambios de esta sesión?", "No se pudo guardar. Comprueba la conexión e inténtalo de nuevo.", "No se han podido leer los ejercicios. Para conservarlos, no se puede guardar esta sesión."],
  en: ["Edit training", "Discard changes to this session?", "Could not save. Check your connection and try again.", "Could not load the exercises. Saving is disabled to protect them."],
  pt: ["Editar treino", "Descartar as alterações?", "Não foi possível guardar. Verifique a ligação e tente novamente.", "Não foi possível ler os exercícios. A gravação está desativada."],
  fr: ["Modifier la séance", "Abandonner les modifications ?", "Échec de l’enregistrement. Vérifiez la connexion et réessayez.", "Exercices illisibles. Enregistrement désactivé."],
  de: ["Training bearbeiten", "Änderungen verwerfen?", "Speichern fehlgeschlagen. Verbindung prüfen und erneut versuchen.", "Übungen konnten nicht geladen werden. Speichern deaktiviert."],
};

function cargar(s) {
  try {
    const bs = Array.isArray(s.bloques) ? s.bloques : JSON.parse(s.bloques || "[]");
    if (!Array.isArray(bs) || bs.some(b=>!b || typeof b!=="object" || Array.isArray(b))) return null;
    return bs.map(b=>({...b,dur:Number(b.dur)||""}));
  } catch { return null; }
}

// La edición de una publicación es independiente del borrador del planificador.
export default function EditarEntreno({sesion, t, lang, C, fases, ordenar, guardar, cerrar}) {
  const [titulo,descartar,error,ilegible]=textos[lang] || textos.es;
  const ref=useRef(null);
  const [fecha,ponerFecha]=useState(sesion.fecha);
  const [hora,ponerHora]=useState(sesion.hora || "");
  const [objetivo,ponerObjetivo]=useState(sesion.objetivo || "");
  const [bloques,ponerBloques]=useState(()=>cargar(sesion));
  const [duracion,ponerDuracion]=useState(sesion.duracion || "");
  const [cambios,modificar]=useState(false);
  const [enviando,enviar]=useState(false);
  const [fallo,avisar]=useState(false);
  const total=bloques?.length ? bloques.reduce((s,b)=>s+Number(b.dur),0) : Number(duracion);
  const valido=!!bloques && !!fecha && total>0 && bloques.every(b=>typeof b.name==="string" && b.name.trim() && b.dur>0);
  useEffect(()=>{
    const el=ref.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  function salir() {
    if (!enviando && (!cambios || window.confirm(descartar))) cerrar();
  }
  function actualizar(bs) {
    modificar(true);
    ponerBloques(bs);
  }
  function cambiar(i,datos) {
    const nuevos=bloques.map((b,j)=>i===j ? {...b,...datos} : b);
    actualizar(datos.fase ? ordenar(nuevos) : nuevos);
  }
  async function confirmar(e) {
    e.preventDefault();
    if (!valido || enviando) return;
    enviar(true); avisar(false);
    try {
      await guardar({fecha,hora,objetivo:objetivo.trim(),bloques,duracion:total});
      cerrar();
    } catch { avisar(true); enviar(false); }
  }
  return createPortal(<dialog ref={ref} aria-labelledby="editar-entreno-titulo" className="editar-entreno"
    style={{"--fondo":C.panel,"--caja":C.panel2,"--linea":C.line,"--texto":C.chalk,"--accion":C.mando,"--sobre":C.sobre,"--rojo":C.red,colorScheme:C.panel==="#FFFFFF"?"light":"dark"}}
    onCancel={e=>{e.preventDefault();salir();}}>
    <form onSubmit={confirmar} onChange={()=>modificar(true)}>
      <header>
        <h2 id="editar-entreno-titulo">{titulo}</h2>
        <strong>{total} {t("tr.min")}</strong>
      </header>
      <div className="ee-contenido"><fieldset disabled={enviando}>
        <div className="ee-fecha">
          <label>{t("tr.date")}<input type="date" required value={fecha} onChange={e=>ponerFecha(e.target.value)}/></label>
          <label>{t("tr.time")}<input type="time" value={hora} onChange={e=>ponerHora(e.target.value)}/></label>
        </div>
        <label>{t("tr.objective")}
          <textarea rows={4} value={objetivo} onChange={e=>ponerObjetivo(e.target.value)}/>
        </label>
        {!bloques ? <p role="alert">{ilegible}</p> : <>
          {!bloques.length && <label>{t("tr.customDur")}<input required type="number" min="1" value={duracion}
            onChange={e=>ponerDuracion(e.target.value)}/></label>}
          {bloques.map((b,i)=><div className="ee-bloque" key={b.id??i}>
            <label>{i+1} · {t("tr.customName")}
              <input required value={b.name||""} onChange={e=>cambiar(i,{name:e.target.value})}/>
            </label>
            <div className="ee-fila">
              <select aria-label={t("tr.part")} value={b.fase||"principal"} onChange={e=>cambiar(i,{fase:e.target.value})}>
                {fases.map(f=><option key={f} value={f}>{t("tr.part."+f)}</option>)}
              </select>
              <input type="number" min="1" required aria-label={t("tr.customDur")} value={b.dur}
                onChange={e=>cambiar(i,{dur:e.target.value===""?"":Number(e.target.value)})}/>
              <span>{t("tr.min")}</span>
            </div>
            <button type="button" className="ee-quitar" onClick={()=>actualizar(bloques.filter((_,j)=>i!==j))}>{t("tr.remove")}</button>
          </div>)}
          <button type="button" className="ee-anadir" onClick={()=>{
            actualizar(ordenar([...bloques,{id:Date.now(),name:"",dur:10,fase:"principal",materials:[]}]));
            requestAnimationFrame(()=>ref.current?.querySelector('.ee-bloque input[value=""]')?.focus());
          }}>{t("tr.addCustom")}</button>
        </>}
      </fieldset></div>
      <footer>
        {fallo && <p role="alert">{error}</p>}
        <button type="button" disabled={enviando} onClick={salir}>{t("c.cancel")}</button>
        <button type="submit" disabled={!valido || !cambios || enviando}>{enviando?t("a.sending"):t("ed.save")}</button>
      </footer>
    </form>
  </dialog>,document.body);
}
