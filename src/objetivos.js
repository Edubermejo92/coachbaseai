// Cada área tiene tres tareas progresivas y un indicador para observar en campo.
const contenido = {
  es: {
    variantes: ["Relevos con balón y frenada en zona", "Conservar con tres apoyos exteriores", "Pase y control a través de puertas", "Rondo con comunicación por parejas", "Saque de banda con dos apoyos", "Partido con dos porterías por lado", "Juego por zonas con comodín", "Partido libre y observación del objetivo"],
    fases: ["Adaptación", "Desarrollo", "Transferencia", "Puesta a punto"],
    bloques: ["Activación con balón", "Juego reducido con consigna", "Vuelta a la calma y valoración", "Repaso sin oposición"],
    fisico: ["Movilidad y frenadas con balón", "Aceleraciones cortas con recuperación completa", "Transiciones con pausas entre series", "RPE al terminar y calidad de las frenadas"],
    tactico: ["Apoyos en triángulo sin oposición", "Progresar en superioridad entre líneas", "Partido por zonas con transición tras pérdida", "Salidas que superan la primera línea por cada 10 intentos"],
    tecnico: ["Control orientado y pase por parejas", "Rondo con perfil previo a la recepción", "Recibir y finalizar con oposición", "Controles que permiten continuar por cada 10 recepciones"],
    mental: ["Parejas con aviso antes del pase", "Rondo con cambio de rol tras error", "Partido con remontada y liderazgo rotativo", "Reacciones de apoyo tras error por cada 10 pérdidas"],
    abp: ["Reparto de funciones en córner sin oposición", "Córner con marcas y segunda jugada", "Elegir variante según la defensa rival", "Primeros contactos ganados por cada 10 envíos"],
  },
  en: {
    variantes: ["Ball relays with controlled stops", "Keep possession with three outside players", "Pass and receive through gates", "Rondo with paired communication", "Throw-in with two options", "Game with two goals per side", "Zonal game with a neutral player", "Free play and observation of the target"],
    fases: ["Adaptation", "Development", "Match application", "Taper"],
    bloques: ["Ball warm-up", "Conditioned small-sided game", "Cool-down and review", "Unopposed walkthrough"],
    fisico: ["Mobility and braking with the ball", "Short accelerations with full recovery", "Transitions with rests between sets", "Post-session RPE and braking quality"],
    tactico: ["Unopposed support triangles", "Play between lines with an overload", "Zonal game with defensive transitions", "First lines broken per 10 build-ups"],
    tecnico: ["Directional first touch and passing in pairs", "Rondo with open body shape", "Receive and finish under pressure", "Positive first touches per 10 receptions"],
    mental: ["Call before passing in pairs", "Switch roles after errors in a rondo", "Comeback game with rotating leaders", "Supportive reactions per 10 turnovers"],
    abp: ["Walk through corner roles", "Marked corners and second balls", "Choose a routine based on defensive setup", "First contacts won per 10 deliveries"],
  },
  fr: {
    variantes: ["Relais avec ballon et arrêt en zone", "Conservation avec trois appuis extérieurs", "Passe et contrôle entre les portes", "Rondo avec communication en binôme", "Touche avec deux appuis", "Jeu avec deux buts de chaque côté", "Jeu par zones avec joker", "Jeu libre et observation de l’objectif"],
    fases: ["Adaptation", "Développement", "Transfert en match", "Affûtage"],
    bloques: ["Échauffement avec ballon", "Jeu réduit à thème", "Retour au calme et bilan", "Répétition sans opposition"],
    fisico: ["Mobilité et freinage avec ballon", "Accélérations courtes avec récupération complète", "Transitions avec pauses entre séries", "RPE final et qualité du freinage"],
    tactico: ["Appuis en triangle sans opposition", "Progresser en surnombre entre les lignes", "Jeu par zones et réaction à la perte", "Premières lignes franchies sur 10 relances"],
    tecnico: ["Contrôle orienté et passe en binôme", "Rondo avec orientation avant réception", "Recevoir et finir sous pression", "Contrôles utiles sur 10 réceptions"],
    mental: ["Annoncer la passe en binôme", "Changer de rôle après erreur en rondo", "Remonter au score avec capitaines tournants", "Réactions de soutien sur 10 pertes"],
    abp: ["Rôles sur corner sans opposition", "Corner avec marquage et deuxième ballon", "Choisir la variante selon la défense", "Premiers contacts gagnés sur 10 centres"],
  },
  de: {
    variantes: ["Ballstaffel mit Stopp in der Zielzone", "Ballbesitz mit drei Außenspielern", "Passen und Annehmen durch Tore", "Rondo mit Absprachen zu zweit", "Einwurf mit zwei Anspielstationen", "Spiel mit zwei Toren pro Seite", "Zonenspiel mit Joker", "Freies Spiel mit Zielbeobachtung"],
    fases: ["Einstieg", "Aufbau", "Spieltransfer", "Feinschliff"],
    bloques: ["Aufwärmen mit Ball", "Kleinfeldspiel mit Vorgabe", "Auslaufen und Auswertung", "Abläufe ohne Gegner"],
    fisico: ["Mobilität und Abbremsen mit Ball", "Kurze Antritte mit voller Erholung", "Umschalten mit Serienpausen", "RPE nach dem Training und Bremsqualität"],
    tactico: ["Dreiecke ohne Gegnerdruck", "In Überzahl zwischen den Linien spielen", "Zonenspiel mit Gegenpressing", "Erste Linie bei 10 Spielaufbauten überspielt"],
    tecnico: ["Ballmitnahme und Pass zu zweit", "Rondo mit offener Körperstellung", "Annahme und Abschluss unter Druck", "Gelungene erste Kontakte bei 10 Annahmen"],
    mental: ["Zuruf vor dem Pass zu zweit", "Rollenwechsel nach Fehler im Rondo", "Rückstand aufholen mit wechselnder Führung", "Unterstützende Reaktionen bei 10 Ballverlusten"],
    abp: ["Eckballrollen ohne Gegner", "Ecken mit Deckung und zweitem Ball", "Variante je nach Abwehr wählen", "Gewonnene Erstkontakte bei 10 Hereingaben"],
  },
  pt: {
    variantes: ["Estafetas com bola e travagem em zona", "Posse com três apoios exteriores", "Passe e receção entre portas", "Rondo com comunicação a pares", "Lançamento lateral com dois apoios", "Jogo com duas balizas por lado", "Jogo por zonas com joker", "Jogo livre e observação do objetivo"],
    fases: ["Adaptação", "Desenvolvimento", "Transferência para o jogo", "Afinação"],
    bloques: ["Ativação com bola", "Jogo reduzido condicionado", "Retorno à calma e avaliação", "Revisão sem oposição"],
    fisico: ["Mobilidade e travagem com bola", "Acelerações curtas com recuperação completa", "Transições com pausas entre séries", "RPE final e qualidade da travagem"],
    tactico: ["Apoios em triângulo sem oposição", "Progredir em superioridade entre linhas", "Jogo por zonas e reação à perda", "Primeiras linhas ultrapassadas em 10 saídas"],
    tecnico: ["Receção orientada e passe a pares", "Rondo com orientação antes da receção", "Receber e finalizar sob pressão", "Controlos úteis em 10 receções"],
    mental: ["Aviso antes do passe a pares", "Troca de função após erro no rondo", "Recuperar a desvantagem com liderança rotativa", "Reações de apoio em 10 perdas"],
    abp: ["Funções no canto sem oposição", "Canto com marcação e segunda bola", "Escolher variante conforme a defesa", "Primeiros contactos ganhos em 10 cruzamentos"],
  },
};
export const meses = [9,10,11,12,1,2,3,4,5,6];
const sumar = (iso, n) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0,10);

export function periodosPlan({pre, inicio, semanas, dias, anio, fechas, areas, lang}) {
  const {fases} = contenido[lang];
  const total = pre ? semanas : meses.length;
  return Array.from({length: total}, (_, i) => {
    const mes = meses[i];
    const desde = pre ? sumar(inicio, 7*i) : (anio + Number(mes < 7)) + "-" + String(mes).padStart(2,"0") + "-01";
    const hasta = pre ? sumar(desde,6) : sumar(desde,32).slice(0,7) + "-01";
    const partidos = fechas.filter(f => f >= desde && (pre ? f <= hasta : f < hasta)).length;
    const entrenos = pre ? Array.from({length:7},(_,k)=>sumar(desde,k))
      .filter(f=>dias.includes(new Date(f).getUTCDay()) && !fechas.includes(f)) : [];
    const fase = i === total-1 && total>1 ? 3 : Math.floor(i*3/Math.max(1,total-1));
    // Repartir todas las prioridades incluso en planes de una sola semana.
    const pilares = Array.from({length:Math.max(Math.ceil(areas.length/total),Math.min(areas.length,2))},(_,j)=>areas[(i+j*(total<areas.length?total:1))%areas.length]);
    return {mes,desde,hasta,partidos,entrenos,pilares,fase,titulo:fases[fase]};
  });
}

export function crearPlan(op, periodos, ia) {
  const {pre, anio, objetivo, lang, dias, min, fechas, areas} = op;
  const txt = contenido[lang];
  const doc = pre ? {v:1, dias, semanas:[]} : {_inicio:anio};
  doc._objetivo = objetivo;
  doc._areas = areas;
  periodos.forEach((p,i)=>{
    const {mes,desde,hasta,pilares,fase,entrenos,titulo} = p;
    const foco = ia?.[i];
    const variante = k=>txt.variantes[["fisico","tactico","tecnico","mental","abp"].indexOf(k)];
    const tarea = foco?.tarea || pilares.map(k=>txt[k][Math.min(2,fase)]).join(" · ");
    const indicador = foco?.indicador || pilares.map(k=>txt[k][3]).join(" · ");
    const meta = foco?.objetivo || tarea;
    if (!pre) {
      doc[mes] = {pilares, objetivo:meta, indicador, fase:titulo, tarea:foco?.tarea || (i%2 ? variante(pilares[0]) : txt.variantes[5+i%3])};
      return;
    }
    const sesiones = entrenos.map((fecha,j)=>{
      const suave = fechas.some(f=>Math.abs(Date.parse(f)-Date.parse(fecha)) <= 2*86400000)
        || dias.includes(new Date(sumar(fecha,-1)).getUTCDay());
      const rpe = suave ? 3 : [4,5,6,4][fase];
      const a = Math.round(min*.18), b = Math.round(min*.36), c = Math.round(min*.1);
      const area = pilares[j%pilares.length];
      const principal = foco?.tarea || (j%2 && pilares.length===1 ? variante(area) : txt[area][Math.min(2,fase)]);
      const aplicado = suave ? txt.bloques[3] : txt.variantes[5+(i+j)%3];
      return {id:"s"+fecha, fecha, nombre:principal, objetivo:[objetivo,meta].filter(Boolean).join(" · ").slice(0,400), durMin:min, rpe:String(rpe),
        prioridad:op.nombres[area], carga:["Baja","Media-baja","Media","Media-alta"][rpe-3],
        bloques:[[txt.bloques[0],a],[principal,b],[aplicado,min-a-b-c],[txt.bloques[2],c]]};
    });
    doc.semanas.push({id:"w"+desde,nombre:titulo,desde,hasta,idea:meta,indicador,sesiones});
  });
  return doc;
}
