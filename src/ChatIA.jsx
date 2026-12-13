/* ============================================================
   Asistente IA · botón flotante y panel de chat (PRO)
   ------------------------------------------------------------
   El entrenador pregunta por SU equipo (minutos, goles, alineación,
   sistema, entrenamientos) y responde Claude Haiku con los datos de la app.
   Todo lo que importa se decide en el servidor (netlify/functions/
   chat-ia.mts): si es PRO, si el equipo es suyo, cuántas consultas le
   quedan. Aquí solo se pinta lo que el servidor dice; aunque alguien
   tocara esta pantalla, sin PRO el servidor no pregunta nada a la IA.
   Los nombres de los jugadores nunca salen hacia la IA: el servidor los
   cambia por códigos y los vuelve a poner en la respuesta.
   ============================================================ */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

const FN = "/.netlify/functions/chat-ia";
const MAX = 1000;

const TXT = {
  es: {
    boton: "Asistente IA", titulo: "Asistente IA", pro: "PRO",
    activo: "Activo", pocas: "Te quedan pocas", agotado: "Sin consultas este mes", noDisp: "No disponible ahora", pausa: "En pausa",
    contador: "{u} de {l} consultas este mes · te quedan {q}", renueva: "Se renuevan el {f}.",
    nueva: "Nueva conversación", borrar: "Borrar historial", borrarSeguro: "¿Borrar todas tus consultas? No se puede deshacer.", cerrar: "Cerrar",
    placeholder: "Pregunta por tu equipo…", enviar: "Enviar", pensando: "Pensando…",
    aviso: "Respuestas generadas por IA con los datos de tu equipo. Revísalas antes de aplicarlas. Los nombres de los jugadores no salen de CoachBase.",
    vacio: "Pregúntame por tu equipo. Por ejemplo:",
    sugerencias: ["¿Quién ha jugado menos minutos?", "¿Quién está en racha y quién lleva tiempo sin marcar?", "Propón una alineación para el próximo partido repartiendo minutos", "¿Qué sistema encaja mejor con mi plantilla?", "Crea un entrenamiento de 75 minutos para 14 jugadores: salida de balón", "Recomiéndame ejercicios de finalización de la biblioteca"],
    aplicarAl: "Aplicar en Alineación", convocar: "Crear convocatoria", waEntreno: "Entrenamiento por WhatsApp", waAl: "Alineación por WhatsApp", waConv: "Convocatoria por WhatsApp", hecho: "Hecho",
    crear: "Crear en Entrenamiento", enviarEq: "Enviar al equipo", creando: "Creando…", enviando: "Enviando…",
    copiar: "Copiar", copiado: "Copiado",
    lockTitulo: "El asistente IA es de PRO",
    lockTexto: "Pregunta en lenguaje normal por tu equipo y responde con tus datos reales: minutos, goles, rachas, alineaciones, sistemas y entrenamientos a medida.",
    lockApp: "No incluido en tu plan.", verPro: "Ver PRO", entendido: "Entendido",
    errores: {
      no_premium: "Esta función es de PRO.", rol: "El asistente es para el cuerpo técnico.", cuenta: "Tu cuenta no puede usar el asistente.",
      limite: "Has usado todas tus consultas de este mes.", rapido: "Vas muy rápido: espera un minuto y vuelve a preguntar.",
      larga: "La pregunta es demasiado larga (máximo 1000 caracteres).", pregunta: "Escribe una pregunta.",
      equipo: "No tienes acceso a ese equipo.", apagado: "El asistente está en pausa. Vuelve a intentarlo más tarde.",
      no_configurado: "El asistente no está disponible ahora mismo.", caido: "No he podido responder. Inténtalo de nuevo en un momento (no te ha contado).",
      saturado: "Hay mucha demanda ahora. Inténtalo en un minuto (no te ha contado).", rechazo: "No puedo ayudar con esa pregunta. Prueba con algo sobre tu equipo (no te ha contado).",
      vacia: "La respuesta llegó vacía. Inténtalo de nuevo (no te ha contado).", demo: "En la demo no se puede usar el asistente.",
      red: "Sin conexión. Revisa la red y vuelve a intentarlo.", sesion: "Tu sesión ha caducado. Vuelve a entrar.",
    },
  },
  en: {
    boton: "AI assistant", titulo: "AI assistant", pro: "PRO",
    activo: "Active", pocas: "Running low", agotado: "No questions left this month", noDisp: "Not available right now", pausa: "Paused",
    contador: "{u} of {l} questions this month · {q} left", renueva: "They renew on {f}.",
    nueva: "New conversation", borrar: "Clear history", borrarSeguro: "Delete all your questions? This can't be undone.", cerrar: "Close",
    placeholder: "Ask about your team…", enviar: "Send", pensando: "Thinking…",
    aviso: "AI-generated answers based on your team's data. Check them before using them. Player names never leave CoachBase.",
    vacio: "Ask me about your team. For example:",
    sugerencias: ["Who has played the fewest minutes?", "Who is on a scoring streak and who hasn't scored in a while?", "Suggest a line-up for the next match sharing out minutes", "Which formation suits my squad best?", "Create a 75-minute session for 14 players: building from the back", "Recommend finishing drills from the library"],
    aplicarAl: "Apply to Line-up", convocar: "Create call-up", waEntreno: "Session on WhatsApp", waAl: "Line-up on WhatsApp", waConv: "Call-up on WhatsApp", hecho: "Done",
    crear: "Create in Training", enviarEq: "Send to the team", creando: "Creating…", enviando: "Sending…",
    copiar: "Copy", copiado: "Copied",
    lockTitulo: "The AI assistant is a PRO feature",
    lockTexto: "Ask about your team in plain words and get answers from your real data: minutes, goals, streaks, line-ups, formations and tailored sessions.",
    lockApp: "Not included in your plan.", verPro: "See PRO", entendido: "OK",
    errores: {
      no_premium: "This is a PRO feature.", rol: "The assistant is for coaching staff.", cuenta: "Your account can't use the assistant.",
      limite: "You've used all your questions this month.", rapido: "Slow down a little: wait a minute and ask again.",
      larga: "That question is too long (1000 characters max).", pregunta: "Type a question.",
      equipo: "You don't have access to that team.", apagado: "The assistant is paused. Try again later.",
      no_configurado: "The assistant isn't available right now.", caido: "I couldn't answer. Try again in a moment (it wasn't counted).",
      saturado: "High demand right now. Try again in a minute (it wasn't counted).", rechazo: "I can't help with that. Try something about your team (it wasn't counted).",
      vacia: "The answer came back empty. Try again (it wasn't counted).", demo: "The assistant isn't available in the demo.",
      red: "No connection. Check your network and try again.", sesion: "Your session has expired. Please sign in again.",
    },
  },
  fr: {
    boton: "Assistant IA", titulo: "Assistant IA", pro: "PRO",
    activo: "Actif", pocas: "Bientôt épuisé", agotado: "Plus de questions ce mois-ci", noDisp: "Indisponible pour le moment", pausa: "En pause",
    contador: "{u} sur {l} questions ce mois-ci · il en reste {q}", renueva: "Renouvelées le {f}.",
    nueva: "Nouvelle conversation", borrar: "Effacer l'historique", borrarSeguro: "Effacer toutes tes questions ? C'est définitif.", cerrar: "Fermer",
    placeholder: "Pose une question sur ton équipe…", enviar: "Envoyer", pensando: "Réflexion…",
    aviso: "Réponses générées par IA avec les données de ton équipe. Vérifie-les avant de les appliquer. Les noms des joueurs ne quittent pas CoachBase.",
    vacio: "Pose-moi une question sur ton équipe. Par exemple :",
    sugerencias: ["Qui a joué le moins de minutes ?", "Qui est en forme et qui n'a pas marqué depuis longtemps ?", "Propose une composition pour le prochain match en répartissant les minutes", "Quel système convient le mieux à mon effectif ?", "Crée une séance de 75 minutes pour 14 joueurs : relance", "Recommande des exercices de finition de la bibliothèque"],
    aplicarAl: "Appliquer à la composition", convocar: "Créer la convocation", waEntreno: "Séance par WhatsApp", waAl: "Composition par WhatsApp", waConv: "Convocation par WhatsApp", hecho: "Fait",
    crear: "Créer dans Entraînement", enviarEq: "Envoyer à l'équipe", creando: "Création…", enviando: "Envoi…",
    copiar: "Copier", copiado: "Copié",
    lockTitulo: "L'assistant IA est une fonction PRO",
    lockTexto: "Pose tes questions simplement et obtiens des réponses avec tes vraies données : minutes, buts, séries, compositions, systèmes et séances sur mesure.",
    lockApp: "Non inclus dans ton offre.", verPro: "Voir PRO", entendido: "Compris",
    errores: {
      no_premium: "C'est une fonction PRO.", rol: "L'assistant est réservé au staff technique.", cuenta: "Ton compte ne peut pas utiliser l'assistant.",
      limite: "Tu as utilisé toutes tes questions ce mois-ci.", rapido: "Doucement : attends une minute et repose ta question.",
      larga: "Question trop longue (1000 caractères max).", pregunta: "Écris une question.",
      equipo: "Tu n'as pas accès à cette équipe.", apagado: "L'assistant est en pause. Réessaie plus tard.",
      no_configurado: "L'assistant n'est pas disponible pour le moment.", caido: "Je n'ai pas pu répondre. Réessaie dans un instant (non décomptée).",
      saturado: "Forte demande en ce moment. Réessaie dans une minute (non décomptée).", rechazo: "Je ne peux pas aider avec ça. Essaie une question sur ton équipe (non décomptée).",
      vacia: "La réponse est vide. Réessaie (non décomptée).", demo: "L'assistant n'est pas disponible dans la démo.",
      red: "Pas de connexion. Vérifie le réseau et réessaie.", sesion: "Ta session a expiré. Reconnecte-toi.",
    },
  },
  de: {
    boton: "KI-Assistent", titulo: "KI-Assistent", pro: "PRO",
    activo: "Aktiv", pocas: "Fast aufgebraucht", agotado: "Keine Fragen mehr diesen Monat", noDisp: "Gerade nicht verfügbar", pausa: "Pausiert",
    contador: "{u} von {l} Fragen diesen Monat · noch {q}", renueva: "Neue Fragen ab {f}.",
    nueva: "Neues Gespräch", borrar: "Verlauf löschen", borrarSeguro: "Alle deine Fragen löschen? Das lässt sich nicht rückgängig machen.", cerrar: "Schließen",
    placeholder: "Frag etwas zu deinem Team…", enviar: "Senden", pensando: "Denke nach…",
    aviso: "KI-Antworten auf Basis deiner Teamdaten. Prüfe sie, bevor du sie anwendest. Spielernamen verlassen CoachBase nicht.",
    vacio: "Frag mich etwas zu deinem Team. Zum Beispiel:",
    sugerencias: ["Wer hat die wenigsten Minuten gespielt?", "Wer ist in Form und wer hat lange nicht getroffen?", "Schlag eine Aufstellung für das nächste Spiel mit fairer Minutenverteilung vor", "Welches System passt am besten zu meinem Kader?", "Erstelle ein 75-Minuten-Training für 14 Spieler: Spielaufbau", "Empfiehl Abschlussübungen aus der Bibliothek"],
    aplicarAl: "In Aufstellung übernehmen", convocar: "Kader erstellen", waEntreno: "Training per WhatsApp", waAl: "Aufstellung per WhatsApp", waConv: "Kader per WhatsApp", hecho: "Erledigt",
    crear: "Im Training anlegen", enviarEq: "An das Team senden", creando: "Wird angelegt…", enviando: "Wird gesendet…",
    copiar: "Kopieren", copiado: "Kopiert",
    lockTitulo: "Der KI-Assistent ist eine PRO-Funktion",
    lockTexto: "Frag in normalen Worten nach deinem Team und erhalte Antworten mit deinen echten Daten: Minuten, Tore, Serien, Aufstellungen, Systeme und passende Trainings.",
    lockApp: "Nicht in deinem Tarif enthalten.", verPro: "PRO ansehen", entendido: "Verstanden",
    errores: {
      no_premium: "Das ist eine PRO-Funktion.", rol: "Der Assistent ist für das Trainerteam.", cuenta: "Dein Konto kann den Assistenten nicht nutzen.",
      limite: "Du hast alle Fragen für diesen Monat verbraucht.", rapido: "Etwas langsamer: warte eine Minute und frag erneut.",
      larga: "Die Frage ist zu lang (max. 1000 Zeichen).", pregunta: "Schreib eine Frage.",
      equipo: "Du hast keinen Zugriff auf dieses Team.", apagado: "Der Assistent ist pausiert. Versuch es später.",
      no_configurado: "Der Assistent ist gerade nicht verfügbar.", caido: "Ich konnte nicht antworten. Versuch es gleich noch einmal (nicht gezählt).",
      saturado: "Gerade hohe Nachfrage. Versuch es in einer Minute (nicht gezählt).", rechazo: "Dabei kann ich nicht helfen. Frag etwas zu deinem Team (nicht gezählt).",
      vacia: "Die Antwort war leer. Versuch es noch einmal (nicht gezählt).", demo: "In der Demo ist der Assistent nicht verfügbar.",
      red: "Keine Verbindung. Prüf das Netz und versuch es erneut.", sesion: "Deine Sitzung ist abgelaufen. Bitte melde dich neu an.",
    },
  },
  pt: {
    boton: "Assistente IA", titulo: "Assistente IA", pro: "PRO",
    activo: "Ativo", pocas: "Restam poucas", agotado: "Sem perguntas este mês", noDisp: "Indisponível agora", pausa: "Em pausa",
    contador: "{u} de {l} perguntas este mês · restam {q}", renueva: "Renovam-se a {f}.",
    nueva: "Nova conversa", borrar: "Apagar histórico", borrarSeguro: "Apagar todas as tuas perguntas? Não dá para desfazer.", cerrar: "Fechar",
    placeholder: "Pergunta sobre a tua equipa…", enviar: "Enviar", pensando: "A pensar…",
    aviso: "Respostas geradas por IA com os dados da tua equipa. Revê-as antes de as aplicar. Os nomes dos jogadores não saem do CoachBase.",
    vacio: "Pergunta-me sobre a tua equipa. Por exemplo:",
    sugerencias: ["Quem jogou menos minutos?", "Quem está em boa fase e quem não marca há algum tempo?", "Propõe um onze para o próximo jogo repartindo minutos", "Que sistema encaixa melhor no meu plantel?", "Cria um treino de 75 minutos para 14 jogadores: saída de bola", "Recomenda exercícios de finalização da biblioteca"],
    aplicarAl: "Aplicar na Escalação", convocar: "Criar convocatória", waEntreno: "Treino por WhatsApp", waAl: "Escalação por WhatsApp", waConv: "Convocatória por WhatsApp", hecho: "Feito",
    crear: "Criar em Treino", enviarEq: "Enviar à equipa", creando: "A criar…", enviando: "A enviar…",
    copiar: "Copiar", copiado: "Copiado",
    lockTitulo: "O assistente IA é uma função PRO",
    lockTexto: "Pergunta com palavras simples sobre a tua equipa e recebe respostas com os teus dados reais: minutos, golos, sequências, onzes, sistemas e treinos à medida.",
    lockApp: "Não incluído no teu plano.", verPro: "Ver PRO", entendido: "Entendido",
    errores: {
      no_premium: "Esta função é PRO.", rol: "O assistente é para a equipa técnica.", cuenta: "A tua conta não pode usar o assistente.",
      limite: "Usaste todas as perguntas deste mês.", rapido: "Mais devagar: espera um minuto e volta a perguntar.",
      larga: "A pergunta é demasiado longa (máximo 1000 caracteres).", pregunta: "Escreve uma pergunta.",
      equipo: "Não tens acesso a essa equipa.", apagado: "O assistente está em pausa. Tenta mais tarde.",
      no_configurado: "O assistente não está disponível agora.", caido: "Não consegui responder. Tenta de novo daqui a pouco (não contou).",
      saturado: "Muita procura agora. Tenta daqui a um minuto (não contou).", rechazo: "Não posso ajudar com isso. Pergunta algo sobre a tua equipa (não contou).",
      vacia: "A resposta veio vazia. Tenta de novo (não contou).", demo: "Na demo o assistente não está disponível.",
      red: "Sem ligação. Verifica a rede e tenta de novo.", sesion: "A tua sessão expirou. Volta a entrar.",
    },
  },
};
export const textosChat = (lang) => TXT[String(lang || "es").slice(0, 2)] || TXT.es;

/* Fecha AAAA-MM-DD → «1 de enero» en el idioma de la app. */
const fechaBonita = (iso, lang) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return "";
  const [y, m, d] = iso.split("-").map(Number);
  try { return new Date(y, m - 1, d).toLocaleDateString(lang || "es", { day: "numeric", month: "long" }); } catch { return iso; }
};
const nuevaConversacion = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ---- Markdown mínimo y seguro (sin HTML): títulos, listas, negritas y
   cursivas. Lo que no se reconoce no se pinta con asteriscos sueltos: se
   quitan, para que nunca se vean «**» o «*» en la respuesta. ---- */
const RE_MARCAS = /(\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*|__[^_\n]+?__|\*[^*\s][^*\n]*?\*|(?<![\p{L}\p{N}])_[^_\s][^_\n]*?_(?![\p{L}\p{N}]))/u;
const limpiaSueltos = (t) => t.replace(/\*{1,3}/g, "").replace(/`/g, "");
export const trozosEnLinea = (txt) => {
  const out = [];
  let resto = String(txt ?? "");
  while (resto) {
    const m = resto.match(RE_MARCAS);
    if (!m) { out.push({ t: limpiaSueltos(resto) }); break; }
    if (m.index > 0) out.push({ t: limpiaSueltos(resto.slice(0, m.index)) });
    const s = m[0];
    if (s.startsWith("***")) out.push({ t: s.slice(3, -3), b: true, i: true });
    else if (s.startsWith("**") || s.startsWith("__")) out.push({ t: limpiaSueltos(s.slice(2, -2)), b: true });
    else out.push({ t: limpiaSueltos(s.slice(1, -1)), i: true });
    resto = resto.slice(m.index + s.length);
  }
  return out.filter((x) => x.t);
};
const enLinea = (txt, k) => trozosEnLinea(txt).map((p, i) => {
  const key = `${k}-${i}`;
  if (p.b && p.i) return <strong key={key}><em>{p.t}</em></strong>;
  if (p.b) return <strong key={key}>{p.t}</strong>;
  if (p.i) return <em key={key}>{p.t}</em>;
  return <span key={key}>{p.t}</span>;
});
export function Respuesta({ texto, C }) {
  const lineas = String(texto || "").split("\n");
  const out = [];
  let lista = null;
  const cerrarLista = () => {
    if (lista) out.push(lista.tipo === "ol"
      ? <ol key={`l${out.length}`} className="list-decimal pl-5 my-1 space-y-0.5">{lista.items}</ol>
      : <ul key={`l${out.length}`} className="list-disc pl-5 my-1 space-y-0.5">{lista.items}</ul>);
    lista = null;
  };
  lineas.forEach((l, i) => {
    const t = l.trimEnd();
    /* Tablas: la fila separadora se salta y cada fila se lee como una línea. */
    if (/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(t)) return;
    const celdas = /^\s*\|.*\|\s*$/.test(t) ? t.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()).filter(Boolean) : null;
    if (celdas) { cerrarLista(); out.push(<p key={i} className="my-0.5">{enLinea(celdas.join(" · "), i)}</p>); return; }
    const h = t.match(/^#{1,4}\s+(.*)$/);
    const ul = t.match(/^\s*[-*•]\s+(.*)$/);
    const ol = t.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      const tipo = ol ? "ol" : "ul";
      if (lista && lista.tipo !== tipo) cerrarLista();
      if (!lista) lista = { tipo, items: [] };
      lista.items.push(<li key={i}>{enLinea((ul || ol)[1], i)}</li>);
      return;
    }
    cerrarLista();
    if (h) out.push(<div key={i} className="font-semibold mt-2 mb-0.5" style={{ color: C.chalk }}>{enLinea(h[1].replace(/\*\*/g, ""), i)}</div>);
    else if (t.trim() === "" || /^-{3,}$/.test(t.trim())) out.push(<div key={i} className="h-2" />);
    else out.push(<p key={i} className="my-0.5">{enLinea(t, i)}</p>);
  });
  cerrarLista();
  return <div className="text-[13.5px] leading-relaxed break-words">{out}</div>;
}

/* ---- Un entrenamiento del asistente, leído de su propia respuesta ----
   El servidor escribe las sesiones siempre con el mismo formato
   (textoEntrenamiento en netlify/lib/chat-ia.mts), así que aquí se pueden
   leer de vuelta, también las del historial, sin guardar nada aparte.
   Devuelve null si el texto no es una sesión. */
const PARTES_IA = { "calentamiento": "calentamiento", "parte principal": "principal", "vuelta a la calma": "vuelta_calma", "bloque": "principal" };
export function leerEntrenamiento(texto) {
  const lineas = String(texto || "").split("\n");
  const total = lineas.map((l) => l.match(/^\*\*Total: .* = (\d+)'\*\*\s*$/)).find(Boolean);
  if (!total) return null;
  const titulo = (lineas.find((l) => /^### /.test(l)) || "").replace(/^### /, "").trim();
  const objetivo = ((lineas.find((l) => l.startsWith("**Objetivo:**")) || "").match(/^\*\*Objetivo:\*\* (.*?)(?: · \*\*Duración|$)/) || [])[1] || "";
  const bloques = [];
  let b = null;
  for (const l of lineas) {
    const m = l.match(/^\*\*\d+\. (.+?) · (.+) \((\d+)'\)\*\*( · de la biblioteca)?\s*$/);
    if (m) {
      b = { parte: PARTES_IA[m[1].toLowerCase()] || "principal", titulo: m[2].trim(), minutos: Number(m[3]), deBiblioteca: !!m[4], organizacion: "", reglas: "", material: "", variantes: "" };
      bloques.push(b);
      continue;
    }
    const c = b && l.match(/^- (Organización|Reglas|Material|Variantes): (.*)$/);
    if (c) b[{ "Organización": "organizacion", "Reglas": "reglas", "Material": "material", "Variantes": "variantes" }[c[1]]] = c[2].trim();
    else if (b && /^\*\*Total:/.test(l)) b = null;
  }
  if (!bloques.length) return null;
  return { titulo, objetivo: objetivo.trim(), total: Number(total[1]), bloques };
}

/* ---- Una alineación del asistente, leída de su propia respuesta ----
   Mismo formato fijo (textoAlineacion en netlify/lib/chat-ia.mts):
   «### Alineación · 1-4-3-3», «**Titulares**» con «- Puesto: Nombre (dorsal)»
   y «**Banquillo**» con «- Nombre (d), Nombre (d)». */
const jugadorTxt = (t) => {
  const m = String(t || "").trim().match(/^(.*?)(?:\s*\((\d{1,3})\))?$/);
  return m && m[1] ? { nombre: m[1].trim(), dorsal: m[2] != null ? Number(m[2]) : null } : null;
};
export function leerAlineacion(texto) {
  const lineas = String(texto || "").split("\n");
  const cab = lineas.find((l) => /^### Alineación · /.test(l));
  if (!cab) return null;
  const sistema = cab.replace(/^### Alineación · /, "").trim();
  const titulares = [], banquillo = [];
  let zona = null;
  for (const l of lineas) {
    if (/^\*\*Titulares\*\*/.test(l)) { zona = "t"; continue; }
    if (/^\*\*Banquillo\*\*/.test(l)) { zona = "b"; continue; }
    if (/^\*\*/.test(l)) { zona = null; continue; }
    if (zona === "t") {
      const m = l.match(/^- ([^:(]+): (.+)$/);
      if (m) { const j = jugadorTxt(m[2]); if (j) titulares.push({ puesto: m[1].trim(), ...j }); }
    } else if (zona === "b") {
      const m = l.match(/^- (.+)$/);
      if (m) for (const x of m[1].split(/,\s*/)) { const j = jugadorTxt(x); if (j) banquillo.push(j); }
    }
  }
  if (!titulares.length) return null;
  return { sistema, titulares, banquillo };
}

const IconoIA = ({ s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16H6.5A2.5 2.5 0 0 1 4 13.5v-8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M12 6.6l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z" fill="currentColor" />
  </svg>
);

/* cbFetch: el de App.jsx (lleva el token y bloquea escrituras en la demo).
   equipo: rec del equipo activo. sesionActual: la sesión de entrenamiento
   abierta en el móvil, opcional ({ objetivo, bloques: [{ titulo, min }] }). */
export default function ChatIA({ lang = "es", C, AC, cbFetch, equipo, equipoNombre = "", ventas = true, onVerPro, sesionActual, minutosApp, acciones, oculto = false, esDemo = false }) {
  const tx = textosChat(lang);
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(null);
  const [conversacion, setConversacion] = useState(nuevaConversacion);
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  /* Lo que pasa con «Crear en Entrenamiento» / «Enviar al equipo» de cada
     respuesta: { [id]: { busy, msg, ok } }. */
  const [accion, setAccion] = useState({});
  /* Ejecuta una acción de la app sobre una respuesta (crear, aplicar,
     convocar, enviar…). `cerrar`: si sale bien se cierra el panel porque la
     app ya ha saltado a la sección donde se ha hecho. */
  const ejecutar = async (m, clave, fn, cerrar) => {
    setAccion((a) => ({ ...a, [m.id]: { busy: clave } }));
    let r = null;
    try { r = await fn(); } catch { r = { ok: false, msg: tx.errores.caido }; }
    setAccion((a) => ({ ...a, [m.id]: { busy: null, msg: r?.msg || "", ok: !!r?.ok } }));
    if (r?.ok && cerrar) setAbierto(false);
  };
  const fin = useRef(null);
  const caja = useRef(null);

  const leer = async (qs) => {
    const r = await cbFetch(`${FN}?${qs}`);
    return r.json().catch(() => null);
  };
  const cargarEstado = async () => {
    if (esDemo) { setEstado({ servicio: "activo", permitido: true, premium: false, motivo: "demo", uso: null }); return null; }
    try {
      const d = await leer(`action=estado&equipo=${encodeURIComponent(equipo || "")}`);
      if (d) setEstado(d);
      return d;
    } catch { setEstado((e) => e || { servicio: "no_configurado", permitido: true, premium: false }); return null; }
  };
  /* El estado se pide al entrar (para el puntito del botón) y al abrir. */
  useEffect(() => { cargarEstado(); }, [equipo]); // eslint-disable-line
  useEffect(() => {
    if (!abierto) return;
    (async () => {
      const d = await cargarEstado();
      if (d?.permitido && d?.premium && equipo) {
        const h = await leer(`action=historial&equipo=${encodeURIComponent(equipo)}`).catch(() => null);
        if (h?.mensajes) setMensajes(h.mensajes);
      }
    })();
    setTimeout(() => caja.current?.focus?.(), 50);
  }, [abierto, equipo]); // eslint-disable-line
  useEffect(() => { fin.current?.scrollIntoView?.({ block: "end" }); }, [mensajes, enviando, abierto]);
  useEffect(() => {
    if (!abierto) return;
    const k = (e) => { if (e.key === "Escape") setAbierto(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [abierto]);

  const uso = estado?.uso || null;
  const premium = !!estado?.premium;
  const servicio = estado?.servicio || "activo";
  const agotado = !!uso?.agotado;
  const puedePreguntar = premium && servicio === "activo" && !agotado && !enviando && !esDemo;
  const semaforo = !estado ? null
    : !premium ? { c: C.dim, t: tx.pro }
    : servicio === "apagado" ? { c: C.dim, t: tx.pausa }
    : servicio !== "activo" ? { c: C.dim, t: tx.noDisp }
    : agotado ? { c: C.red || "#E53935", t: tx.agotado }
    : uso?.aviso ? { c: C.warn || "#FFB300", t: tx.pocas }
    : { c: C.green || "#2E9E4F", t: tx.activo };

  const enviar = async (q) => {
    const pregunta = String(q ?? texto).trim();
    if (!pregunta || !puedePreguntar) return;
    if (pregunta.length > MAX) { setError(tx.errores.larga); return; }
    setError("");
    setEnviando(true);
    setTexto("");
    const temporal = { id: `t${Date.now()}`, conversacion, pregunta, respuesta: "", creado: new Date().toISOString(), pendiente: true };
    setMensajes((m) => [...m, temporal]);
    let d = null;
    try {
      const r = await cbFetch(`${FN}?action=preguntar`, {
        method: "POST", headers: { "content-type": "application/json" },
        /* Los minutos tal y como los enseña Estadísticas (incluye las
           convocatorias guardadas solo en este móvil): así el asistente
           dice lo mismo que la pantalla. */
        body: JSON.stringify({ equipo, pregunta, conversacion, idioma: lang, sesion: sesionActual || undefined, minutos: (() => { try { return minutosApp?.() || undefined; } catch { return undefined; } })() }),
      });
      d = await r.json().catch(() => null);
      if (r.status === 401) d = { ok: false, motivo: "sesion" };
      if (d?.reason === "demo") d = { ok: false, motivo: "demo" };
    } catch { d = { ok: false, motivo: "red" }; }
    if (d?.ok) {
      setMensajes((m) => m.map((x) => (x.id === temporal.id ? { ...x, id: d.id ?? x.id, respuesta: d.respuesta, creado: d.creado || x.creado, pendiente: false } : x)));
    } else {
      setMensajes((m) => m.filter((x) => x.id !== temporal.id));
      setTexto(pregunta);
      setError(tx.errores[d?.motivo] || tx.errores.caido);
    }
    if (d?.uso) setEstado((e) => ({ ...(e || {}), uso: d.uso }));
    if (d?.servicio) setEstado((e) => ({ ...(e || {}), servicio: d.servicio }));
    setEnviando(false);
    setTimeout(() => caja.current?.focus?.(), 30);
  };

  const borrarTodo = async () => {
    setConfirmarBorrar(false);
    await cbFetch(`${FN}?action=borrar`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => null);
    setMensajes([]);
    setConversacion(nuevaConversacion());
  };
  const copiar = async (m) => {
    try { await navigator.clipboard.writeText(m.respuesta); setCopiado(m.id); setTimeout(() => setCopiado(null), 1500); } catch { /* sin portapapeles */ }
  };

  /* Separador entre conversaciones del historial. */
  const conCortes = useMemo(() => mensajes.map((m, i) => ({ m, corte: i > 0 && mensajes[i - 1].conversacion !== m.conversacion })), [mensajes]);

  /* Los botones de cada respuesta: lo que la app puede hacer con ella. */
  const Acciones = ({ m }) => {
    if (!acciones) return null;
    const e = acciones.entreno ? leerEntrenamiento(m.respuesta) : null;
    const al = !e && acciones.alineacion ? leerAlineacion(m.respuesta) : null;
    if (!e && !al) return null;
    const st = accion[m.id] || {};
    const btn = "text-[12px] px-2.5 py-1.5 rounded-lg disabled:opacity-50";
    const prim = { background: AC, color: C.sobre || "#fff" };
    const sec = { border: `1px solid ${C.line}`, color: C.chalk };
    const wa = { background: "#25D366", color: "#fff" };
    const enlace = (texto, clave, alPulsar) => (
      <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer"
        onClick={() => ejecutar(m, clave, alPulsar, false)} className={`${btn} font-semibold inline-block`} style={wa}>
        💬 {tx[clave]}
      </a>
    );
    return (
      <div className="mt-2 pt-2 border-t space-y-1.5" style={{ borderColor: C.line }}>
        <div className="flex flex-wrap gap-1.5">
          {e && (
            <>
              <button onClick={() => ejecutar(m, "crear", () => acciones.entreno.crear(e, { pregunta: m.pregunta }), true)} disabled={!!st.busy} className={`${btn} font-semibold`} style={prim}>
                {st.busy === "crear" ? tx.creando : `🏋️ ${tx.crear}`}
              </button>
              <button onClick={() => ejecutar(m, "enviar", () => acciones.entreno.crear(e, { pregunta: m.pregunta, enviar: true }), false)} disabled={!!st.busy} className={btn} style={sec}>
                {st.busy === "enviar" ? tx.enviando : `📤 ${tx.enviarEq}`}
              </button>
              {enlace(acciones.entreno.whatsapp(e, m.pregunta), "waEntreno", () => acciones.entreno.crear(e, { pregunta: m.pregunta, quedarse: true }))}
            </>
          )}
          {al && (
            <>
              {acciones.alineacion.aplicar && (
                <button onClick={() => ejecutar(m, "aplicarAl", () => acciones.alineacion.aplicar(al), true)} disabled={!!st.busy} className={`${btn} font-semibold`} style={prim}>
                  📋 {tx.aplicarAl}
                </button>
              )}
              {acciones.alineacion.convocar && (
                <button onClick={() => ejecutar(m, "convocar", () => acciones.alineacion.convocar(al), true)} disabled={!!st.busy} className={btn} style={sec}>
                  ✅ {tx.convocar}
                </button>
              )}
              {acciones.alineacion.aplicar && enlace(acciones.alineacion.whatsappAlineacion(al), "waAl", () => acciones.alineacion.aplicar(al, { quedarse: true }))}
              {acciones.alineacion.convocar && enlace(acciones.alineacion.whatsappConvocatoria(al), "waConv", () => acciones.alineacion.convocar(al, { quedarse: true, enviada: true }))}
            </>
          )}
        </div>
        {st.msg && <div className="text-[11.5px]" role="status" style={{ color: st.ok ? (C.green || "#2E9E4F") : (C.red || "#E53935") }}>{st.msg}</div>}
      </div>
    );
  };

  if (oculto) return null;
  const punto = semaforo && premium && (agotado || uso?.aviso || servicio !== "activo") ? semaforo.c : null;

  const boton = (
    <button onClick={() => setAbierto((v) => !v)} aria-label={tx.boton} aria-expanded={abierto} title={tx.boton}
      className="cb-chat-ia-boton fixed z-[45] w-12 h-12 rounded-full flex items-center justify-center shadow-xl"
      style={{ background: AC, color: C.sobre || "#fff", right: 14, bottom: "calc(env(safe-area-inset-bottom, 0px) + var(--admob-alto, 0px) + var(--cb-chat-abajo, 136px))" }}>
      <IconoIA />
      {estado && !premium && (
        <span className="absolute -top-1 -right-1 text-[9px] font-bold px-1 rounded" style={{ background: C.panel, color: AC, border: `1px solid ${AC}` }}>{tx.pro}</span>
      )}
      {punto && <span className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full border-2" style={{ background: punto, borderColor: C.panel }} />}
    </button>
  );

  const panel = abierto && (
    <div className="fixed inset-0 z-[65] flex items-end sm:items-end sm:justify-end sm:p-5" role="dialog" aria-modal="true" aria-label={tx.titulo}
      style={{ background: "rgba(0,0,0,.45)" }} onClick={() => setAbierto(false)}>
      <div className="w-full sm:w-[420px] h-[88vh] sm:h-[min(78vh,720px)] flex flex-col rounded-t-2xl sm:rounded-2xl border overflow-hidden shadow-2xl"
        style={{ background: C.panel, borderColor: C.line, paddingBottom: "env(safe-area-inset-bottom, 0px)" }} onClick={(e) => e.stopPropagation()}>
        {/* Cabecera: título, equipo, estado y cupo */}
        <div className="px-4 pt-3 pb-2 border-b" style={{ borderColor: C.line }}>
          <div className="flex items-center gap-2">
            <span style={{ color: AC }}><IconoIA s={20} /></span>
            <div className="min-w-0 flex-1">
              <div className="font-display uppercase tracking-wide text-sm leading-tight" style={{ color: C.chalk }}>{tx.titulo} <span className="text-[10px] px-1 rounded align-middle" style={{ color: AC, border: `1px solid ${AC}` }}>{tx.pro}</span></div>
              {equipoNombre && <div className="text-[11px] truncate" style={{ color: C.dim }}>{equipoNombre}</div>}
            </div>
            {semaforo && (
              <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border whitespace-nowrap" style={{ borderColor: C.line, color: C.chalk }}>
                <span className="w-2 h-2 rounded-full" style={{ background: semaforo.c }} />{semaforo.t}
              </span>
            )}
            <button onClick={() => setAbierto(false)} aria-label={tx.cerrar} className="text-lg leading-none px-1" style={{ color: C.dim }}>✕</button>
          </div>
          {premium && uso && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-[11px]" style={{ color: C.dim }}>
                <span>{tx.contador.replace("{u}", uso.usadas).replace("{l}", uso.limite).replace("{q}", uso.quedan)}</span>
              </div>
              <div className="h-1 rounded-full mt-1 overflow-hidden" style={{ background: C.line }}>
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (uso.usadas / Math.max(1, uso.limite)) * 100)}%`, background: semaforo?.c || AC }} />
              </div>
              {(agotado || uso.aviso) && <div className="text-[11px] mt-1" style={{ color: semaforo?.c }}>{tx.renueva.replace("{f}", fechaBonita(uso.renueva, lang))}</div>}
            </div>
          )}
        </div>

        {/* Cuerpo */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ color: C.chalk }}>
          {!estado ? (
            <div className="text-sm" style={{ color: C.dim }}>…</div>
          ) : !estado.permitido ? (
            <div className="text-sm" style={{ color: C.dim }}>{tx.errores[estado.motivo] || tx.errores.rol}</div>
          ) : !premium ? (
            <div className="space-y-3">
              <div className="font-display uppercase tracking-wide" style={{ color: AC }}>★ {estado.motivo === "demo" ? tx.errores.demo : tx.lockTitulo}</div>
              <p className="text-sm">{tx.lockTexto}</p>
              <ul className="text-[13px] space-y-1" style={{ color: C.dim }}>
                {tx.sugerencias.slice(0, 4).map((s) => <li key={s}>· {s}</li>)}
              </ul>
              {estado.motivo !== "demo" && (ventas ? (
                <button onClick={() => { setAbierto(false); onVerPro?.(); }} className="w-full py-2.5 rounded-lg font-display uppercase tracking-wide font-semibold" style={{ background: AC, color: C.sobre || "#fff" }}>{tx.verPro}</button>
              ) : (
                <div className="text-[13px] py-2 px-3 rounded-lg border" style={{ borderColor: C.line, color: C.chalk }}>{tx.lockApp}</div>
              ))}
            </div>
          ) : (
            <>
              {!mensajes.length && (
                <div className="space-y-2">
                  <div className="text-sm" style={{ color: C.dim }}>{tx.vacio}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {tx.sugerencias.map((s) => (
                      <button key={s} disabled={!puedePreguntar} onClick={() => enviar(s)}
                        className="text-left text-[12.5px] px-2.5 py-1.5 rounded-lg border disabled:opacity-50" style={{ borderColor: C.line, color: C.chalk, background: C.panel2 }}>{s}</button>
                    ))}
                  </div>
                </div>
              )}
              {conCortes.map(({ m, corte }) => (
                <div key={m.id} className="space-y-2">
                  {corte && <div className="border-t pt-1 text-[10px] uppercase tracking-wide text-center" style={{ borderColor: C.line, color: C.dim }}>· · ·</div>}
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm px-3 py-2 text-[13.5px] whitespace-pre-wrap break-words" style={{ background: AC, color: C.sobre || "#fff" }}>{m.pregunta}</div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-[92%] rounded-2xl rounded-bl-sm px-3 py-2 border" style={{ borderColor: C.line, background: C.panel2 }}>
                      {m.pendiente ? <span className="text-sm" style={{ color: C.dim }}>{tx.pensando}</span> : <Respuesta texto={m.respuesta} C={C} />}
                      {!m.pendiente && <Acciones m={m} />}
                      {!m.pendiente && (
                        <div className="flex justify-end mt-1">
                          <button onClick={() => copiar(m)} className="text-[11px] px-1.5 py-0.5 rounded" style={{ color: C.dim }}>{copiado === m.id ? `✓ ${tx.copiado}` : tx.copiar}</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={fin} />
            </>
          )}
        </div>

        {/* Pie: error, caja de texto y aviso */}
        {premium && estado?.permitido && (
          <div className="border-t px-3 pt-2 pb-2" style={{ borderColor: C.line }}>
            {error && <div className="text-[12px] mb-1.5" role="alert" style={{ color: C.red || "#E53935" }}>{error}</div>}
            {confirmarBorrar ? (
              <div className="flex items-center gap-2 mb-2 text-[12px]">
                <span className="flex-1" style={{ color: C.chalk }}>{tx.borrarSeguro}</span>
                <button onClick={borrarTodo} className="px-2 py-1 rounded border" style={{ borderColor: C.red || "#E53935", color: C.red || "#E53935" }}>{tx.borrar}</button>
                <button onClick={() => setConfirmarBorrar(false)} className="px-2 py-1 rounded border" style={{ borderColor: C.line, color: C.dim }}>✕</button>
              </div>
            ) : (
              <div className="flex gap-3 mb-1.5 text-[11px]">
                <button onClick={() => { setConversacion(nuevaConversacion()); setError(""); }} style={{ color: AC }}>+ {tx.nueva}</button>
                {mensajes.length > 0 && <button onClick={() => setConfirmarBorrar(true)} style={{ color: C.dim }}>{tx.borrar}</button>}
              </div>
            )}
            <div className="flex items-end gap-2">
              <textarea ref={caja} value={texto} onChange={(e) => setTexto(e.target.value.slice(0, MAX))} rows={2}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent?.isComposing) { e.preventDefault(); enviar(); } }}
                placeholder={tx.placeholder} disabled={!puedePreguntar && !enviando} aria-label={tx.placeholder}
                className="flex-1 resize-none rounded-lg border px-3 py-2 text-[14px] outline-none disabled:opacity-50"
                style={{ borderColor: C.line, background: C.bg, color: C.chalk, maxHeight: 140 }} />
              <button onClick={() => enviar()} disabled={!puedePreguntar || !texto.trim()} aria-label={tx.enviar}
                className="h-10 px-3 rounded-lg font-display uppercase tracking-wide text-sm font-semibold disabled:opacity-40" style={{ background: AC, color: C.sobre || "#fff" }}>
                {enviando ? "…" : "➤"}
              </button>
            </div>
            <div className="flex justify-between mt-1 text-[10px]" style={{ color: C.dim }}>
              <span>{tx.aviso}</span>
              {texto.length > MAX * 0.8 && <span className="ml-2 tabular-nums">{texto.length}/{MAX}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(<>{boton}{panel}</>, document.body);
}
