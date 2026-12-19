import {useEffect, useRef, useState} from "react";

function valido(campo,doc) {
  return doc && typeof doc==="object" && !Array.isArray(doc) &&
    (campo!=="pretemporada" || Array.isArray(doc.semanas));
}
function cargar(clave,campo) {
  const vacio = campo==="plan" ? {} : {semanas:[]};
  try {
    const doc = clave && JSON.parse(localStorage.getItem(clave));
    if (valido(campo,doc)) return {clave,doc,editado:!!localStorage.getItem(clave+"_borrador")};
  } catch { /* caché ilegible */ }
  return {clave,doc:vacio,editado:false};
}

// La identidad viaja con el documento, también durante el cambio de equipo.
export default function usePlanEquipo(session,campo,leer,refresco) {
  const rec = session?.email==="demo" ? "" : session?.team?.rec;
  const id = rec || session?.team?.id;
  const clave = id ? "cb_"+campo+"_"+id : "";
  const [estado,set] = useState(()=>cargar(clave,campo));
  const revision = useRef(0);
  if (clave!==estado.clave) set(cargar(clave,campo));
  useEffect(()=>{
    if (!clave || estado.clave!==clave) return;
    try {
      localStorage.setItem(clave,JSON.stringify(estado.doc));
      if (estado.editado) localStorage.setItem(clave+"_borrador","1");
      else localStorage.removeItem(clave+"_borrador");
    } catch { /* almacenamiento no disponible */ }
  },[clave,estado]);
  useEffect(()=>{
    if (!rec) return;
    let activo = true;
    const alLeer = revision.current;
    leer(rec).then(out=>{
      if (!activo || alLeer!==revision.current || !out?.[campo]) return;
      try {
        const doc = JSON.parse(out[campo]);
        if (valido(campo,doc)) set(s=>s.clave!==clave || s.editado ? s : {clave,doc,editado:false});
      } catch { /* conservar copia local */ }
    });
    return ()=>{activo=false;};
  },[rec,clave,campo,refresco,leer]);
  function cambiar(valor,editado=true) {
    revision.current++;
    set(s=>s.clave!==clave ? s : {clave,doc:typeof valor==="function"?valor(s.doc):valor,editado});
  }
  return [estado.doc,cambiar,clave];
}
