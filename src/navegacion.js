/* Las claves de pantalla siguen siendo las del servidor y los enlaces de avisos.
   Los grupos solo organizan las que puede ver cada cuenta. */
const GRUPOS = [
  { id: "equipo", icono: "usuarios", tabs: ["jugadores", "lesiones", "asistencia", "disciplina", "normativa", "equipo"] },
  { id: "entreno", icono: "entrenamiento", tabs: ["entrenamiento", "ejercicios", "pizarra", "temporada"] },
  { id: "partido", icono: "partido", tabs: ["convocatoria", "alineacion", "partido", "estadisticas"] },
  { id: "mas", icono: "mas", tabs: ["calendario", "liga", "parte", "usuarios", "master", "equipos", "material", "premium"] },
];

export function crearNavegacion(visibles, orden) {
  const portada = visibles.includes("mihijo") ? "mihijo" : visibles.includes("inicio") ? "inicio" : null;
  const pendientes = new Set(visibles);
  pendientes.delete(portada);
  const grupos = GRUPOS.map(({ id, icono, tabs }) => ({
    id, icono, tabs: tabs.filter((k) => pendientes.delete(k)),
  })).filter((g) => g.id === "mas" || g.tabs.length);
  const mas = grupos.at(-1);
  // Un destino nuevo habilitado por el club siempre debe poder encontrarse.
  mas.tabs.push(...pendientes);

  const directos = portada ? [portada] : [];
  const sugeridos = [...directos, "pizarra", "entrenamiento", "partido", ...visibles];
  const elegidos = Array.isArray(orden) ? orden.filter((k) => visibles.includes(k)) : [];
  const opciones = [...new Set([...elegidos, ...sugeridos])].filter((k) => visibles.includes(k));
  // Conservar los accesos fijados en Mi cuenta. Más recoge el resto sin duplicarlos.
  const personalizado = elegidos.length > 0 && opciones.length > 1;
  const fijos = personalizado ? opciones.slice(0, 4) : directos;
  const secundarios = personalizado
    ? grupos.map((g) => ({ ...g, tabs: g.tabs.filter((k) => !fijos.includes(k)) })).filter((g) => g.tabs.length)
    : [];
  return { portada, grupos, opciones, personalizado, fijos, secundarios };
}

const TEXTOS = {
  es: ["Equipo", "Entreno", "Partido", "Más", "Accesos del móvil", "Fijar mis accesos", "Restablecer", "Los cuatro primeros sustituyen a los grupos en la barra inferior. El resto sigue en «Más».", "Subir", "Bajar", "Web del equipo", "Cómo llegar", "Deshacer", "Rehacer"],
  en: ["Team", "Training", "Match", "More", "Mobile shortcuts", "Pin shortcuts", "Reset", "The first four replace the groups in the bottom bar. The rest stay under More.", "Move up", "Move down", "Team website", "Directions", "Undo", "Redo"],
  fr: ["Équipe", "Séances", "Match", "Plus", "Raccourcis mobiles", "Épingler mes raccourcis", "Réinitialiser", "Les quatre premiers remplacent les groupes dans la barre du bas. Les autres restent dans Plus.", "Monter", "Descendre", "Site de l’équipe", "Itinéraire", "Annuler", "Rétablir"],
  de: ["Team", "Training", "Spiel", "Mehr", "Mobile Schnellzugriffe", "Zugriffe anheften", "Zurücksetzen", "Die ersten vier ersetzen die Gruppen in der unteren Leiste. Die übrigen bleiben unter Mehr.", "Nach oben", "Nach unten", "Teamwebsite", "Anfahrt", "Rückgängig", "Wiederholen"],
  pt: ["Equipa", "Treino", "Jogo", "Mais", "Atalhos no telemóvel", "Fixar atalhos", "Repor", "Os quatro primeiros substituem os grupos na barra inferior. Os outros ficam em Mais.", "Subir", "Descer", "Site da equipa", "Como chegar", "Desfazer", "Refazer"],
};
export function textosNavegacion(lang) {
  const [equipo, entreno, partido, mas, titulo, fijar, reset, ayuda, subir, bajar, web, mapa, deshacer, rehacer] = TEXTOS[lang] || TEXTOS.es;
  return { equipo, entreno, partido, mas, titulo, fijar, reset, ayuda, subir, bajar, web, mapa, deshacer, rehacer };
}

const limite = 20;
const valido = orden => orden === null || (Array.isArray(orden) && orden.every(k => typeof k === "string"));

export function leerHistorial(clave) {
  let actual = null;
  try {
    const orden = JSON.parse(localStorage.getItem(clave));
    if (valido(orden)) actual = orden;
    const h = JSON.parse(localStorage.getItem(clave + "_historial"));
    // Una versión anterior puede haber cambiado la preferencia por separado.
    if (h && JSON.stringify(h.actual) === JSON.stringify(actual) &&
        [h.antes, h.despues].every(a => Array.isArray(a) && a.length <= limite && a.every(valido))) return h;
  } catch { /* El menú también funciona sin almacenamiento local. */ }
  return { antes: [], actual, despues: [] };
}

export function editarAccesos(h, accion, orden) {
  const { antes, actual, despues } = h;
  if (accion === "deshacer") return !antes.length ? h : {
    antes: antes.slice(0, -1), actual: antes.at(-1), despues: [actual, ...despues],
  };
  if (accion === "rehacer") return !despues.length ? h : {
    antes: [...antes, actual], actual: despues[0], despues: despues.slice(1),
  };
  if (accion !== "fijar" || !valido(orden)) return h;
  return { antes: [...antes, actual].slice(-limite), actual: orden, despues: [] };
}
