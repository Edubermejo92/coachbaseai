import { resumenCalendario } from "./inicioClubDatos.js";

const textos = {
  es: ["Categoría", "Todo el club", "Último resultado", "Sin partidos programados", "Sin resultados registrados", "No se han podido cargar los datos.", "Reintentar", "Este club aún no tiene categorías."],
  en: ["Team", "Whole club", "Latest result", "No matches scheduled", "No results recorded", "Could not load the data.", "Retry", "This club has no teams yet."],
  fr: ["Catégorie", "Tout le club", "Dernier résultat", "Aucun match prévu", "Aucun résultat enregistré", "Chargement impossible.", "Réessayer", "Ce club n’a pas encore de catégories."],
  de: ["Mannschaft", "Gesamter Verein", "Letztes Ergebnis", "Keine Spiele geplant", "Keine Ergebnisse erfasst", "Daten konnten nicht geladen werden.", "Erneut versuchen", "Dieser Verein hat noch keine Mannschaften."],
  pt: ["Escalão", "Todo o clube", "Último resultado", "Sem jogos agendados", "Sem resultados registados", "Não foi possível carregar os dados.", "Tentar de novo", "Este clube ainda não tem escalões."],
};

export default function InicioClub({ categorias, seleccion, cambiar, cambiando, error, estado, recargar,
  jugadores, partidos, hoy, ir, visibles, t, lang, C, Icono }) {
  const [titulo, todos, ultimo, sinProximo, sinResultado, fallo, reintentar, vacio] = textos[lang] || textos.es;
  const valor = cambiando || seleccion;
  const equipo = categorias.find(c => c.rec === valor);
  const ocupado = cambiando || estado === "cargando";
  const { proximo, anterior } = resumenCalendario(partidos, hoy);
  const disponibilidad = [
    ["disponible", "st.available", C.green], ["duda", "st.doubt", C.warn],
    ["lesionado", "st.injured", C.red], ["sancionado", "st.suspended", C.dim],
  ];
  const partido = (f, pasado) => (
    <div className="min-w-0 rounded-xl p-3" style={{ background:C.panel2 }}>
      <h3 className="text-xs font-semibold" style={{ color:C.dim }}>{pasado ? ultimo : t("h.nextMatch")}</h3>
      {f ? <>
        <div className="text-[15px] leading-snug mt-1.5 font-bold break-words">
          {f.home} <span className="whitespace-nowrap" style={{color:C.mando}}>{pasado ? f.hg+" – "+f.ag : "vs"}</span> {f.away}
        </div>
        <div className="text-xs mt-1.5 break-words" style={{color:C.dim}}>
          {[new Date(f.date+"T12:00:00").toLocaleDateString(lang,{weekday:"short",day:"numeric",month:"short"}),
            !pasado && f.time, !pasado && f.place].filter(Boolean).join(" · ")}
        </div>
      </> : <p className="mt-1 text-sm">{pasado ? sinResultado : sinProximo}</p>}
    </div>
  );
  return (
    <section aria-label={titulo} className="rounded-2xl border p-3 sm:p-4 space-y-3" style={{background:C.panel,borderColor:C.line,color:C.chalk}}>
      <div className="flex items-center flex-wrap gap-x-4 gap-y-2">
        <label htmlFor="cb-inicio-categoria" className="flex items-center gap-2 text-sm font-bold">
          <Icono n="equipo" s={18}/>{titulo}
        </label>
        <div className="relative flex-1 min-w-0 basis-52">
          <select id="cb-inicio-categoria" value={valor} disabled={!!cambiando || !categorias.length}
            onChange={e=>cambiar(e.target.value)}
            className="block w-full appearance-none rounded-xl border pl-3 pr-9 min-h-12 text-base font-semibold disabled:opacity-70"
            style={{color:C.chalk,background:C.panel2,borderColor:C.mando}}>
            <option value="">{todos}</option>
            {categorias.map(c=><option key={c.rec} value={c.rec}>{c.nombre}</option>)}
          </select>
          <svg aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" width="17" height="10" viewBox="0 0 17 10">
            <path d="M2 2l6.5 6L15 2" fill="none" stroke={C.mando} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>
      {error && <p role="alert" className="text-sm" style={{color:C.warn}}>{error}</p>}
      {ocupado ? <p role="status" className="text-sm">{equipo?.nombre} {t("a.loading")}</p>
        : estado === "error" ? <div role="alert" className="text-sm flex flex-wrap items-center justify-between gap-2">
          {fallo}<button type="button" className="min-h-11 px-3 rounded-lg border font-semibold" onClick={recargar}>{reintentar}</button>
        </div>
        : equipo ? <>
          <div className="grid gap-2 sm:grid-cols-2">{partido(proximo,false)}{partido(anterior,true)}</div>
          {jugadores.length > 0 && <div className="py-1">
            <h3 className="text-sm font-bold">{t("st.availability")}</h3>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 mt-2">
              {disponibilidad.map(([estado, clave, color])=>(
                <div key={estado} className="flex items-center justify-between gap-1 border-b py-1.5" style={{borderColor:C.line}}>
                  <dt className="text-xs break-words min-w-0" style={{color:C.chalk}}>
                    <span className="inline-block w-2 h-2 mr-1.5 rounded-full" style={{background:color}}/>{t(clave)}
                  </dt>
                  <dd className="text-base font-bold tabular-nums">{jugadores.filter(p=>p.st===estado).length}</dd>
                </div>
              ))}
            </dl>
          </div>}
          <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
            {["jugadores","calendario","estadisticas"].filter(k=>visibles.includes(k)).map(k=>(
              <button type="button" key={k} onClick={()=>ir(k)}
                className={"flex items-center justify-center flex-wrap gap-1.5 min-h-11 py-2 px-1 text-sm font-semibold rounded-xl border "+(k==="estadisticas"?"col-span-2 sm:col-span-1":"")}
                style={{background:k==="jugadores"?C.mando:C.panel,color:k==="jugadores"?C.sobre:C.chalk,borderColor:k==="jugadores"?C.mando:C.line}}>
                <Icono n={k} s={16}/>{t("nav."+k)}{k==="jugadores" && " ("+jugadores.length+")"}
              </button>
            ))}
          </div>
        </> : !categorias.length && <p className="text-sm" style={{color:C.dim}}>{vacio}</p>}
    </section>
  );
}
