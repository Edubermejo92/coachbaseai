import { useState } from "react";

/* Inicio del cuerpo técnico. Los enlaces siguen pasando por las pestañas
   autorizadas de la app, también con un menú de rol personalizado. */
const TEXTOS = {
  es: { partido: "Partido de hoy", abrir: "Abrir sesión", draft: "Borrador", plan: "Planificar entreno",
    sustituir: "Ya tienes un borrador en Entrenamiento. ¿Quieres sustituirlo por la sesión publicada de hoy?" },
  en: { partido: "Today's match", abrir: "Open session", draft: "Draft", plan: "Plan training",
    sustituir: "You already have a training draft. Replace it with today's published session?" },
  fr: { partido: "Match du jour", abrir: "Ouvrir la séance", draft: "Brouillon", plan: "Planifier la séance",
    sustituir: "Vous avez déjà un brouillon. Le remplacer par la séance publiée pour aujourd’hui ?" },
  de: { partido: "Spiel heute", abrir: "Einheit öffnen", draft: "Entwurf", plan: "Training planen",
    sustituir: "Es gibt schon einen Trainingsentwurf. Durch die heute geplante Einheit ersetzen?" },
  pt: { partido: "Jogo de hoje", abrir: "Abrir sessão", draft: "Rascunho", plan: "Planear treino",
    sustituir: "Já tens um rascunho de treino. Queres substituí-lo pela sessão publicada de hoje?" },
};

function Campo() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 310 230"
      className="absolute pointer-events-none -top-7 -right-16 sm:-right-8 w-[235px] sm:w-[315px] opacity-40 sm:opacity-70"
      fill="none" stroke="#90d5ae" strokeWidth="1.5">
      <g transform="rotate(-23 170 100)">
        <g opacity=".32">
          <rect x="34" y="-35" width="211" height="292" rx="2" />
          <path d="M34 111H245 M76 -35V23H203V-35 M111 -35V-14H168V-35 M76 257V199H203V257" />
          <path d="M117 23a27 27 0 0 0 45 0 M117 199a27 27 0 0 1 45 0" />
          <circle cx="139.5" cy="111" r="29" />
          <circle cx="139.5" cy="111" r="2" fill="#90d5ae" />
        </g>
        <g stroke="#c4f477" strokeWidth="2" opacity=".66">
          <path strokeDasharray="4 5" d="M80 167L167 124L146 64" />
          <path d="M143 74L146 64L154 70" />
          <circle cx="80" cy="167" r="5" fill="#0c302b" />
          <circle cx="167" cy="124" r="5" fill="#c4f477" />
          <path d="M196 149l9 9m-9 0 9-9 M119 99l9 9m-9 0 9-9" />
        </g>
      </g>
    </svg>
  );
}

export default function InicioEquipo({
  t, lang, C, Icono, escudo, equipo, fecha, partido, sesion, disponibles, pocos,
  foco, acciones, pizarra, ir, enJuego, puedeIniciar, editable,
}) {
  const [expandido, expandir] = useState(false);
  const tx = TEXTOS[lang] || TEXTOS.es;
  const esPartido = foco === "partido";
  const esEntreno = foco === "entrenamiento";
  const rotulo = esPartido ? tx.partido : esEntreno ? t("h.trainToday") : t("h.restToday");
  const titulo = esPartido ? partido.rival || equipo
    : esEntreno ? (sesion ? sesion.objetivo || t("h.noGoal") : t("h.trainNoPlanToday")) : t("h.restMsg");
  const hora = esPartido ? partido.hora : sesion?.hora;
  const nombres = {
    entrenamiento: esEntreno && sesion ? (editable ? ({
      es:"Editar entreno",en:"Edit training",fr:"Modifier",pt:"Editar treino",de:"Bearbeiten",
    }[lang] || t("ca.edit")) : tx.abrir) : tx.plan,
    asistencia: t("as.homeCta"),
    partido: enJuego ? t("mt.backToMatch") : puedeIniciar ? t("h.startMatch") : t("nav.partido"),
  };
  const mapa = partido.maps && (
    <a className="inline-flex items-center gap-1 underline underline-offset-2 py-1" href={partido.maps}
      target="_blank" rel="noreferrer">{t("h.howTo")}</a>
  );
  return (
    <>
      <section aria-label={rotulo} className="relative isolate overflow-hidden bg-[#0c302b] text-white px-4 pb-4 pt-3 sm:px-6 sm:pb-6 sm:pt-4">
        <Campo />
        <div className="relative">
          <div className="flex items-center justify-between gap-2 min-h-11">
            <div className="min-w-0 flex items-center flex-wrap gap-y-1 gap-x-3">
              <span className="text-[11px] font-bold uppercase tracking-[.09em] text-[#c4f477]">
                {rotulo}{esPartido && partido.jornada ? ` · ${partido.jornada}` : ""}
              </span>
              <span className="text-xs text-[#d3e6dc]">{fecha}</span>
            </div>
            {pizarra && (
              <button onClick={() => ir("pizarra")} className="shrink-0 flex items-center gap-1.5 min-h-11 px-2.5 rounded-xl border border-white/25 bg-[#143e36] hover:bg-[#22574b] text-xs font-semibold focus-visible:outline-white">
                <Icono n="pizarra" s={18} /> {t("nav.pizarra")}
              </button>
            )}
          </div>
          {esEntreno && sesion ? (
            <div className="mt-2 sm:max-w-[80%]">
              <h2 className="flex items-center flex-wrap gap-2 font-bold text-xl tracking-tight tabular-nums">
                {hora && <span>{hora}</span>}
                {sesion.duracion>0 && <span className="text-sm font-semibold text-[#d3e6dc]">{hora && "· "}{sesion.duracion} {t("tr.min")}</span>}
                {!hora && !(sesion.duracion>0) && equipo}
              </h2>
              <p className={`mt-1.5 text-[14px] leading-5 text-[#edf5f1] [overflow-wrap:anywhere] whitespace-pre-line ${!expandido && titulo.length>64 ? "line-clamp-2" : ""}`}>{titulo}</p>
              {titulo.length>64 && <button type="button" aria-expanded={expandido}
                onClick={()=>expandir(v=>!v)} className="text-xs font-semibold text-[#c4f477] min-h-9 underline underline-offset-2">
                {expandido?t("se.seeLess"):t("ca.seeMore")}
              </button>}
            </div>
          ) : <div className="mt-4 sm:mt-3 sm:max-w-[76%]">
            {esPartido && partido.rival && <div className="text-sm text-[#d3e6dc] mb-1">{equipo} vs</div>}
            <h2 className="max-w-[28ch] text-[23px] leading-[1.14] sm:text-[32px] sm:leading-tight font-bold tracking-tight [overflow-wrap:anywhere]">
              {titulo}
            </h2>
          </div>}
          <div className={`flex flex-wrap gap-x-4 gap-y-1.5 ${esEntreno && sesion ? "mt-1" : "mt-3"} text-[13px] text-[#e2f0ea] tabular-nums`}>
            {esPartido && hora && (
              <span className="inline-flex items-center gap-1.5">
                <Icono n="partido" s={17} />
                {[hora, sesion?.duracion > 0 && `${sesion.duracion} ${t("tr.min")}`].filter(Boolean).join(" · ")}
              </span>
            )}
            {sesion?.borrador && <span>{tx.draft}</span>}
            <span className="inline-flex items-center gap-1.5" style={{ color: pocos ? "#ffda99" : undefined }}>
              <Icono n="usuarios" s={17} />{disponibles} {t("h.available").toLocaleLowerCase(lang)}
            </span>
          </div>
          {esPartido && (partido.lugar || mapa) && (
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-[#e2f0ea]">{partido.lugar}{mapa}</div>
          )}
          {acciones.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3 sm:mt-4">
              {acciones.map((key, i) => (
                <button key={key} onClick={() => ir(key, tx.sustituir)}
                  className={`min-h-12 flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-4 text-[13px] sm:text-sm font-bold focus-visible:outline-white ${acciones.length === 3 && i === 0 ? "basis-full" : "flex-1 basis-[7.6rem]"} sm:flex-none sm:basis-auto ${i === 0 ? "bg-[#c4f477] text-[#0c302b] hover:bg-[#d6ff9a]" : "border border-white/30 bg-[#143e36] text-white hover:bg-[#22574b]"}`}>
                  <Icono n={key} s={18} /><span className="min-w-0 [overflow-wrap:anywhere]">{nombres[key] || t(`nav.${key}`)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
      {!esPartido && partido.rival && (
        <div className="flex items-center gap-3 p-4 sm:px-6" style={{ color: C.chalk }}>
          <div className="hidden sm:block">{escudo}</div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] sm:text-[11px] uppercase tracking-[.1em] font-bold" style={{ color: C.green }}>
              {t("h.nextMatch")}{partido.jornada ? ` · ${partido.jornada}` : ""}
              {partido.dias>0 && <span className="sm:hidden"> · {partido.dias} {t(partido.dias===1?"h.day":"h.days")}</span>}
            </div>
            <div className="text-sm font-bold mt-1 [overflow-wrap:anywhere]">vs {partido.rival}</div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs mt-1" style={{ color: C.dim }}>
              <span>{[partido.fecha, partido.hora, partido.lugar].filter(Boolean).join(" · ")}</span>{mapa}
            </div>
          </div>
          {partido.dias > 0 && (
            <div className="hidden sm:block pl-5 text-center border-l" style={{ borderColor: C.line }}>
              <div className="text-2xl font-bold leading-none tabular-nums">{partido.dias}</div>
              <div className="text-[10px] uppercase tracking-wider mt-1" style={{ color: C.dim }}>{t(partido.dias === 1 ? "h.day" : "h.days")}</div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
