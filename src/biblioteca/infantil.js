/* Infantil (12–13 años): paso al fútbol 11. Técnica con oposición y
   táctica básica: amplitud, apoyos, salir jugando, atacar el espacio. */
import { ejercicio, L, R, C, B, cono, seta, pica, mini, pase, corre, conduce, tiro, presiona, a } from "./base.js";

export default [
  ejercicio({
    id: "in-rondo", cat: "infantil", obj: "calentamiento",
    titulo: "Rondo 4 contra 1 a dos toques",
    objetivo: "Activación con balón: circular rápido, con dos toques como máximo, y orientar el control.",
    dur: 12, jugadores: "5 por rondo", material: { conos: 4, balones: 3, petos: 1 },
    zona: [0, 0, 11, 11],
    fichas: [
      cono(-5.5, -5.5), cono(5.5, -5.5), cono(-5.5, 5.5), cono(5.5, 5.5),
      L(1, -5, 0), L(2, 0, -5), L(3, 5, 0), L(4, 0, 5), R(1, -1.5, 0.5), B(-4.3, 0.2),
    ],
    balonEn: "l1",
    acciones: [
      pase("l2"), a(presiona("r1")),
      pase("l3"), a(presiona("r1")),
      pase("l1"), a(presiona("r1")),
    ],
    pasos: [
      "El 1 pasa al 2 y el defensor salta a presionarle.",
      "El 2, con un control orientado y un pase, la mueve al 3, lejos del defensor.",
      "El 3 cambia el juego al lado contrario (al 1). Si el defensor roba o el balón sale, cambia con quien falló.",
    ],
    facil: ["Tres toques.", "Rondo de 13 × 13 m."],
    dificil: ["Un toque.", "Dos defensores (4 contra 2)."],
    claves: ["Control orientado hacia donde se va a pasar.", "Cambiar de lado cuando el defensor se acerca.", "Moverse en la línea para abrir el pase."],
    errores: ["Pases entre las piernas del defensor sin mirar.", "Quedarse quieto en la línea."],
  }),

  ejercicio({
    id: "in-rombo", cat: "infantil", obj: "tecnica",
    titulo: "Pared y conducción en rombo",
    objetivo: "Pase y devolución de primeras (pared), atacando el espacio tras pasar.",
    dur: 15, jugadores: "6–8", material: { conos: 4, balones: 4 },
    zona: [0, 0, 24, 16],
    fichas: [
      cono(-10, 0), cono(0, -6), cono(10, 0), cono(0, 6),
      L(1, -10, 0), L(2, 0, -6), L(3, 10, 0), L(4, 0, 6), L(5, -11.5, 1.5), B(-9.3, 0.2),
    ],
    balonEn: "l1",
    acciones: [
      pase("l2"),
      corre("l1", 4, -2.5), a(pase("l1")),
      conduce(8.5, -0.4), a(corre("l2", -8.5, -1)),
      pase("l3"),
    ],
    pasos: [
      "El 1 pasa al 2 (cono de arriba).",
      "El 1 ataca el espacio y el 2 le devuelve de primeras: pared.",
      "El 1 conduce hasta el cono del 3 mientras el 2 va a la fila de salida.",
      "Pasa al 3, que empieza la pared con el 4 por el otro lado.",
    ],
    facil: ["Dos toques al devolver."],
    dificil: ["La pared se hace con la pierna menos hábil.", "Un defensor pasivo entre los conos."],
    claves: ["El primer pase, firme y al pie de fuera del 2.", "Atacar el espacio en diagonal, no en línea recta.", "Devolución por delante, al espacio."],
    errores: ["Pasar y esperar la devolución parado.", "Devolver al pie del que corre: tiene que frenar."],
  }),

  ejercicio({
    id: "in-salida", cat: "infantil", obj: "tactica",
    titulo: "Salir por el central contrario",
    objetivo: "Salida de balón: si presionan por un lado, el portero y los centrales cambian el juego al otro.",
    dur: 18, jugadores: "Portero + 4 contra 2", material: { conos: 6, balones: 8, petos: 2, porteria: 1 },
    zona: [-38, 0, 30, 46],
    fichas: [
      cono(-24, -22), cono(-24, -8), cono(-24, 8), cono(-24, 22),
      L("p", -50, 0), L(4, -43, -10), L(5, -43, 10), L(6, -37, 0), L(2, -34, -20), R(9, -39, 6), R(10, -33, -5), B(-49.3, 0.2),
    ],
    balonEn: "lp",
    acciones: [
      pase("l5"), a(presiona("r9")),
      pase("lp"),
      pase("l4"),
      conduce(-27, -10),
    ],
    pasos: [
      "El portero abre al central 5 y el delantero rival le presiona.",
      "El 5, con el delantero encima, devuelve al portero.",
      "El portero cambia el juego al otro central, el 4, que está libre.",
      "El 4 conduce hacia delante y supera la línea de conos: punto para el equipo que sale.",
    ],
    facil: ["Solo un defensor.", "Los rivales no pueden entrar al área."],
    dificil: ["Tres defensores (4 contra 3).", "Tiempo máximo: 10 segundos para superar la línea."],
    claves: ["Centrales muy abiertos, casi en la línea del área.", "El portero se ofrece siempre al lado del central.", "Si te tapan, el balón vuelve atrás y cambia de lado."],
    errores: ["Centrales demasiado juntos.", "Forzar el pase hacia delante con el rival encima."],
  }),

  ejercicio({
    id: "in-persecucion", cat: "infantil", obj: "fisico",
    titulo: "Persecución en conducción",
    objetivo: "Velocidad con balón y finalización con un perseguidor que sale detrás.",
    dur: 12, jugadores: "Por parejas", material: { balones: 8, conos: 4, miniporterias: 1 },
    zona: [0, 0, 26, 12],
    fichas: [cono(-12, -2), cono(-12, 2), cono(-9, 0), mini(12.5, 0), L(1, -11, 0.5), R(1, -12.5, -1.5), B(-10.3, 0.7)],
    balonEn: "l1",
    acciones: [
      conduce(-1, 0.5), a(corre("r1", -4.5, -0.5)),
      conduce(7.5, 1), a(presiona("r1")),
      tiro(12.5, -0.6),
    ],
    pasos: [
      "El 1 sale conduciendo; el perseguidor sale un segundo después desde 2 m atrás.",
      "El 1 acelera con toques largos y protege cuando el perseguidor llega a su altura.",
      "Tira a la miniportería antes de que le alcance. Descanso: el doble de lo que dura la carrera.",
    ],
    facil: ["El perseguidor sale desde más lejos."],
    dificil: ["Tiro solo con la pierna menos hábil.", "El perseguidor sale a la vez."],
    claves: ["Toques largos en espacio libre, cortos cuando llega el rival.", "Mirar la portería antes del último toque.", "Recuperación completa entre series."],
    errores: ["Conducir tan largo que el balón se escapa.", "Encadenar series sin descanso: deja de ser velocidad."],
  }),

  ejercicio({
    id: "in-centros", cat: "infantil", obj: "porteros",
    titulo: "Blocaje de centros y saque rápido",
    objetivo: "Salir a por el centro en el punto más alto y sacar con la mano para empezar el contraataque.",
    dur: 15, jugadores: "Porteros + 2 centradores + 1", material: { balones: 10, conos: 2, porteria: 1 },
    zona: [41, 0, 26, 52],
    fichas: [cono(38, -22), cono(38, 22), L("p", 51, 0), C(1, 39, -22), L(2, 34, 22), B(39.7, -21.8)],
    balonEn: "c1",
    acciones: [
      corre("lp", 48, -2.5), a(pase("lp")),
      pase("l2"),
      conduce(29, 23),
    ],
    pasos: [
      "El centrador envía un centro bombeado; el portero sale y lo atrapa arriba, con el brazo de fuera alto.",
      "Saca rápido con la mano al 2, abierto en la banda contraria.",
      "El 2 sale conduciendo: el contraataque empieza en el portero.",
    ],
    facil: ["Centros más cerrados, hacia el punto de penalti."],
    dificil: ["Un rematador que ataca el balón.", "Centros a los dos palos, alternando."],
    claves: ["Último paso con impulso de una pierna y rodilla arriba.", "Atrapar con las manos por delante de la cabeza.", "Mirar antes de sacar: el saque decide el contraataque."],
    errores: ["Quedarse en la línea de gol.", "Atrapar con el balón por detrás de la cabeza."],
  }),

  ejercicio({
    id: "in-falta", cat: "infantil", obj: "abp",
    titulo: "Falta lateral al primer palo",
    objetivo: "Centro tenso al primer palo con los rematadores arrancando desde atrás.",
    dur: 15, jugadores: "4 atacantes, 4 defensas y portero", material: { balones: 10, petos: 4, porteria: 1 },
    zona: [44, -8, 18, 34],
    fichas: [
      L(10, 36, -22), L(9, 41, -6), L(4, 40, 2), L(5, 41, 8),
      R(2, 44.5, -4), R(3, 44.5, 1), R(4, 44.5, 6), R("p", 51.5, 0), B(36.7, -21.8),
    ],
    balonEn: "l10",
    acciones: [
      corre("l9", 49.5, -3.5), a(corre("l4", 47, 0)), a(corre("l5", 47.5, 5)),
      pase("l9"),
      tiro(52.5, 1.2),
    ],
    pasos: [
      "Los rematadores arrancan a la vez desde atrás: el 9 al primer palo, el 4 al punto de penalti y el 5 al segundo palo.",
      "El 10 centra tenso al primer palo, entre la defensa y el portero.",
      "El 9 se anticipa y remata desviando. Los demás siguen la jugada por si hay rechace.",
    ],
    facil: ["Sin defensas.", "Falta más cerca del área."],
    dificil: ["Los defensas eligen zona o marca y no avisan.", "Señal en clave para elegir primer o segundo palo."],
    claves: ["Línea de salida fuera del área: llegar lanzado.", "Centro tenso y raso por delante del portero.", "Cada uno ataca una zona distinta."],
    errores: ["Esperar dentro del área parados.", "Dos rematadores al mismo sitio."],
  }),

  ejercicio({
    id: "in-pica", cat: "infantil", obj: "calma",
    titulo: "Pase de precisión a la pica",
    objetivo: "Golpeos suaves de precisión para bajar pulsaciones manteniendo la concentración.",
    dur: 8, jugadores: "Por parejas", material: { picas: "1 por pareja", balones: "1 por pareja" },
    zona: [0, 0, 16, 6],
    fichas: [pica(0, 0), L(1, -6, 0.4), L(2, 6, 0.4), B(-5.3, 0.6)],
    balonEn: "l1",
    acciones: [
      pase("l2"),
      pase("l1"),
      conduce(-1.2, 1.2), a(corre("l2", 3, -1.5)),
    ],
    pasos: [
      "El 1 pasa intentando que el balón pase rozando la pica.",
      "El 2 controla y devuelve buscando lo mismo. Cada toque a la pica, un punto.",
      "Tras cinco pases cada uno, se acercan andando, cambian de lado y estiran.",
    ],
    facil: ["Pica más cerca."],
    dificil: ["Con la pierna menos hábil.", "Con el exterior."],
    claves: ["Golpeo suave con el interior, mirando la pica.", "Respirar entre pases."],
    errores: ["Golpear fuerte: es precisión, no potencia."],
  }),
];
