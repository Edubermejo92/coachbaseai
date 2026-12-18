// Lista explícita de campos. No se serializan la sesión, la plantilla ni el almacenamiento.
export const textosPdf = {
  es: {
    title:"Mis datos", download:"Descargar mis datos en PDF", busy:"Preparando PDF…", error:"No se pudo crear el PDF. Comprueba la conexión e inténtalo de nuevo.",
    info:"Tu perfil y las preferencias de este dispositivo.", add:"Incluir", and:"y", personal:"Incluir ficha, partidos y asistencia", linked:"Ficha vinculada", attendance:"Asistencia", matches:"Partidos", training:"Entrenamientos", calendar:"Calendario",
    prefs:"Preferencias del dispositivo", language:"Idioma", theme:"Tema", dark:"Oscuro", light:"Claro", alerts:"Avisos", yes:"Sí", no:"No", shortcuts:"Accesos del móvil", roles:"Funciones", plan:"Plan", free:"Gratis", private:"Uso personal", empty:"Sin registros", assists:"Asist.", player:"Jugador", email:"Correo electrónico", none:"No hay ficha vinculada."
  },
  en: {
    title:"My data", download:"Download my data as PDF", busy:"Preparing PDF…", error:"Could not create the PDF. Check your connection and try again.",
    info:"Your profile and preferences on this device.", add:"Include", and:"and", personal:"Include player profile, matches and attendance", linked:"Linked player profile", attendance:"Attendance", matches:"Matches", training:"Training sessions", calendar:"Calendar",
    prefs:"Device preferences", language:"Language", theme:"Theme", dark:"Dark", light:"Light", alerts:"Notifications", yes:"Yes", no:"No", shortcuts:"Mobile shortcuts", roles:"Roles", plan:"Plan", free:"Free", private:"Personal use", empty:"No records", assists:"Assists", player:"Player", email:"Email", none:"No linked player profile."
  },
  fr: {
    title:"Mes données", download:"Télécharger mes données en PDF", busy:"Préparation du PDF…", error:"Création du PDF impossible. Vérifiez la connexion et réessayez.",
    info:"Votre profil et les préférences de cet appareil.", add:"Inclure", and:"et", personal:"Inclure la fiche, les matchs et les présences", linked:"Fiche associée", attendance:"Présences", matches:"Matchs", training:"Entraînements", calendar:"Calendrier",
    prefs:"Préférences de l’appareil", language:"Langue", theme:"Thème", dark:"Sombre", light:"Clair", alerts:"Notifications", yes:"Oui", no:"Non", shortcuts:"Raccourcis mobiles", roles:"Rôles", plan:"Offre", free:"Gratuit", private:"Usage personnel", empty:"Aucune donnée", assists:"Passes D.", player:"Joueur", email:"E-mail", none:"Aucune fiche associée."
  },
  de: {
    title:"Meine Daten", download:"Meine Daten als PDF herunterladen", busy:"PDF wird erstellt…", error:"PDF konnte nicht erstellt werden. Prüfe die Verbindung und versuche es erneut.",
    info:"Dein Profil und die Einstellungen dieses Geräts.", add:"Hinzufügen", and:"und", personal:"Spielerprofil, Spiele und Anwesenheit hinzufügen", linked:"Verknüpftes Spielerprofil", attendance:"Anwesenheit", matches:"Spiele", training:"Trainingseinheiten", calendar:"Kalender",
    prefs:"Geräteeinstellungen", language:"Sprache", theme:"Design", dark:"Dunkel", light:"Hell", alerts:"Benachrichtigungen", yes:"Ja", no:"Nein", shortcuts:"Mobile Schnellzugriffe", roles:"Rollen", plan:"Tarif", free:"Kostenlos", private:"Persönlicher Gebrauch", empty:"Keine Einträge", assists:"Vorlagen", player:"Spieler", email:"E-Mail", none:"Kein Spielerprofil verknüpft."
  },
  pt: {
    title:"Os meus dados", download:"Transferir os meus dados em PDF", busy:"A preparar o PDF…", error:"Não foi possível gerar o PDF. Verifica a ligação e tenta novamente.",
    info:"O teu perfil e as preferências deste dispositivo.", add:"Incluir", and:"e", personal:"Incluir ficha, jogos e presenças", linked:"Ficha associada", attendance:"Presenças", matches:"Jogos", training:"Treinos", calendar:"Calendário",
    prefs:"Preferências do dispositivo", language:"Idioma", theme:"Tema", dark:"Escuro", light:"Claro", alerts:"Notificações", yes:"Sim", no:"Não", shortcuts:"Atalhos no telemóvel", roles:"Funções", plan:"Plano", free:"Grátis", private:"Uso pessoal", empty:"Sem registos", assists:"Assist.", player:"Jogador", email:"E-mail", none:"Não existe ficha associada."
  }
};

export function etiquetaPdf(lang, opciones) {
  const x = textosPdf[lang];
  if (opciones.includes("linked")) return x.personal;
  if (lang === "de") return opciones.map(k=>x[k]).join(" und ") + " hinzufügen";
  return x.add + " " + opciones.map(k=>x[k].toLocaleLowerCase(lang)).join(" " + x.and + " ");
}

export function opcionesPdf(s, visibles) {
  if (s.email === "demo" || s.sinServidor || s.pendingApproval) return [];
  if (["familia","jugador"].includes(s.role)) return ["linked"];
  if (!s.team?.rec || !["entrenador","segundo","delegado","director","club","master"].includes(s.role)) return [];
  return [visibles.includes("calendario") && "calendar", visibles.includes("entrenamiento") && "training"].filter(Boolean);
}

const valor = v => typeof v === "string" ? v.normalize().replace(/[\x00-\x1f\x7f]/g," ").trim() : Number.isFinite(v) ? String(v) : "";
const inicial = nombre => {
  const [n, a] = valor(nombre).split(/\s+/);
  return a ? n + " " + Array.from(a)[0] + "." : n;
};
const marcador = (a,b) => [a,b].every(v => /^\d+$/.test(valor(v))) ? a + " – " + b : "";
const fecha = d => valor(d).replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
const orden = (a,b) => valor(a.Fecha).localeCompare(valor(b.Fecha));
const tabla = (title, rows, columns) => ({title, columns, rows:rows.map(row => row.map(v => valor(v) || "—"))});
const lista = (title, rows) => tabla(title, rows.filter(([,v]) => valor(v)));

export function seccionesPdf({s,lang,t,rol,tema,avisos,atajos,pro,asistencia}, datos = {}) {
  const x = textosPdf[lang];
  const secciones = [
    lista(t("p.account"), [
      [t("ln.staffName"), s.role === "jugador" ? inicial(s.name) : s.name], [x.email,s.email],
      [x.roles,[...new Set([s.role,...(s.rolesExtra || [])])].map(rol).join(" · ")],
      [t("role.club"),s.club], [t("bl.category"),s.team?.name],
      [x.plan,pro ? "PRO" : s.plan === "free" ? x.free : ""]
    ]),
    lista(x.prefs, [
      [x.language,new Intl.DisplayNames([lang],{type:"language"}).of(lang)],
      [x.theme,tema === "oscuro" ? x.dark : x.light], [x.alerts,avisos ? x.yes : x.no],
      [x.shortcuts,atajos.join(" · ")]
    ])
  ];
  if (["jugador","familia"].includes(s.role)) {
    const d = datos.linked;
    if (!d) return secciones;
    if (!d.hijo || d.pendiente) return [...secciones, lista(x.linked,[[x.player,x.none]])];
    const h = d.hijo;
    secciones.push(lista(x.linked, [
      [x.player,inicial(h.Nombre)], [t("w.dorsal"),h.Dorsal],
      [x.attendance, Number.isFinite(d.asistencia?.pct) ? d.asistencia.pct + "%" : ""]
    ]));
    secciones.push(tabla(x.matches,(d.partidos || []).map(p => [
      fecha(p.fecha), p.rival, marcador(p.us,p.them), p.convocado ? (p.titular ? t("mh.starter") : t("mh.sub")) : x.no,
      p.convocado ? p.minutos : null, p.convocado ? p.goles : null, p.convocado ? p.asistencias : null, p.convocado ? p.tarjetas : null
    ]), [t("d.date"),t("mt.rival"),t("h.resultTitle"),t("st.colCalled"),"Min",t("st.colGoals"),x.assists,t("st.colCards")]));
    secciones.push(tabla(x.attendance,(d.asistDias || []).filter(a=>a.e).map(a => [fecha(a.d),asistencia(a.e)]),[t("d.date"),t("sq.state")]));
    return secciones;
  }
  if (datos.calendar) secciones.push(tabla(x.calendar, datos.calendar.filter(p => valor(p.Jornada).toUpperCase() !== "PT").sort(orden)
    .map(p => [fecha(p.Fecha),p.Hora,p.Local,p.Visitante,marcador(p["Goles local"],p["Goles visitante"])]),
    [t("d.date"),t("tr.time"),t("mt.localTag"),t("mt.awayTag"),t("h.resultTitle")]));
  if (datos.training) secciones.push(tabla(x.training, datos.training.filter(p => !p.Plantilla).sort(orden)
    .map(p => [fecha(p.Fecha),p.Hora, p.Duracion > 0 ? valor(p.Duracion) + " min" : ""]),
    [t("d.date"),t("tr.time"),t("ct.duration")]));
  return secciones;
}
