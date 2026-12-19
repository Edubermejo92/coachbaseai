const textos = {
  es:["Acciones rápidas","Añadir jugador","Nuevo entreno","Registrar lesión","Pasar lista","Añadir club","Eliminar jugador","Buscar por nombre o dorsal","Abrir planificador","Ya hay una sesión abierta. Puedes continuarla o empezar otra. Si empiezas otra, se perderán los cambios sin guardar.","Continuar sesión","Ver plan del club","Sin plan PRO de club","PRO de club activo","PRO de club en prueba","Plan sin confirmar","Guardado en este dispositivo","No hay jugadores disponibles","¿Empezar un entrenamiento nuevo y descartar los cambios sin guardar?","Pendiente de sincronizar","Jugador eliminado","Selecciona un jugador","Acceso PRO especial"],
  en:["Quick actions","Add player","New training session","Record injury","Take attendance","Add club","Delete player","Search by name or number","Open planner","A session is open. Continue it or start a new one. Starting over discards unsaved changes.","Continue session","Check club plan","No club PRO plan","Club PRO active","Club PRO trial","Plan unconfirmed","Saved on this device","No players available","Start a new session and discard unsaved changes?","Waiting to sync","Player deleted","Select a player","Special PRO access"],
  fr:["Actions rapides","Ajouter un joueur","Nouvel entraînement","Signaler une blessure","Faire l’appel","Ajouter un club","Supprimer un joueur","Rechercher par nom ou numéro","Ouvrir le planificateur","Une séance est ouverte. En démarrer une autre supprime les modifications non enregistrées.","Reprendre la séance","Consulter l’offre du club","Sans offre PRO club","PRO club actif","Essai PRO club","Offre non confirmée","Enregistré sur cet appareil","Aucun joueur disponible","Démarrer une nouvelle séance et abandonner les modifications non enregistrées ?","Synchronisation en attente","Joueur supprimé","Choisir un joueur","Accès PRO spécial"],
  de:["Schnellaktionen","Spieler hinzufügen","Neues Training","Verletzung erfassen","Anwesenheit prüfen","Verein hinzufügen","Spieler löschen","Name oder Rückennummer suchen","Planer öffnen","Eine Einheit ist geöffnet. Beim Start einer neuen Einheit gehen ungespeicherte Änderungen verloren.","Einheit fortsetzen","Vereinstarif prüfen","Kein Vereins-PRO","Vereins-PRO aktiv","Vereins-PRO in Probezeit","Tarif nicht bestätigt","Auf diesem Gerät gespeichert","Keine Spieler verfügbar","Neue Einheit starten und ungespeicherte Änderungen verwerfen?","Synchronisierung ausstehend","Spieler gelöscht","Spieler auswählen","PRO-Sonderzugang"],
  pt:["Ações rápidas","Adicionar jogador","Novo treino","Registar lesão","Marcar presenças","Adicionar clube","Eliminar jogador","Pesquisar por nome ou número","Abrir planeador","Há uma sessão aberta. Iniciar outra elimina as alterações não guardadas.","Continuar sessão","Ver plano do clube","Sem plano PRO de clube","PRO de clube ativo","PRO de clube em teste","Plano por confirmar","Guardado neste dispositivo","Nenhum jogador disponível","Começar um treino novo e descartar as alterações não guardadas?","A aguardar sincronização","Jogador eliminado","Escolher jogador","Acesso PRO especial"]
};
export function etiquetasRapidas(lang) {
  const [titulo,alta,entreno,lesion,lista,club,baja,buscar,planificar,aviso,continuar,consultar,sin,pro,prueba,desconocido,local,vacio,descartar,cola,eliminado,elegir,especial] = textos[lang] || textos.es;
  return {titulo,alta,entreno,lesion,lista,club,baja,buscar,planificar,aviso,continuar,consultar,sin,pro,prueba,desconocido,local,vacio,descartar,cola,eliminado,elegir,especial};
}

export function accionesDisponibles({session, visibles, can, bloqueada, propuesta, limite, total}) {
  if (!session || session.pendingApproval || session.email === "demo" || ["jugador","familia"].includes(session.role)) return [];
  const acciones = [];
  function incluir(id, destino, permiso, icono, extraPro = false) {
    if (visibles.includes(destino) && can(permiso)) acciones.push({id,destino,icono,pro:bloqueada(destino) || extraPro});
  }
  if (session.team?.id || session.team?.rec) {
    incluir("alta","jugadores","editSquad","jugadores",limite !== 99 && total >= limite);
    incluir("entreno","entrenamiento","editTraining","entrenamiento");
    incluir("lesion","lesiones","editSquad","lesion");
    incluir("lista","asistencia","editSquad","asistencia");
  }
  if (session.role === "master") incluir("club","equipos","master","equipos");
  if (!propuesta && acciones.some(a=>a.id==="alta")) incluir("baja","jugadores","editSquad","jugadores");
  return acciones;
}
