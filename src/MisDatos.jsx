import { useRef, useState } from "react";
import { etiquetaPdf, opcionesPdf, seccionesPdf, textosPdf } from "./misDatos.js";

export default function MisDatos({perfil, visibles, cargar, C, AC}) {
  const {s,lang} = perfil;
  const x = textosPdf[lang];
  const opciones = opcionesPdf(s,visibles);
  const [incluir,setIncluir] = useState(false);
  const [estado,setEstado] = useState("");
  const boton = useRef(null);
  const ocupado = estado === "busy";
  async function descargar() {
    if (ocupado) return;
    setEstado("busy");
    try {
      const [pdf, datos] = await Promise.all([
        import("./generarPdf.js"),
        incluir ? cargar(opciones) : {}
      ]);
      if (!boton.current) return;
      const archivo = await pdf.generarPdf(seccionesPdf(perfil,datos),x,lang);
      // Al cerrar Mi cuenta o cambiar de sesión se desmonta este botón.
      if (boton.current) await pdf.descargarPdf(archivo);
      setEstado("");
    } catch (e) {
      setEstado(e.name === "AbortError" ? "" : "error");
    }
  }
  return <section className="mb-4 p-3 rounded-xl border" style={{borderColor:C.line,color:C.chalk,background:C.panel2}}>
    <h3 className="font-semibold text-sm">{x.title}</h3>
    <p className="text-xs mt-1 leading-relaxed" style={{color:C.dim}}>{x.info}</p>
    {opciones.length > 0 && <label className="flex items-center gap-2 min-h-11 cursor-pointer text-xs leading-relaxed">
      <input type="checkbox" className="w-5 h-5 shrink-0" disabled={ocupado} checked={incluir}
        onChange={e=>{setIncluir(e.target.checked);setEstado("");}} />
      <span>{etiquetaPdf(lang,opciones)}</span>
    </label>}
    <button ref={boton} type="button" className="cb-descargar-pdf w-full min-h-11 px-3 py-2 mt-1 flex items-center justify-center gap-2 rounded-lg text-sm font-semibold active:scale-[.98] disabled:opacity-60"
      style={{background:AC,color:C.sobre}} onClick={descargar} disabled={ocupado} aria-busy={ocupado}>
      <svg width="20" height="20" className="shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>
      </svg>
      {ocupado ? x.busy : x.download}
    </button>
    {estado === "error" && <p role="alert" className="mt-2 text-sm" style={{color:C.red}}>{x.error}</p>}
  </section>;
}
