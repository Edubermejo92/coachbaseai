/* Prebenjamín (6–7 años): jugar mucho, tocar mucho balón, coordinación y
   conducción. Nada de esperas largas en fila ni de explicaciones de pizarra:
   juegos con una regla sencilla. */
import { ejercicio, L, R, C, B, cono, seta, pica, escalera, mini, pase, corre, conduce, tiro, presiona, a, ROJO, AMBAR, VERDE } from "./base.js";

export default [
  ejercicio({
    id: "pb-semaforos", cat: "prebenjamin", obj: "calentamiento",
    titulo: "Los semáforos",
    objetivo: "Activarse conduciendo con la cabeza levantada y cambiar de ritmo cuando el entrenador lo pide.",
    dur: 10, jugadores: "6–12", material: { balones: "1 por jugador", conos: 4, setas: 3 },
    zona: [0, 0, 15, 15],
    fichas: [
      cono(-7.5, -7.5), cono(7.5, -7.5), cono(-7.5, 7.5), cono(7.5, 7.5),
      seta(-9.5, -2, ROJO), seta(-9.5, 0, AMBAR), seta(-9.5, 2, VERDE),
      L(1, -4, -3), L(2, 3, -4), L(3, -3, 4), L(4, 4, 3), B(-3.3, -2.8),
    ],
    balonEn: "l1",
    acciones: [
      conduce(4, -1, [[-1, -5], [2, -4.5]]), a(corre("l2", -1, -5.5, [[1, -1]])), a(corre("l3", 2, 5)), a(corre("l4", 5, -3)),
      conduce(1.5, 3),
      conduce(-5, 5, [[-1, 5.5]]), a(corre("l2", 5, 5, [[4, 0]])), a(corre("l3", -5, -4)), a(corre("l4", -1, -1)),
    ],
    pasos: [
      "Todos conducen libres por el cuadrado, cada uno con su balón, sin chocar (en la animación seguimos al 1).",
      "«¡Amarillo!»: conducción despacio, con toques muy cortos y el balón pegado al pie.",
      "«¡Verde!»: cambio de ritmo hacia el otro lado del cuadrado. Al «¡rojo!» se pisa el balón y todos quietos como estatuas.",
    ],
    facil: ["Cuadrado más grande y solo dos colores (verde y rojo)."],
    dificil: ["Añadir «¡azul!»: conducir solo con la pierna menos hábil.", "El entrenador enseña la seta en vez de decir el color: obliga a levantar la cabeza."],
    claves: ["Toques suaves con el interior y el exterior del pie.", "Mirar arriba entre toque y toque para no chocar.", "Parar el balón con la planta, no con la mano."],
    errores: ["Pegar patadones y correr detrás del balón.", "Ir siempre mirando el balón y chocar con los compañeros."],
  }),

  ejercicio({
    id: "pb-puente", cat: "prebenjamin", obj: "tecnica",
    titulo: "Pasa el puente",
    objetivo: "Primeros pases con el interior del pie: conducir, apuntar y pasar el balón por una puerta pequeña.",
    dur: 12, jugadores: "4–10 (por parejas)", material: { balones: "1 por pareja", setas: 2, conos: 2 },
    zona: [0, 0, 12, 8],
    fichas: [
      seta(0, -1), seta(0, 1), cono(-2.5, 0), cono(2.5, 0),
      L(1, -5, 0), L(2, 5, 0), B(-4.3, 0.2),
    ],
    balonEn: "l1",
    acciones: [
      conduce(-2.7, 0.3),
      pase("l2"),
      conduce(2.6, -0.3),
      pase("l1"),
    ],
    pasos: [
      "El 1 conduce hasta su cono sin que el balón se le escape.",
      "Desde el cono pasa por el puente (entre las dos setas) a su compañero.",
      "El 2 controla, conduce hasta su cono…",
      "…y le devuelve el pase por el puente. Cada pase que cruza el puente es un punto.",
    ],
    facil: ["Puente más ancho (2 m) y conos más cerca."],
    dificil: ["Puente de 50 cm.", "Pasar solo con la pierna menos hábil.", "Controlar con la planta antes de conducir."],
    claves: ["Pie de apoyo al lado del balón, apuntando al puente.", "Golpear con el interior, no con la punta.", "Mirar al compañero antes de pasar."],
    errores: ["Pasar con la punta y que el balón bote.", "Pasar desde lejos sin llegar al cono."],
  }),

  ejercicio({
    id: "pb-escalera", cat: "prebenjamin", obj: "fisico",
    titulo: "La escalera del gol",
    objetivo: "Coordinación de pies y gesto de tiro: cruzar la escalera, recibir y chutar a una portería pequeña.",
    dur: 10, jugadores: "4–8", material: { escalera: 1, miniporterias: 1, balones: 6 },
    zona: [0, 0, 16, 9],
    fichas: [
      escalera(-3, 0), mini(7.5, 0), cono(-7.5, 1.5),
      L(1, -7, 0), L(2, -7.5, 2.3), C("e", 2, -3.5), B(2.6, -3.3),
    ],
    balonEn: "ce",
    acciones: [
      corre("l1", 0.5, 0, [[-5, 0], [-1, 0]]),
      pase("l1"),
      tiro(7.5, 0.6),
    ],
    pasos: [
      "El 1 cruza la escalera pisando una vez en cada hueco, sin tocar los palos.",
      "Al salir de la escalera el entrenador le pasa el balón raso.",
      "Controla y chuta a la miniportería. Recoge su balón y vuelve a la fila (sale el 2).",
    ],
    facil: ["Escalera con los huecos que se pisan marcados con setas.", "El balón se deja parado en vez de pasarlo."],
    dificil: ["Cruzar la escalera de lado o con dos pies en cada hueco.", "Tirar de primeras, sin controlar."],
    claves: ["Pasitos cortos y rápidos, con la punta del pie.", "Brazos acompañando, como al correr.", "Mirar la portería antes de chutar."],
    errores: ["Saltarse huecos por ir rápido.", "Chutar sin mirar a dónde."],
  }),

  ejercicio({
    id: "pb-guardian", cat: "prebenjamin", obj: "tactica",
    titulo: "Gana al guardián",
    objetivo: "Descubrir el 2 contra 1: si el guardián viene a por mí, se la doy a mi compañero libre.",
    dur: 12, jugadores: "3 por grupo", material: { miniporterias: 1, conos: 4, balones: 4, petos: 1 },
    zona: [0, 0, 16, 12],
    fichas: [
      cono(-8, -6), cono(-8, 6), cono(8, -6), cono(8, 6), mini(7.6, 0),
      L(1, -5, -2), L(2, -5, 3), R(1, 1, 0), B(-4.3, -1.8),
    ],
    balonEn: "l1",
    acciones: [
      conduce(-1.5, -1),
      presiona("r1"), a(corre("l2", 2, 3.5)),
      pase("l2"),
      tiro(7.6, 0.4),
    ],
    pasos: [
      "El 1 conduce hacia el guardián.",
      "El guardián sale a por él; el 2 se separa hacia el hueco libre.",
      "El 1 le pasa al 2, que está solo.",
      "El 2 chuta a la miniportería. El que marca se pone de guardián.",
    ],
    facil: ["El guardián solo puede andar.", "Portería más grande."],
    dificil: ["Gol solo si el balón pasa por los dos jugadores.", "Dos guardianes: 2 contra 2."],
    claves: ["Llevar el balón hacia el guardián para que salga.", "El compañero se separa: lejos del guardián, cerca de la portería.", "Pasar cuando el guardián está cerca."],
    errores: ["Pasar demasiado pronto, cuando el guardián aún no ha salido.", "El compañero se pega al que lleva el balón."],
  }),

  ejercicio({
    id: "pb-manos", cat: "prebenjamin", obj: "porteros",
    titulo: "Las manos del portero",
    objetivo: "Primeros blocajes: atrapar el balón raso con las dos manos y devolverlo con la mano.",
    dur: 10, jugadores: "1 portero + 2", material: { picas: 2, balones: 6, setas: 2 },
    zona: [0, 0, 12, 9],
    fichas: [
      seta(-3.5, 0), seta(-3.5, -3),
      pica(5, -2.5), pica(5, 2.5),
      L("p", 4, 0), C("e", -2, 0), C(2, -2, -3), B(-1.3, 0.1),
    ],
    balonEn: "ce",
    acciones: [
      pase("lp"),
      corre("c2", -1, -2.4), a(pase("c2")),
      corre("lp", 4.3, 0.9), a(tiro(5, 2)),
    ],
    pasos: [
      "El entrenador rueda el balón al cuerpo del portero, que lo atrapa con las dos manos.",
      "El compañero se acerca y el portero le devuelve el balón con la mano, rodando.",
      "El compañero chuta raso a un lado; el portero da un paso hacia el balón y se tira a por él.",
    ],
    facil: ["Balones rodando despacio y siempre al cuerpo."],
    dificil: ["Balones a media altura.", "El portero toca una pica antes de cada parada."],
    claves: ["Manos juntas formando una «W» y codos pegados.", "Ponerse detrás del balón, no a un lado.", "Caer de lado, nunca de frente."],
    errores: ["Intentar parar con los pies.", "Separar las manos y que se escape entre ellas."],
  }),

  ejercicio({
    id: "pb-estatuas", cat: "prebenjamin", obj: "calma",
    titulo: "Estatuas y pases suaves",
    objetivo: "Bajar pulsaciones con balón: conducción muy lenta, pases suaves y estiramientos jugando a las estatuas.",
    dur: 8, jugadores: "Todo el grupo", material: { balones: "1 por pareja", conos: 4 },
    zona: [0, 0, 15, 10],
    fichas: [
      cono(-7.5, -5), cono(7.5, -5), cono(-7.5, 5), cono(7.5, 5),
      L(1, -4, 0), L(2, 4, 0), L(3, 0, -3.5), B(-3.3, 0.2),
    ],
    balonEn: "l1",
    acciones: [
      conduce(-1, 2, [[-3, 2.5]]),
      pase("l2"),
      pase("l3"),
    ],
    pasos: [
      "Conducción andando, muy despacio, dibujando una curva.",
      "Pase suave al compañero; al pitido, todos estatuas estirando la pierna de atrás.",
      "El 2 se la pasa al 3 y se repite, estirando cada vez una parte del cuerpo.",
    ],
    facil: ["Sin balón: solo estatuas y estiramientos."],
    dificil: ["La estatua se hace sobre un pie, con el balón pisado."],
    claves: ["Respirar hondo en cada estatua.", "Pases cortos y con cariño, sin fuerza.", "Aprovechar para hablar de qué les ha gustado."],
    errores: ["Convertirlo en una carrera: es para bajar el ritmo."],
  }),
];
