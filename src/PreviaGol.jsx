import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const textos = {
  es: ["Fotos del gol y la asistencia", "Vista previa privada", "Compartir clip", "Sin fotos", "Repetir", "Foto del goleador", "Foto del asistente", "Sin foto disponible", "El marcador se actualiza al momento. Solo se compartirán las fotos que confirmes."],
  en: ["Scorer and assist photos", "Private preview", "Share clip", "No photos", "Replay", "Scorer photo", "Assist photo", "No photo available", "The score updates immediately. Only photos you confirm will be shared."],
  fr: ["Photos du buteur et du passeur", "Aperçu privé", "Partager le clip", "Sans photos", "Revoir", "Photo du buteur", "Photo du passeur", "Photo indisponible", "Le score est mis à jour immédiatement. Seules les photos confirmées seront partagées."],
  de: ["Fotos bei Tor und Vorlage", "Private Vorschau", "Clip teilen", "Ohne Fotos", "Wiederholen", "Foto des Torschützen", "Foto des Vorlagengebers", "Kein Foto verfügbar", "Der Spielstand wird sofort aktualisiert. Nur bestätigte Fotos werden geteilt."],
  pt: ["Fotos do golo e da assistência", "Pré-visualização privada", "Partilhar clipe", "Sem fotos", "Repetir", "Foto de quem marcou", "Foto de quem assistiu", "Sem foto disponível", "O resultado é atualizado de imediato. Só serão partilhadas as fotos que confirmares."],
};
export const tituloFotos = lang => (textos[lang] || textos.es)[0];

// Las URL locales no funcionan en el móvil de las familias. Esperar a que
// cargue cada retrato antes de permitir que salga del dispositivo.
function useFoto(url) {
  const [lista, setLista] = useState("");
  useEffect(()=>{
    if (!url || url.length > 1500 || !/^https:\/\/[^\s"'<>]+$/.test(url)) return;
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = () => setLista(url);
    img.src = url;
    return () => { img.onload = null; };
  },[url]);
  return lista === url ? lista : "";
}

export default function PreviaGol({ lang, t, C, datos, evento, goleador, candidatos, nombre, finalizar, demo }) {
  const [,titulo,compartir,sinFotos,repetir,autor,pasador,sinFoto,nota] = textos[lang] || textos.es;
  const panel = useRef(null);
  const [asistId, setAsistId] = useState("");
  const [verGol, setVerGol] = useState(true);
  const [verPase, setVerPase] = useState(true);
  const [replay, setReplay] = useState(0);
  const asist = candidatos.find(p => String(p.id) === asistId);
  const foto = useFoto(goleador?.photo);
  const fotoAsist = useFoto(asist?.photo);
  const gol = {
    min:evento.disp || String(evento.min), nombre:nombre(evento.player,evento.dorsal),
    dorsal:String(evento.dorsal ?? ""), foto:verGol ? foto : "",
    asist:asist ? nombre(asist.n,asist.d) : "", dorsalAsist:String(asist?.d ?? ""), fotoAsist:verPase ? fotoAsist : "",
  };
  const {nos,rival,casa,score} = datos;
  const clip = { lang, gol, escudo:nos.escudo, local:casa ? nos.nombre : rival.nombre,
    visitante:casa ? rival.nombre : nos.nombre, a:casa ? score.us : score.them, b:casa ? score.them : score.us };
  const disponible = !!customElements.get("cb-clip-gol");
  const compartirFotos = disponible && !!(gol.foto || gol.fotoAsist);
  const omitir = () => finalizar(asist,null);
  useEffect(()=>{
    const el = panel.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  const opcion = (texto,url,valor,cambiar) => (
    <label className="flex items-center gap-2 min-h-10 text-sm font-medium">
      <input type="checkbox" className="w-5 h-5 shrink-0" disabled={!url}
        checked={!!url && valor} onChange={e=>cambiar(e.target.checked)}/>
      {texto}{!url && <small style={{color:C.dim}}> · {sinFoto}</small>}
    </label>
  );
  return createPortal(
    <dialog ref={panel} aria-labelledby="previa-gol-titulo" onCancel={e=>{e.preventDefault();omitir();}}
      className="m-auto rounded-2xl p-0 border overflow-y-auto overscroll-contain backdrop:bg-black/70"
      style={{width:"min(95vw,430px)",maxHeight:"94dvh",color:C.chalk,background:C.panel,borderColor:C.line}}>
      <div className="p-3 sm:p-4">
        <header className="flex items-center justify-between gap-2 mb-2">
          <h2 id="previa-gol-titulo" className="text-base font-bold">{titulo}</h2>
          <button type="button" className="px-2 min-h-10 underline text-sm" onClick={()=>setReplay(n=>n+1)}>↻ {repetir}</button>
        </header>
        <div className="mx-auto" style={{maxWidth:"min(100%,45dvh)"}}>
          {disponible ? <cb-clip-gol key={replay} data-clip={JSON.stringify(clip)}/> : <p>{sinFoto}</p>}
        </div>
        <label className="block text-sm mt-3 font-semibold">{t("vv.assistQ")}
          <select className="w-full mt-1 px-2 min-h-11 rounded-lg border text-base"
            style={{background:C.panel2,borderColor:C.line,color:C.chalk}}
            value={asistId} onChange={e=>{setAsistId(e.target.value); setVerPase(true);}}>
            <option value="">{t("vv.noAssist")}</option>
            {candidatos.map(p=><option key={p.id} value={p.id}>{p.d} · {nombre(p.n,p.d)}</option>)}
          </select>
        </label>
        {opcion(autor,foto,verGol,setVerGol)}
        {asist && opcion(pasador,fotoAsist,verPase,setVerPase)}
        <p className="text-xs leading-relaxed" style={{color:C.dim}}>{demo ? t("vv.demo") : nota}</p>
      </div>
      <div className="sticky bottom-0 flex gap-2 px-3 py-3 border-t" style={{background:C.panel,borderColor:C.line}}>
        <button type="button" className="rounded-xl border px-3 py-2 min-h-11 text-sm font-semibold" style={{borderColor:C.line}} onClick={omitir}>{sinFotos}</button>
        <button type="button" className="rounded-xl flex-1 px-2 py-2 min-h-11 text-sm font-bold disabled:opacity-40"
          disabled={!compartirFotos || demo} style={{background:C.mando,color:C.sobre}}
          onClick={()=>finalizar(asist,{foto:gol.foto,fotoAsist:gol.fotoAsist,dorsal:gol.dorsal,dorsalAsist:gol.dorsalAsist,marcador:score})}>{compartir}</button>
      </div>
    </dialog>,document.body);
}
