/* ============================================================
   Situaciones de partido entre sistemas
   ------------------------------------------------------------
   Lo que suele pasar cuando se enfrentan 1-4-4-2, 1-4-3-3, 1-3-5-2 y
   1-5-4-1: los seis emparejamientos, y cada sistema juega 3 veces como
   «nosotros», en ataque o en defensa. Son animaciones de 11 contra 11 en el
   campo entero, con el mismo formato que la biblioteca (metros desde el
   centro, atacamos hacia la derecha; nuestra banda derecha es la de abajo):
   se ven en la Pizarra, se pausan, se descargan en vídeo y se guardan como
   jugada. Cada PASO del texto es una fase de la animación.

   Los dorsales siguen la colocación de cada sistema (SISTEMAS). Todo el
   texto es original, escrito para CoachBase.
   ============================================================ */
import { P, pase, corre, conduce, tiro, presiona, arrastra, a } from "./biblioteca/base.js";

/* Posiciones de partida de cada sistema, en metros, para el equipo que ataca
   hacia la derecha: [dorsal, puesto, x, y]. */
export const SISTEMAS = {
  "4-4-2": [[1, "Portero", -48, 0], [2, "Lateral derecho", -30, 22], [4, "Central derecho", -35, 8], [5, "Central izquierdo", -35, -8], [3, "Lateral izquierdo", -30, -22],
    [7, "Medio derecho", -12, 22], [8, "Medio centro", -16, 7], [6, "Medio centro", -16, -7], [11, "Medio izquierdo", -12, -22], [9, "Delantero", 2, 6], [10, "Delantero", 2, -6]],
  "4-3-3": [[1, "Portero", -48, 0], [2, "Lateral derecho", -30, 22], [4, "Central derecho", -35, 8], [5, "Central izquierdo", -35, -8], [3, "Lateral izquierdo", -30, -22],
    [6, "Pivote", -24, 0], [8, "Interior derecho", -14, 11], [10, "Interior izquierdo", -14, -11], [7, "Extremo derecho", 0, 25], [11, "Extremo izquierdo", 0, -25], [9, "Delantero centro", 4, 0]],
  "3-5-2": [[1, "Portero", -48, 0], [4, "Central derecho", -34, 13], [5, "Central", -37, 0], [6, "Central izquierdo", -34, -13], [2, "Carrilero derecho", -14, 28], [3, "Carrilero izquierdo", -14, -28],
    [14, "Pivote", -24, 0], [8, "Interior derecho", -14, 11], [10, "Interior izquierdo", -14, -11], [9, "Delantero", 2, 6], [11, "Delantero", 2, -6]],
  "5-4-1": [[1, "Portero", -48, 0], [2, "Carrilero derecho", -30, 27], [4, "Central derecho", -35, 12], [5, "Central", -37, 0], [6, "Central izquierdo", -35, -12], [3, "Carrilero izquierdo", -30, -27],
    [7, "Medio derecho", -18, 22], [8, "Medio centro", -20, 7], [10, "Medio centro", -20, -7], [11, "Medio izquierdo", -18, -22], [9, "Delantero", -2, 0]],
};
export const LISTA_SISTEMAS = Object.keys(SISTEMAS);

/* Un equipo colocado: `k` aprieta o estira el bloque y `dx` lo adelanta
   (en metros, hacia la portería que ataca). El rival se dibuja en espejo:
   ataca hacia la izquierda. `ajustes` = { dorsal: [x, y] } en metros del
   campo, para colocar a mano a los que protagonizan la jugada. */
const equipo = (sis, lado, { k = 0.8, dx = 0, portero = 47, ajustes = {} } = {}) => SISTEMAS[sis].map(([n, , x, y]) => {
  const rival = lado === "r";
  let mx, my;
  if (ajustes[n]) [mx, my] = ajustes[n];
  else if (n === 1) { mx = rival ? portero : -portero; my = 0; }
  else { const xx = x * k + dx; mx = rival ? -xx : xx; my = rival ? -y : y; }
  return { id: `${lado}${n}`, type: rival ? "away" : "home", label: String(n), ...P(mx, my) };
});

const situacion = (def) => {
  const tokens = [...equipo(def.nos, "l", def.nosotros), ...equipo(def.ellos, "r", def.rival)];
  const quien = tokens.find((t) => t.id === def.balonEn);
  const ball = quien ? { id: "balon", type: "ball", label: "", x: quien.x + (quien.type === "away" ? -7 : 7), y: quien.y + 2 } : null;
  return {
    ...def,
    tipo: "situacion",
    /* Las situaciones de partido son del PRO. */
    premium: true,
    titulo: def.titulo,
    tokens: ball ? [...tokens, ball] : tokens,
    shapes: [],
    encuadre: { x: 0, y: 0, w: 1000, h: 640 },
    escala: 0.8,
    enfrentamiento: `${def.nos} vs ${def.ellos}`,
  };
};

export const SITUACIONES = [
  situacion({
    id: "s-442-433-banda", nos: "4-4-2", ellos: "4-3-3", fase: "ataque",
    titulo: "Dos puntas contra dos centrales y el lateral que dobla",
    objetivo: "Fijar a sus dos centrales con nuestros dos puntas y aprovechar que su extremo no baja para que el lateral llegue solo a la banda.",
    nosotros: { k: 0.8, dx: 22, portero: 40, ajustes: { 2: [6, 28], 7: [20, 24] } },
    rival: { k: 0.85, dx: -5, ajustes: { 3: [30, 20], 11: [0, 21] } },
    balonEn: "l8",
    acciones: [
      pase("l7"), a(presiona("r3")),
      corre("l2", 38, 29, [[18, 31]]), a(pase("l2")),
      arrastra("l9", "r5", 48, 4), a(corre("l10", 44, -1)), a(pase("l10")),
      tiro(52.5, -2.4),
    ],
    pasos: [
      "El 8 abre a la banda con el 7 y su lateral izquierdo sale a por él.",
      "Su extremo se ha quedado arriba sin bajar: nuestro lateral 2 dobla por fuera y recibe solo.",
      "El 9 arrastra a un central al primer palo y el 10 llega al punto de penalti; el 2 centra atrás.",
      "Remata el 10. Contra un 4-3-3 sus extremos suelen quedarse arriba: nuestro lateral tiene camino.",
    ],
    claves: ["Los dos puntas fijan a los dos centrales: no les sobra nadie para ayudar en la banda.", "El lateral dobla cuando su extremo no defiende.", "Centro atrás, al punto de penalti, mejor que bombeado."],
  }),

  situacion({
    id: "s-442-352-carrilero", nos: "4-4-2", ellos: "3-5-2", fase: "defensa",
    titulo: "Defender a los carrileros del 3-5-2",
    objetivo: "Que su carrilero no haga 2 contra 1 a nuestro lateral: el medio de banda baja con él y el lateral cierra por dentro.",
    nosotros: { k: 0.85, dx: 0 },
    rival: { k: 0.8, dx: 20 },
    balonEn: "r14",
    acciones: [
      pase("r8"), a(corre("l6", -12, -8.5)),
      pase("r2"), a(corre("l11", -11, -25)), a(corre("l3", -24, -16)), a(corre("r9", -29, -15)),
      corre("l6", -12, -14), a(pase("l6")),
      corre("l10", 6, -9), a(pase("l10")),
    ],
    pasos: [
      "Su pivote juega con el interior y nuestro medio centro 6 se acerca para tapar el pase por dentro.",
      "El balón va a su carrilero: nuestro medio izquierdo (11) baja con él y el lateral 3 cierra por dentro el desmarque del punta.",
      "Sin espacio por fuera, el carrilero busca el pase interior y el 6 lo intercepta.",
      "Robo y salida rápida hacia nuestro punta. Contra el 3-5-2 nuestros medios de banda defienden a sus carrileros: si no, nuestro lateral queda 2 contra 1.",
    ],
    claves: ["El medio de banda defiende al carrilero hasta nuestra área.", "El lateral se queda con el punta que cae a su banda.", "Medios centros cerca uno del otro para cortar el pase interior."],
  }),

  situacion({
    id: "s-442-541-bloque", nos: "4-4-2", ellos: "5-4-1", fase: "ataque",
    titulo: "Atacar el bloque bajo del 5-4-1",
    objetivo: "Mover el balón de lado a lado hasta encontrar el lado débil y atacar el área con muchos jugadores.",
    nosotros: { k: 0.8, dx: 25, portero: 38, ajustes: { 9: [33, 4], 10: [33, -5] } },
    rival: { k: 0.7, dx: -14 },
    balonEn: "l6",
    acciones: [
      pase("l11"), a(presiona("r7")),
      corre("l2", 12, 30), a(pase("l6")),
      pase("l2"), a(presiona("r11")),
      corre("l9", 47, 3), a(corre("l10", 45, -4)), a(corre("l7", 38, 14)), a(pase("l9")),
      tiro(52.5, -1.2),
    ],
    pasos: [
      "El 6 juega con el 11 por la izquierda y su bloque de cinco bascula hacia ese lado.",
      "El 11 no tiene salida y devuelve al 6 mientras el lateral derecho (2) sube por el otro lado.",
      "Cambio de orientación largo al 2, en el lado débil, donde su bloque llega tarde.",
      "Tres llegan al área: el 9 al primer palo, el 10 al segundo y el 7 a la frontal. Centro tenso al 9.",
      "Remata el 9. Contra el 5-4-1 no hay espacio a la espalda: hay que cambiar el balón de lado y llenar el área.",
    ],
    claves: ["Paciencia: circular hasta que el bloque se desplace.", "El cambio de orientación, tenso y al pie del lateral.", "Atacar el área con tres alturas: primer palo, segundo palo y frontal."],
  }),

  situacion({
    id: "s-433-442-pivote", nos: "4-3-3", ellos: "4-4-2", fase: "defensa",
    titulo: "Sus dos puntas contra nuestros centrales: el pivote ayuda",
    objetivo: "Que sus dos delanteros no tengan un 2 contra 2 con nuestros centrales: el pivote baja y somos tres.",
    nosotros: { k: 0.85, dx: 0 },
    rival: { k: 0.8, dx: 18, portero: 46 },
    balonEn: "r4",
    acciones: [
      corre("r9", -25, -5), a(corre("l6", -24, -1.5)), a(pase("r9")),
      corre("l5", -28.5, -7.5), a(corre("r10", -27, 7)), a(corre("l6", -25.5, 3)), a(pase("l6")),
      pase("l8"), a(corre("l7", 10, 24)),
      pase("l7"),
    ],
    pasos: [
      "Su central lanza en largo a su punta, que viene a recibir de espaldas; nuestro pivote (6) baja hasta la altura de los centrales.",
      "Nuestro central 5 le aprieta por detrás y la prolongación al otro punta la corta el 6: somos tres contra dos.",
      "El 6 sale jugando con el interior 8 y el extremo 7 arranca.",
      "El 8 abre al extremo, a la espalda de su lateral. Contra dos puntas, el pivote no se puede quedar arriba.",
    ],
    claves: ["Pivote a la altura de los centrales cuando lanzan en largo.", "Un central salta al que recibe, el otro y el pivote vigilan la prolongación.", "Tras robar, el extremo ya corre: salir rápido."],
  }),

  situacion({
    id: "s-433-352-espalda", nos: "4-3-3", ellos: "3-5-2", fase: "ataque",
    titulo: "El extremo, a la espalda del carrilero",
    objetivo: "Atraer al carrilero rival hacia nuestro lateral y atacar el espacio que deja a su espalda con el extremo.",
    nosotros: { k: 0.8, dx: 20, portero: 42, ajustes: { 7: [14, 30], 9: [28, -3] } },
    rival: { k: 0.85, dx: -4, ajustes: { 3: [6, 24] } },
    balonEn: "l8",
    acciones: [
      pase("l2"), a(presiona("r3")),
      corre("l7", 34, 28), a(pase("l7")),
      conduce(43, 22), a(presiona("r6")), a(corre("l9", 47, 3)), a(corre("l11", 44, -8)),
      pase("l9"), a(tiro(52.5, -1.5)),
    ],
    pasos: [
      "El interior 8 juega con el lateral 2 y su carrilero sale de su sitio a presionarle.",
      "A la espalda del carrilero no hay nadie: nuestro extremo 7 ataca ese espacio y el 2 se la pone.",
      "El 7 conduce hacia el área; sale un central del lado y el 9 y el 11 atacan el área.",
      "Pase al primer palo y remate del 9. Contra el 3-5-2, la espalda del carrilero es la puerta: el extremo, abierto.",
    ],
    claves: ["El extremo se queda pegado a la banda para que el carrilero dude.", "El lateral atrae al carrilero antes de soltar.", "Llegar al área con dos: primer palo y segundo palo."],
  }),

  situacion({
    id: "s-433-541-entrelineas", nos: "4-3-3", ellos: "5-4-1", fase: "ataque",
    titulo: "Tres contra dos por dentro y pared entre líneas",
    objetivo: "Aprovechar que nuestros tres medios son más que sus dos medios centros para recibir entre líneas y combinar con el 9.",
    nosotros: { k: 0.8, dx: 25, portero: 38, ajustes: { 7: [24, 29], 11: [24, -29] } },
    rival: { k: 0.7, dx: -14 },
    balonEn: "l6",
    acciones: [
      pase("l8"), a(presiona("r10")),
      corre("l10", 33, -3), a(pase("l10")),
      pase("l9"),
      corre("l10", 41, -5), a(pase("l10")), a(tiro(52.5, -2.5)),
    ],
    pasos: [
      "El pivote juega con el interior 8 y uno de sus medios centros sale a por él: queda un hueco por dentro.",
      "Nuestro 10 aparece entre su línea de cuatro y su línea de cinco y recibe de cara.",
      "El 10 juega con el 9, que viene al apoyo.",
      "Pared: el 9 devuelve de primeras al 10, que llega lanzado y remata. Contra el 5-4-1 sobramos por dentro: tres contra dos.",
    ],
    claves: ["Recibir entre líneas perfilado, viendo la portería.", "El 9 viene al apoyo y descarga a un toque.", "Los extremos abiertos estiran su línea de cinco."],
  }),

  situacion({
    id: "s-352-442-salida", nos: "3-5-2", ellos: "4-4-2", fase: "ataque",
    titulo: "Tres centrales contra dos puntas: el central libre conduce",
    objetivo: "Salir jugando con superioridad: contra dos delanteros, uno de nuestros tres centrales siempre está libre para avanzar.",
    nosotros: { k: 0.85, dx: 4, ajustes: { 4: [-26, 14], 5: [-29, 0], 6: [-26, -14], 9: [10, 4], 11: [10, -5] } },
    rival: { k: 0.8, dx: 8, ajustes: { 9: [-21, -7], 10: [-21, 4] } },
    balonEn: "l5",
    acciones: [
      presiona("r10"), a(corre("r9", -23, -9)),
      pase("l4"),
      conduce(-12, 16), a(corre("r11", -3, 18)), a(corre("l2", 8, 30)),
      pase("l2"),
      corre("l9", 22, 12), a(pase("l9")),
    ],
    pasos: [
      "Sus dos puntas saltan a presionar a nuestro central del medio y al central izquierdo.",
      "Tres centrales contra dos puntas: siempre queda uno libre. El 5 juega con el 4.",
      "El 4 conduce hacia dentro sin oposición; su medio izquierdo tiene que salir y nuestro carrilero 2 queda solo.",
      "Pase al carrilero, solo en la banda.",
      "El 2 encuentra al 9, que ataca el espacio entre central y lateral. Contra el 4-4-2, el central libre es el que hace avanzar al equipo.",
    ],
    claves: ["Centrales abiertos: que dos puntas no puedan tapar a tres.", "El central libre conduce hasta que alguien salga a por él.", "Quien sale deja a otro solo: el carrilero."],
  }),

  situacion({
    id: "s-352-433-extremo", nos: "3-5-2", ellos: "4-3-3", fase: "defensa",
    titulo: "Su extremo y su lateral contra nuestro carrilero",
    objetivo: "Que el carrilero no quede 2 contra 1: sigue al lateral que dobla y el central de su lado salta al extremo.",
    nosotros: { k: 0.85, dx: 0, ajustes: { 14: [-17, 3], 8: [-14, 14], 10: [-14, -14] } },
    rival: { k: 0.8, dx: 20, portero: 46 },
    balonEn: "r8",
    acciones: [
      pase("r7"), a(corre("l3", -17, -27)),
      corre("r2", -30, -30, [[-18, -31]]), a(corre("l3", -27, -29)), a(corre("l6", -23, -21)), a(corre("l5", -30, -8)), a(corre("l14", -24, -4)),
      pase("r2"),
      corre("r9", -44, -4), a(corre("l5", -43, -3)), a(pase("l5")),
    ],
    pasos: [
      "Su extremo derecho recibe abierto contra nuestro carrilero izquierdo (3).",
      "Su lateral dobla por fuera para hacer 2 contra 1: el carrilero le sigue, nuestro central izquierdo (6) salta al extremo y el 5 y el pivote cierran por dentro.",
      "El extremo juega con el lateral, que llega encimado y sin ángulo.",
      "Centro forzado al primer palo: nuestro central 5 llega antes que su 9. Contra el 4-3-3 el carrilero nunca se queda solo ante dos.",
    ],
    claves: ["El carrilero sigue al que dobla, no se queda mirando.", "Salta el central del lado y el sistema se reajusta: el central y el pivote cierran.", "En el centro, atacar el balón antes que el rematador."],
  }),

  situacion({
    id: "s-352-541-carrileros", nos: "3-5-2", ellos: "5-4-1", fase: "ataque",
    titulo: "Carrileros altos contra la línea de cinco",
    objetivo: "Fijar a sus carrileros con los nuestros muy altos y llegar al área con los dos puntas y un interior.",
    nosotros: { k: 0.8, dx: 25, portero: 38, ajustes: { 2: [24, 31], 3: [24, -31], 9: [33, 5], 11: [33, -5] } },
    rival: { k: 0.7, dx: -14 },
    balonEn: "l14",
    acciones: [
      corre("l8", 21, 14), a(pase("l8")), a(presiona("r11")),
      pase("l2"),
      corre("l9", 47, 4), a(corre("l11", 45, -4)), a(corre("l8", 38, 12)), a(pase("l9")),
      tiro(52.5, -2),
    ],
    pasos: [
      "Nuestro interior 8 recibe en el pasillo interior y su medio de banda tiene que cerrarle.",
      "Eso deja solo a nuestro carrilero 2, muy alto y pegado a la banda.",
      "Centro temprano: los dos puntas atacan el primer y el segundo palo y el 8 llega al área.",
      "Remata el 9. Contra la línea de cinco, nuestros carrileros altos fijan a sus carrileros y los dos puntas se emparejan con sus centrales.",
    ],
    claves: ["Carrileros altos y abiertos: fijan a los suyos.", "El interior ataca el pasillo entre su medio y su carrilero.", "Centro temprano, antes de que se cierren."],
  }),

  situacion({
    id: "s-541-442-centro", nos: "5-4-1", ellos: "4-4-2", fase: "defensa",
    titulo: "Bloque bajo contra el 4-4-2: defender el centro lateral",
    objetivo: "Doblar la marca en la banda, llevar al rival a la línea de fondo y ganar el centro con los cinco de atrás.",
    nosotros: { k: 0.8, dx: -6 },
    rival: { k: 0.8, dx: 25, portero: 44 },
    balonEn: "r8",
    acciones: [
      pase("r7"), a(corre("l11", -18, -20)), a(corre("l3", -26, -25)),
      conduce(-36, -27), a(corre("l3", -35, -23.5)), a(corre("l11", -30, -27)),
      corre("r9", -45, -3), a(corre("r10", -44, 4)), a(corre("l6", -44.5, -4.5)), a(corre("l5", -46, 1.5)), a(corre("l4", -43, 7)), a(pase("l6")),
      corre("l9", -6, -9), a(pase("l9")),
    ],
    pasos: [
      "Su medio derecho recibe abierto: nuestro medio izquierdo (11) y el carrilero 3 salen a hacerle 2 contra 1.",
      "Le llevan hacia la línea de fondo, lejos de la portería.",
      "Centra forzado: nuestros cinco de atrás ya están dentro y el central 6 se adelanta a su delantero en el primer palo.",
      "El 6 despeja con intención hacia nuestro 9, que sale a recibir: empieza la contra. Contra el 4-4-2, defendemos el área con más gente que rematadores tienen ellos.",
    ],
    claves: ["En la banda, dos contra uno y hacia fuera.", "Cada central con su delantero y uno libre.", "Despejar hacia nuestro punta, no a cualquier sitio."],
  }),

  situacion({
    id: "s-541-433-contra", nos: "5-4-1", ellos: "4-3-3", fase: "ataque",
    titulo: "Robo y contraataque contra el 4-3-3",
    objetivo: "Robar en nuestro campo y salir rápido aprovechando que sus laterales están arriba.",
    nosotros: { k: 0.8, dx: -6, ajustes: { 2: [-33, 28], 3: [-33, -28], 9: [-4, -2] } },
    rival: { k: 0.8, dx: 28, portero: 44, ajustes: { 7: [-26, -22], 11: [-26, 22] } },
    balonEn: "r10",
    acciones: [
      corre("l8", -26, 4), a(pase("l8")),
      pase("l9"), a(corre("l7", 0, 24)), a(corre("l11", 0, -22)),
      corre("l7", 14, 24), a(pase("l7")),
      conduce(34, 20), a(corre("l11", 44, -4)), a(corre("l9", 42, 4)),
      pase("l11"), a(tiro(52.5, 2)),
    ],
    pasos: [
      "Su interior busca a su 9 de espaldas y nuestro medio centro 8 se anticipa y roba.",
      "Pase rápido a nuestro 9 mientras los dos medios de banda arrancan: sus laterales están arriba.",
      "El 9 aguanta y abre al 7 en carrera, a la espalda de su lateral.",
      "El 7 conduce hasta el área y el 9 y el 11 llegan.",
      "Centro al segundo palo y remate del 11. Contra el 4-3-3, al robar queda mucho campo: hay que salir antes de que vuelvan sus laterales.",
    ],
    claves: ["Robar con el bloque junto, en nuestro campo.", "Primer pase al punta, hacia delante.", "Los de banda arrancan en el momento del robo."],
  }),

  situacion({
    id: "s-541-352-basculacion", nos: "5-4-1", ellos: "3-5-2", fase: "defensa",
    titulo: "Bascular contra los carrileros del 3-5-2",
    objetivo: "Que cada carrilero suyo tenga uno nuestro enfrente y que todo el bloque se desplace a la vez en los cambios de juego.",
    nosotros: { k: 0.8, dx: -2, ajustes: { 9: [-6, 6] } },
    rival: { k: 0.8, dx: 22, portero: 46 },
    balonEn: "r14",
    acciones: [
      pase("r2"), a(corre("l11", -13, -25)), a(corre("l3", -22, -26)), a(corre("l10", -17, -11)), a(corre("l8", -19, -1)), a(corre("l7", -17, 13)),
      pase("r14"), a(corre("l11", -15, -21)),
      pase("r3"), a(corre("l2", -17, 26)), a(corre("l7", -15, 18)), a(corre("l8", -19, 8)), a(corre("l10", -18, -2)), a(corre("l11", -17, -15)),
      corre("l4", -25, 8), a(pase("l4")),
    ],
    pasos: [
      "Abren a su carrilero por nuestra izquierda: nuestro medio izquierdo (11) sale a por él, el carrilero 3 le cubre la espalda y el bloque se desplaza hacia ese lado.",
      "El balón vuelve a su pivote y el 11 recupera su sitio.",
      "Cambio de juego al otro carrilero: todo el bloque bascula a la vez y nuestro carrilero 2 sale a por él.",
      "Sin pase por fuera, busca a su punta por dentro y nuestro central 4 se anticipa. Contra el 3-5-2, si el bloque bascula junto no hay 2 contra 1 en ninguna banda.",
    ],
    claves: ["Carrilero contra carrilero.", "Bascular mientras el balón viaja, no cuando llega.", "Los centrales, cerca de sus puntas para anticiparse."],
  }),
];

/* Para «nosotros» con un sistema: sus tres situaciones primero. */
export const situacionesDe = (sis) => [...SITUACIONES.filter((s) => s.nos === sis), ...SITUACIONES.filter((s) => s.nos !== sis && s.ellos === sis)];
