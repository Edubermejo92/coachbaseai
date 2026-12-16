import { useEffect, useRef, useState } from "react";
import { historial, meses, novedadesDelMes } from "./novedadesMes.js";
import "./novedades.css";

const textos = {
  es: ["Novedades", "Tu app está al día", "Continuar", "Personalizar accesos",
    "El inicio destaca lo que toca hoy y cambia entre entrenamiento, partido y descanso.",
    "Encuentra tus herramientas por grupos y consulta la alineación con más contraste.",
    "Elige cuatro accesos para el móvil. Puedes deshacer y rehacer tus cambios.",
    "Vuelve a consultar las novedades desde Mi cuenta cuando quieras."],
  en: ["What's new", "You're up to date", "Continue", "Customise shortcuts",
    "Home adapts to today's training, match or rest day.", "Find tools by group and view lineups with improved contrast.",
    "Choose four mobile shortcuts. You can undo and redo changes.", "See what's new again at any time in My account."],
  fr: ["Nouveautés", "Votre appli est à jour", "Continuer", "Personnaliser les raccourcis",
    "L’accueil s’adapte à la journée de match, d’entraînement ou de repos.", "Retrouvez les outils par groupe et la composition avec plus de contraste.",
    "Choisissez quatre raccourcis mobiles. Vous pouvez annuler et rétablir les modifications.", "Retrouvez les nouveautés à tout moment dans Mon compte."],
  pt: ["Novidades", "A aplicação está atualizada", "Continuar", "Personalizar atalhos",
    "O início adapta-se ao treino, jogo ou descanso de hoje.", "Encontre as ferramentas por grupo e veja o onze com mais contraste.",
    "Escolha quatro atalhos no telemóvel. Pode desfazer e refazer as alterações.", "Consulte as novidades em A minha conta quando quiser."],
  de: ["Neuigkeiten", "Deine App ist aktuell", "Weiter", "Schnellzugriffe anpassen",
    "Die Startseite passt sich an Training, Spiel oder Ruhetag an.", "Die Werkzeuge sind gruppiert und die Aufstellung hat mehr Kontrast.",
    "Wähle vier mobile Schnellzugriffe. Änderungen kannst du rückgängig machen und wiederholen.", "Die Neuigkeiten findest du jederzeit unter Mein Konto."],
};
const etiquetas = {
  es: ["Ajustes", "Novedades del mes", "Última actualización", "Mes"],
  en: ["Settings", "Monthly updates", "Latest update", "Month"],
  fr: ["Réglages", "Nouveautés du mois", "Dernière mise à jour", "Mois"],
  de: ["Einstellungen", "Neuerungen des Monats", "Letztes Update", "Monat"],
  pt: ["Definições", "Novidades do mês", "Última atualização", "Mês"],
};

export function AjustesNovedades({ lang, C, version, verUltima, cerrar }) {
  const panel = useRef(null);
  const [mes, setMes] = useState(meses[0]);
  const [ajustes, titulo, ultima, elegir] = etiquetas[lang] || etiquetas.es;
  const formato = opciones => new Intl.DateTimeFormat(lang, { ...opciones, timeZone:"UTC" });
  const formatoMes = formato({ month:"long", year:"numeric" });
  const formatoDia = formato({ day:"numeric", month:"long" });
  const abrir = () => {
    panel.current.showModal();
    panel.current.scrollTop = 0;
  };
  return (
    <section className="cb-news-settings" style={{"--linea":C.line, "--suave":C.panel2, color:C.chalk}}>
      <h3 style={{color:C.dim}}>{ajustes}</h3>
      <button type="button" className="cb-archivo" onClick={abrir} aria-haspopup="dialog">
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M7 14h3m-3 3h7"/>
        </svg>
        <span>{titulo}</span><span aria-hidden="true">›</span>
      </button>
      <button type="button" onClick={verUltima} aria-haspopup="dialog">
        <span>{ultima}</span><span style={{color:C.dim}}>v{version} ›</span>
      </button>
      <dialog ref={panel} className="cb-news cb-mes" aria-labelledby="cb-titulo-mes" lang={lang}
        style={{background:C.panel, color:C.chalk}} onClick={e=>{ if(e.target===panel.current) panel.current.close(); }}>
        <div>
          <header>
            <div className="flex items-center justify-between gap-2">
              <h2 id="cb-titulo-mes">{titulo}</h2>
              <button type="button" aria-label={cerrar} onClick={()=>panel.current.close()}>×</button>
            </div>
            <select aria-label={elegir} value={mes} onChange={e=>{ setMes(e.target.value); panel.current.scrollTop=0; }}>
              {meses.map(m=><option key={m} value={m}>{formatoMes.format(new Date(m+"-01"))}</option>)}
            </select>
          </header>
          <div className="cb-dias" role="region" aria-label={formatoMes.format(new Date(mes+"-01"))}>
            {novedadesDelMes(mes).map(([fecha, cambios])=>(
              <section key={fecha}>
                <h3><time dateTime={fecha}>{formatoDia.format(new Date(fecha))}</time></h3>
                <ul>
                  {cambios.map(n=><li key={n.version+n.es}>
                    <span className="cb-version" style={{color:C.dim}}>v{n.version}</span>
                    <p>{n[lang] || n.es}</p>
                  </li>)}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </section>
  );
}


// Cada compilación publicada lleva una ruta con hash, aunque no cambie la
// versión de package.json. En desarrollo se usa la versión de la app.
const paquete = document.querySelector('script[type="module"][src]')?.getAttribute("src");
const desdeAviso = new URLSearchParams(location.search);
const enlaceDirecto = ["tab", "material", "pro"].some(k => desdeAviso.has(k));

function leer(clave) {
  try { return localStorage.getItem(clave); } catch { return null; }
}

export default function Novedades({ usuario, version, lang, C, manual, cerrarManual, personalizar, puedeMostrar, busqueda, accesos, grupos, probar, rffm }) {
  const clave = "cb_novedades:" + usuario;
  const build = paquete?.includes("/assets/") ? paquete : version;
  const [anterior] = useState(() => leer(clave));
  const [pendiente, setPendiente] = useState(() => anterior !== build && !enlaceDirecto);
  const ref = useRef(null);
  const mostrar = manual || (pendiente && puedeMostrar);
  useEffect(() => {
    const sincronizar = e => { if (e.key === clave && e.newValue === build) setPendiente(false); };
    window.addEventListener("storage", sincronizar);
    return () => window.removeEventListener("storage", sincronizar);
  }, [clave, build]);
  useEffect(() => {
    if (!mostrar) return;
    const ventana = ref.current;
    ventana.showModal();
    // Se registra al mostrarla, incluso si se recarga sin pulsar Continuar.
    try { localStorage.setItem(clave, build); } catch { /* Se mantiene en memoria. */ }
    return () => ventana.close();
  }, [mostrar, clave, build]);

  const t = textos[lang] || textos.es;
  const cerrar = () => { setPendiente(false); cerrarManual(); };
  const menu = {
    es: ["Abre Más y cambia de grupo en la barra inferior sin cerrar el menú, incluso con accesos personalizados.", "En Más, busca cualquier sección o personaliza los accesos del móvil."],
    en: ["Switch sections from the bottom bar without closing the menu.", "In More, search all sections or customise your mobile shortcuts."],
    fr: ["Changez de rubrique depuis la barre du bas sans fermer le menu.", "Dans Plus, recherchez une rubrique ou personnalisez vos raccourcis."],
    pt: ["Mude de secção na barra inferior sem fechar o menu.", "Em Mais, procure uma secção ou personalize os atalhos."],
    de: ["Wechsle unten den Bereich, ohne das Menü zu schließen.", "Unter Mehr kannst du Bereiche suchen und deine Schnellzugriffe anpassen."],
  }[lang] || [];
  const accion = { es: "Probar menú", en: "Try menu", pt: "Testar menu", fr: "Essayer le menu", de: "Menü testen" };
  const cambios = {
    es: ["En Balón parado, compara las jugadas antes de colocarlas en la pizarra.", "Usa Deshacer y Rehacer para cambiar de jugada. Toca Eliminar y después la ficha o el trazo.", "En Estadísticas, revisa los marcadores de liga y amistosos en Todos los partidos."],
    en: ["In Set pieces, preview plays before placing them on the board.", "Use Undo and Redo to switch plays. Tap Delete, then a player or line.", "In Statistics, review league and friendly scores under All matches."],
    fr: ["Dans Coups de pied arrêtés, comparez les combinaisons avant de les placer sur le tableau.", "Utilisez Annuler et Rétablir pour changer de combinaison. Touchez Supprimer, puis un pion ou un tracé.", "Dans Statistiques, consultez les résultats du championnat et des matchs amicaux dans Tous les matchs."],
    de: ["Unter Standards kannst du Spielzüge vergleichen, bevor du sie auf die Taktiktafel setzt.", "Mit Rückgängig und Wiederholen wechselst du den Spielzug. Tippe auf Löschen und dann auf eine Figur oder Linie.", "Prüfe in der Statistik unter Alle Spiele die Ergebnisse der Liga- und Freundschaftsspiele."],
    pt: ["Em Bola parada, compare as jogadas antes de as colocar no quadro.", "Use Desfazer e Refazer para mudar de jogada. Toque em Eliminar e depois numa peça ou num traço.", "Em Estatísticas, consulte os resultados da liga e dos amigáveis em Todos os jogos."],
  }[lang];
  const campo = {
    es: ["En pantalla completa tienes más campo para mover fichas y dibujar.", "Abre Más para guardar o exportar jugadas. Balón parado y Salir siguen a la vista.", "Los botones responden visualmente al pulsarlos."],
    en: ["Full screen gives you more pitch space to move players and draw.", "Open More to save or export plays. Set pieces and Exit stay in view.", "Buttons now show when you press them."],
    fr: ["En plein écran, vous avez plus de place pour déplacer les joueurs et dessiner.", "Ouvrez Plus pour enregistrer ou exporter une combinaison. Coups de pied arrêtés et Quitter restent visibles.", "Les boutons réagissent visuellement à chaque pression."],
    de: ["Im Vollbild hast du mehr Platz zum Verschieben der Spieler und zum Zeichnen.", "Unter Mehr kannst du Spielzüge speichern und exportieren. Standards und Beenden bleiben sichtbar.", "Beim Drücken einer Taste siehst du sofort eine Rückmeldung."],
    pt: ["Em ecrã inteiro, tem mais espaço para mover os jogadores e desenhar.", "Abra Mais para guardar ou exportar jogadas. Bola parada e Sair continuam visíveis.", "Os botões respondem visualmente ao toque."],
  }[lang];
  const actuales = historial.filter(n => n.version === version).map(n => n[lang] || n.es);
  const filas = actuales.length ? actuales : [
    ...(version === "3.25.9" && grupos ? campo : []),
    ...(version === "3.25.8" && grupos ? cambios : []),
    version==="3.25.5" && lang==="es" && rffm && "Inicio distingue los partidos de los goleadores de la RFFM y los minutos registrados en CoachBase. Las convocatorias ya no suman minutos.",
    version==="3.25.5" && lang==="es" && grupos && "Los grupos del menú se distinguen en azul. Dentro de cada grupo verás los accesos a sus secciones.",
    version==="3.25.5" && lang==="es" && probar && "En PRO, abre el asistente en Entrenamiento, Alineación o Convocatoria para pedir cambios en esa pantalla.",
    version === "3.25.7" && "¿Llevas dos equipos? Toca el nombre del equipo arriba para pasar de uno a otro o añadir otro de tu club.",
    (version === "3.25.2" || version === "3.25.3") && "En Inicio, «Editar entreno» cambia la sesión publicada de hoy en vez de crear otra, y el borrador que tuvieras se guarda aparte.",
    version === "3.25.1" && rffm && "En Estadísticas, los equipos vinculados abren directamente el balance de Liga y los goleadores de la RFFM.",
    version === "3.25.1" && rffm && "Elige «Todos los partidos» para consultar los amistosos, tus actas y los ajustes individuales.",
    !rffm && grupos && menu[0],
    !rffm && busqueda && menu[1],
    accesos && t[6], t[7],
  ].filter(Boolean);
  return (
    <dialog ref={ref} className="cb-news" aria-labelledby="cb-news-title" onCancel={cerrar}
      onClick={e => { if (e.target === e.currentTarget) cerrar(); }}
      style={{ background: C.panel, color: C.chalk }}>
      <div>
        <header>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-widest uppercase">{t[0]} · v{version}</span>
            <button type="button" className="size-11 text-xl" aria-label={t[2]} onClick={cerrar}>×</button>
          </div>
          <h2 id="cb-news-title" className="text-2xl font-bold text-white">{t[1]}</h2>
        </header>
        <ul className="px-5 py-4 space-y-3">
          {filas.map(texto => <li key={texto} className="flex gap-3 text-sm leading-5">
            <span aria-hidden="true" className="cb-news-check">✓</span>
            {texto === menu[0] ? (
              <button type="button" className="text-left" onClick={() => { cerrar(); probar(); }}>
                {texto}
                <span className="block pt-1 font-bold underline underline-offset-2">{accion[lang] || accion.es} →</span>
              </button>
            ) : <span>{texto}</span>}
          </li>)}
        </ul>
        <footer className="flex flex-col gap-1 px-5 pb-4">
          <button type="button" autoFocus className="min-h-12 rounded-xl font-semibold" style={{ background: C.mando, color: C.sobre }} onClick={cerrar}>{t[2]}</button>
          {accesos && <button type="button" className="min-h-11 text-sm underline" onClick={() => { cerrar(); personalizar(); }}>{t[3]}</button>}
        </footer>
      </div>
    </dialog>
  );
}
