const textos = {
  es: ["Liga RFFM", "Amistosos", "Otros", "Calendario", "Tu equipo aparece primero en el marcador.", "Acta pendiente de revisión", "Fuera del balance. La misma jornada y rival tienen otra fecha oficial y esta acta no registra juego.", "Ver ficha"],
  en: ["RFFM league", "Friendlies", "Other", "Calendar", "Your team's score appears first.", "Report to review", "Excluded. The same round and opponent have a different official date and no play was recorded here.", "Match report"],
  fr: ["Ligue RFFM", "Amicaux", "Autres", "Calendrier", "Votre score figure en premier.", "Feuille à vérifier", "Exclue. La même journée contre ce club a une autre date officielle et aucun jeu n’est enregistré ici.", "Feuille"],
  de: ["RFFM-Liga", "Testspiele", "Weitere", "Kalender", "Die eigenen Tore stehen zuerst.", "Spielbericht prüfen", "Nicht gewertet. Dieser Spieltag mit demselben Gegner hat ein anderes offizielles Datum und hier ist kein Spielverlauf erfasst.", "Spielbericht"],
  pt: ["Liga RFFM", "Amigáveis", "Outros", "Calendário", "Os golos da tua equipa aparecem primeiro.", "Ficha a rever", "Excluída. A mesma jornada e adversário têm outra data oficial e não há registo de jogo nesta ficha.", "Ficha"],
};

export function DesgloseBalance({jugados,revision,lang,C}) {
  const tx = textos[lang] || textos.es;
  const liga = jugados.filter(m=>m.origen==="RFFM").length;
  const amistosos = jugados.filter(m=>m.origen!=="RFFM" && m.jornada==="AM").length;
  return <>
    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs" style={{color:C.dim}}>
      {[liga,amistosos,jugados.length-liga-amistosos].map((n,i)=>n>0 && <span key={i}><strong style={{color:C.chalk}}>{n}</strong> {tx[i]}</span>)}
    </div>
    {revision.map((m,i)=><details key={m.id??i} className="mt-2 text-xs border-t" style={{borderColor:C.line}}>
      <summary className="py-3 cursor-pointer font-semibold" style={{color:C.chalk}}>{tx[5]} · {m.fecha.split("-").reverse().join("/")}</summary>
      <p>{m.rival} · {m.us}–{m.them}</p>
      <p className="mt-1" style={{color:C.dim}}>{tx[6]}</p>
    </details>)}
  </>;
}

export default function PartidosBalance({jugados,lang,C,detalle}) {
  const tx = textos[lang] || textos.es;
  return <>
    <p className="text-xs mb-2" style={{color:C.dim}}>{tx[4]}</p>
    <ul className="space-y-2" data-partidos-balance>
      {jugados.map((m,i)=>{
        const ficha = Array.isArray(m.jugadores) && m.jugadores.length>0;
        const fuente = m.origen==="calendario" ? tx[3] : m.origen;
        const jornada = m.jornada==="AM" ? tx[1] : /^\d+$/.test(m.jornada) ? "J"+m.jornada : m.jornada;
        const color = m.us>m.them ? C.green : m.us<m.them ? C.red : C.chalk;
        const contenido = <div className="flex flex-1 items-center gap-3 min-w-0 px-3 py-2.5">
          <strong className="tabular-nums text-lg shrink-0 text-center min-w-10" style={{color}}>{m.us}–{m.them}</strong>
          <div className="flex-1 min-w-0">
            <div className="text-xs" style={{color:C.dim}}>{[m.fecha?.split("-").reverse().join("/"),jornada,fuente].filter(Boolean).join(" · ")}</div>
            <div className="text-sm font-semibold break-words leading-snug mt-1" style={{color:C.chalk}}>{m.rival}</div>
          </div>
        </div>;
        return <li key={m.origen+":"+(m.rec??m.id??i)} className="rounded-xl border" style={{borderColor:C.line,background:C.panel2}}>
          {ficha ? <details>
            <summary className="cursor-pointer list-none">{contenido}<span className="block text-xs underline px-3 pb-2">{tx[7]}</span></summary>
            {detalle(m)}
          </details> : contenido}
        </li>;
      })}
    </ul>
  </>;
}
