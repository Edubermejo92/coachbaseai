const textos = {
  es: ["Eliminar entrenamiento", "Eliminar borrador", "¿Eliminar esta sesión del equipo? Desaparecerá de Inicio. Se conservarán la asistencia y las plantillas. Esta acción no se puede deshacer.", "¿Eliminar el borrador de este dispositivo? No se borrarán las sesiones publicadas.", "No se pudo eliminar el entrenamiento. Comprueba la conexión y vuelve a intentarlo.", "Eliminando…", "Entrenamiento eliminado", "Borrador eliminado"],
  en: ["Delete training session", "Delete draft", "Delete this team session? It will disappear from Home. Attendance and templates will be kept. This cannot be undone.", "Delete the draft on this device? Published sessions will be kept.", "Could not delete the session. Check your connection and try again.", "Deleting…", "Session deleted", "Draft deleted"],
  fr: ["Supprimer la séance", "Supprimer le brouillon", "Supprimer cette séance de l’équipe ? Elle disparaîtra de l’accueil. Les présences et les modèles seront conservés. Cette action est irréversible.", "Supprimer le brouillon sur cet appareil ? Les séances publiées seront conservées.", "Suppression impossible. Vérifiez la connexion et réessayez.", "Suppression…", "Séance supprimée", "Brouillon supprimé"],
  de: ["Training löschen", "Entwurf löschen", "Dieses Training für das Team löschen? Es verschwindet von der Startseite. Anwesenheit und Vorlagen bleiben erhalten. Dies kann nicht rückgängig gemacht werden.", "Den Entwurf auf diesem Gerät löschen? Veröffentlichte Einheiten bleiben erhalten.", "Löschen fehlgeschlagen. Prüfe die Verbindung und versuche es erneut.", "Wird gelöscht…", "Training gelöscht", "Entwurf gelöscht"],
  pt: ["Eliminar treino", "Eliminar rascunho", "Eliminar esta sessão da equipa? Desaparecerá do início. As presenças e os modelos serão mantidos. Esta ação é irreversível.", "Eliminar o rascunho deste dispositivo? As sessões publicadas serão mantidas.", "Não foi possível eliminar o treino. Verifica a ligação e tenta novamente.", "A eliminar…", "Treino eliminado", "Rascunho eliminado"],
};

export function textosEliminar(lang) {
  const [sesion, borrador, confirmar, confirmarBorrador, fallo, pendiente, eliminado, descartado] = textos[lang] || textos.es;
  return { sesion, borrador, confirmar, confirmarBorrador, fallo, pendiente, eliminado, descartado };
}

// Antes de guardar el identificador de publicación, el editor conservaba
// una copia local. Nunca basta con que coincida el día para descartarla.
export function mismaSesion(pub, meta, blocks) {
  if (meta.pubRec) return pub.rec === meta.pubRec;
  if (!blocks.length || pub.fecha !== meta.fecha || pub.hora !== meta.hora ||
      (pub.objetivo || "") !== (meta.objetivo || "")) return false;
  try {
    const contenido = lista => JSON.stringify(lista.map(({id, ...datos}) => datos));
    return contenido(blocks) === contenido(JSON.parse(pub.bloques));
  } catch { return false; }
}
