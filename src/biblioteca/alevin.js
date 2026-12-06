/* Alevín (10–11 años): la edad de oro del aprendizaje técnico. Pase y
   control con los dos perfiles, primeras superioridades y un balón parado
   sencillo de fútbol 7. */
import { ejercicio, L, R, C, B, cono, seta, mini, pase, corre, conduce, tiro, presiona, a } from "./base.js";

export default [
  ejercicio({
    id: "al-carrera", cat: "alevin", obj: "calentamiento",
    titulo: "Pases en carrera por parejas",
    objetivo: "Activación progresiva: pasar al espacio por delante del compañero que corre.",
    dur: 10, jugadores: "Por parejas", material: { balones: "1 por pareja", conos: 4 },
    zona: [0, 0, 30, 10],
    fichas: [cono(-14, -4), cono(-14, 4), cono(14, -4), cono(14, 4), L(1, -12, -2), L(2, -12, 2), B(-11.3, -1.8)],
    balonEn: "l1",
    acciones: [
      corre("l2", -6, 2.5), a(pase("l2")),
      corre("l1", 0, -2.5), a(pase("l1")),
      corre("l2", 6, 2.5), a(pase("l2")),
      conduce(12, 1), a(corre("l1", 12, -2.5)),
    ],
    pasos: [
      "Trote los dos; el 1 pasa por delante del 2, al espacio.",
      "El 2 devuelve también por delante del 1, que ya está corriendo.",
      "Otro pase al espacio, ahora con un poco más de ritmo.",
      "El 2 acaba conduciendo hasta los conos; vuelven al trote por fuera.",
    ],
    facil: ["Andando las primeras series."],
    dificil: ["Pase con el exterior.", "Ida al 50 %, vuelta al 75 %."],
    claves: ["Pase por delante, no al pie: que no tenga que frenar.", "Distancia entre los dos de unos 4–5 m.", "Subir el ritmo poco a poco."],
    errores: ["Pasar al pie y que el compañero frene.", "Empezar a tope: es un calentamiento."],
  }),

  ejercicio({
    id: "al-puertas", cat: "alevin", obj: "tecnica",
    titulo: "Control orientado a la puerta libre",
    objetivo: "Recibir y, con el primer toque, salir hacia la puerta que no está tapada.",
    dur: 15, jugadores: "4–6", material: { conos: 4, setas: 2, balones: 6 },
    zona: [0, 0, 20, 12],
    fichas: [
      cono(4, -4.5), cono(4, -1.8), cono(4, 1.8), cono(4, 4.5), seta(-0.5, -0.5), seta(-0.5, 0.5),
      L(2, -8, 0), L(1, 0, 0), L(3, 9, -3), L(4, 9, 3), B(-7.3, 0.2),
    ],
    balonEn: "l2",
    acciones: [
      pase("l1"),
      conduce(6, 3.2, [[3.5, 3.1]]),
      pase("l4"),
    ],
    pasos: [
      "El 2 pasa al 1, que espera entre las setas.",
      "El 1 mira antes de recibir y con el primer toque sale por la puerta libre (aquí, la de abajo).",
      "Tras cruzar la puerta, pasa al 4, que empieza de nuevo hacia el otro lado.",
    ],
    facil: ["Dos toques: controlar y luego salir."],
    dificil: ["Un defensor tapa una puerta justo antes del pase: hay que leerlo.", "Recibir con la pierna lejana al balón."],
    claves: ["Mirar por encima del hombro antes de que llegue el balón.", "Primer toque con el pie más lejano, hacia el espacio.", "Cuerpo de lado (perfilado)."],
    errores: ["Parar el balón y luego girarse.", "Mirar la puerta cuando ya tiene el balón."],
  }),

  ejercicio({
    id: "al-3contra2", cat: "alevin", obj: "tactica",
    titulo: "Superioridad 3 contra 2 y finalización",
    objetivo: "Fijar al defensor conduciendo hacia él y soltar al compañero libre para acabar en gol.",
    dur: 15, jugadores: "3 atacantes, 2 defensas y portero", material: { balones: 8, conos: 4, petos: 3, porteria: 1 },
    zona: [38.5, 0, 28, 30],
    fichas: [
      cono(25, -15), cono(25, 15),
      L(1, 26, 0), L(2, 28, -9), L(3, 28, 9), R(4, 37, -4), R(5, 37, 4), R("p", 51.5, 0), B(26.7, 0.2),
    ],
    balonEn: "l1",
    acciones: [
      conduce(32, 0), a(presiona("r4")),
      corre("l2", 41, -8), a(pase("l2")),
      corre("l3", 47, 3), a(pase("l3")),
      tiro(52.5, -1.6),
    ],
    pasos: [
      "El 1 conduce por el centro hacia los defensas; uno sale a por él.",
      "El 2 ataca el espacio por fuera y el 1 se la da.",
      "El 3 entra al segundo palo y el 2 le pone un pase raso atrás.",
      "El 3 remata. Después atacan otros tres y los defensas cambian.",
    ],
    facil: ["4 contra 2.", "Un solo defensa activo."],
    dificil: ["Gol en menos de 8 segundos.", "Un defensa más que entra tarde desde atrás."],
    claves: ["Conducir hacia el defensor para que se comprometa.", "Los de fuera, abiertos y por delante del balón.", "Pase atrás raso: el remate es más fácil."],
    errores: ["Los tres juntos por el centro.", "Pasar antes de que el defensa salga."],
  }),

  ejercicio({
    id: "al-duelo", cat: "alevin", obj: "fisico",
    titulo: "Carrera y duelo 1 contra 1",
    objetivo: "Arranque explosivo, ganar la posición y acabar un 1 contra 1 con tiro.",
    dur: 12, jugadores: "Por parejas", material: { balones: 8, conos: 4, miniporterias: 1 },
    zona: [0, 0, 22, 16],
    fichas: [cono(-10, -4), cono(-10, 4), mini(10, 0), L(1, -9, -3), R(1, -9, 3), C("e", -2, -7), B(-1.3, -6.8)],
    balonEn: "ce",
    acciones: [
      corre("l1", -0.5, -1.5), a(corre("r1", -1.5, 1.5)), a(pase("l1")),
      conduce(5, -0.5), a(presiona("r1")),
      tiro(10, 0.8),
    ],
    pasos: [
      "A la señal, los dos esprintan; el entrenador pasa el balón al espacio del primero que llega.",
      "El que gana el balón conduce hacia la portería y el otro defiende.",
      "Acaba con tiro a la miniportería. Se repite cambiando de lado.",
    ],
    facil: ["El defensor sale un segundo más tarde."],
    dificil: ["Salida desde sentados o tumbados.", "El que defiende puede marcar en contra si roba."],
    claves: ["Primeros pasos cortos y rápidos.", "Proteger el balón con el cuerpo al recibir.", "Defensor: perfilado, sin entrar a lo loco."],
    errores: ["Esperar a que llegue el balón en vez de ir a por él.", "Tirar desde demasiado lejos."],
  }),

  ejercicio({
    id: "al-desvio", cat: "alevin", obj: "porteros",
    titulo: "Desplazamiento y estirada",
    objetivo: "Moverse con pasos laterales mientras viaja el balón y llegar a tiempo a la estirada.",
    dur: 12, jugadores: "1–2 porteros + 2 lanzadores", material: { balones: 10, conos: 2, porteria: 1 },
    zona: [44, 0, 18, 18],
    fichas: [cono(40, -6), cono(40, 6), L("p", 51.5, -1.2), C(1, 40, -6), C(2, 40, 6), B(40.7, -5.8)],
    balonEn: "c1",
    acciones: [
      pase("c2"), a(corre("lp", 51.2, 1.4)),
      tiro(52.5, -2.8),
    ],
    pasos: [
      "El lanzador 1 pasa al 2; el portero se desplaza con pasos laterales siguiendo el balón.",
      "El 2 dispara de primeras al palo contrario y el portero se estira.",
    ],
    facil: ["Tiros con la mano en vez de con el pie."],
    dificil: ["Tiro alto o bajo según decida el lanzador.", "Dos pases antes del tiro."],
    claves: ["Pasos laterales cortos, sin cruzar las piernas.", "Estar quieto y equilibrado cuando sale el tiro.", "Atacar el balón hacia delante en la estirada."],
    errores: ["Llegar tarde por cruzar los pies.", "Saltar antes de que salga el tiro."],
  }),

  ejercicio({
    id: "al-corner", cat: "alevin", obj: "abp",
    titulo: "Córner corto en fútbol 7",
    objetivo: "Sacar en corto para cambiar el ángulo del centro y llegar al remate con ventaja.",
    dur: 12, jugadores: "4 atacantes, 3 defensas y portero", material: { balones: 8, petos: 4, porteria: 1, setas: 2 },
    zona: [44, 16, 18, 37],
    fichas: [
      seta(46.5, -4), seta(46.5, 12),
      L(1, 52, 33.5), L(2, 46, 30), L(3, 42, 8), L(4, 39, 2), R(2, 49, 5), R(3, 47, -1), R(4, 44.5, 12.5), R("p", 51.5, 0), B(51.6, 33),
    ],
    balonEn: "l1",
    acciones: [
      pase("l2"),
      corre("l1", 48.5, 26), a(pase("l1")),
      corre("l3", 47.5, 2.5), a(pase("l3")),
      tiro(52.5, -1.8),
    ],
    pasos: [
      "El 1 saca en corto al 2, que se ha acercado.",
      "El 1 entra al campo y el 2 se la devuelve: pared.",
      "Con mejor ángulo, el 1 centra raso hacia el punto de penalti, donde llega el 3.",
      "El 3 remata. Variante: si el defensa sale al 1, centra el 2.",
    ],
    facil: ["Sin defensas: solo el portero."],
    dificil: ["Defensas que salen a presionar el corto.", "Centro al segundo palo con el 4 llegando."],
    claves: ["El 2 se acerca cuando el árbitro pita, no antes.", "Centro con la cabeza levantada.", "Rematador: llegar desde atrás, no esperar parado."],
    errores: ["Centrar sin mirar dónde está el compañero.", "Todos esperando dentro del área parados."],
  }),

  ejercicio({
    id: "al-rueda", cat: "alevin", obj: "calma",
    titulo: "Rueda de pases con la pierna menos hábil",
    objetivo: "Vuelta a la calma con balón trabajando la pierna menos hábil, sin prisa y con precisión.",
    dur: 8, jugadores: "6–8 en círculo", material: { balones: 2, setas: 6 },
    zona: [0, 0, 14, 14],
    fichas: [
      seta(0, -6.5), seta(5.6, -3.2), seta(5.6, 3.2), seta(0, 6.5), seta(-5.6, 3.2), seta(-5.6, -3.2),
      L(1, 0, -6), L(2, 5.2, -3), L(3, 5.2, 3), L(4, 0, 6), L(5, -5.2, 3), L(6, -5.2, -3), B(0.7, -5.8),
    ],
    balonEn: "l1",
    acciones: [
      corre("l3", 4.3, 2.4), a(pase("l3")),
      corre("l5", -4.3, 2.4), a(pase("l5")),
      conduce(-3.6, 0.8), a(pase("l2")),
    ],
    pasos: [
      "El 3 sale al encuentro del balón y el 1 le pasa con la pierna menos hábil.",
      "El 3 controla con la misma pierna y pasa al 5, que también sale a recibir.",
      "El 5 se acomoda el balón con un toque hacia dentro y pasa al 2. Tras 20 pases, estiramientos en el sitio.",
    ],
    facil: ["Con las dos piernas."],
    dificil: ["Decir el nombre del compañero antes de pasar."],
    claves: ["Precisión antes que fuerza.", "Pie de apoyo apuntando al compañero."],
    errores: ["Volver a la pierna buena en cuanto falla un pase."],
  }),
];
