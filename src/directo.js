const textos = {
  es: ["Sin actualizar", "Actualizando…", "Marcador enviado", "Pendiente de envío", "El enlace sigue activo. Vuelve a intentar desactivarlo.", "Cualquiera con el enlace puede ver el marcador, los goles, los cambios y las tarjetas. El enlace se reutiliza para el siguiente partido.", "Activa las fotos solo si tienes autorización para compartirlas.", "Reloj parado", "No se pudo enviar el marcador", "Reintentar"],
  en: ["Not updating", "Updating…", "Score sent", "Waiting to send", "The link is still active. Try disabling it again.", "Anyone with the link can see the score, goals, substitutions and cards. This link is reused for the next match.", "Only enable photos if you have permission to share them.", "Clock paused", "Could not send the score", "Retry"],
  fr: ["Mise à jour interrompue", "Mise à jour…", "Score envoyé", "En attente d’envoi", "Le lien reste actif. Réessayez de le désactiver.", "Toute personne ayant le lien peut voir le score, les buts, les changements et les cartons. Le même lien servira au prochain match.", "Activez les photos uniquement avec l’autorisation de les partager.", "Chrono arrêté", "Échec de l’envoi du score", "Réessayer"],
  de: ["Keine Aktualisierung", "Aktualisierung…", "Spielstand gesendet", "Versand ausstehend", "Der Link ist noch aktiv. Bitte erneut deaktivieren.", "Alle mit dem Link sehen Spielstand, Tore, Wechsel und Karten. Derselbe Link gilt für das nächste Spiel.", "Fotos nur mit Erlaubnis zur Veröffentlichung aktivieren.", "Uhr angehalten", "Spielstand nicht gesendet", "Erneut versuchen"],
  pt: ["Sem atualização", "A atualizar…", "Resultado enviado", "Envio pendente", "O link continua ativo. Tenta desativá-lo novamente.", "Quem tiver o link pode ver o resultado, os golos, as substituições e os cartões. O link será reutilizado no próximo jogo.", "Ativa as fotos apenas com autorização para as partilhar.", "Relógio parado", "Não foi possível enviar o resultado", "Tentar de novo"],
};
export function textoDirecto(lang) {
  const [sinDatos, enviando, ok, cola, baja, publico, fotos, pausa, error, reintentar] = textos[lang] || textos.es;
  const [finPrimera, segunda, finalizar, reanudar, confirmarFin, asistencia] = controles[lang] || controles.es;
  return { finPrimera, segunda, finalizar, reanudar, confirmarFin, asistencia, sinDatos, enviando, ok, cola, baja, publico, fotos, pausa, error, reintentar };
}

const controles = {
  es: ["Finalizar primera parte","Empezar segunda parte","Finalizar retransmisión","Reanudar retransmisión","¿Finalizar la retransmisión? Se detendrá el reloj y las familias verán el resultado final. El enlace seguirá disponible.","Asistencia"],
  en: ["End first half","Start second half","End broadcast","Resume broadcast","End the broadcast? The clock will stop and families will see the final score. The link will stay available.","Assist"],
  fr: ["Terminer la première mi-temps","Démarrer la seconde mi-temps","Terminer le direct","Reprendre le direct","Terminer le direct ? Le chrono s’arrêtera et les familles verront le score final. Le lien restera disponible.","Passe décisive"],
  de: ["Erste Halbzeit beenden","Zweite Halbzeit starten","Übertragung beenden","Übertragung fortsetzen","Übertragung beenden? Die Uhr stoppt und die Familien sehen den Endstand. Der Link bleibt verfügbar.","Vorlage"],
  pt: ["Terminar a primeira parte","Iniciar a segunda parte","Terminar transmissão","Retomar transmissão","Terminar a transmissão? O relógio vai parar e as famílias verão o resultado final. O link continuará disponível.","Assistência"],
};

// El id numérico depende del orden de la plantilla. Para actas antiguas,
// solo recuperar la marca si el nombre y el dorsal identifican a una persona.
export function marcasDelPartido(events, players) {
  const porJugador = new Map();
  function sumar(tipo, rec, nombre, dorsal) {
    const lista = players.filter(p => rec ? p.rec === rec :
      p.n === nombre && dorsal != null && String(p.d) === String(dorsal));
    if (lista.length !== 1) return;
    const id = lista[0].id;
    if (!porJugador.has(id)) porJugador.set(id, new Map());
    const marcas = porJugador.get(id);
    marcas.set(tipo, (marcas.get(tipo) || 0) + 1);
  }
  for (const e of events) {
    if (e.staff) continue;
    if (e.type === "gol") {
      sumar("gol", e.jugadorRec, e.player, e.dorsal);
      if (e.asist) sumar("asist", e.asistRec, e.asist, e.asistDorsal);
    } else if (e.type === "tarjeta") {
      sumar(e.card || "amarilla", e.jugadorRec, e.player, e.dorsal);
    }
  }
  return porJugador;
}
