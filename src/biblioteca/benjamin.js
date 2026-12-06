/* Benjamín (8–9 años): juego, coordinación y conducción. Primeras ideas de
   pasar y moverse, siempre jugando y con muchas repeticiones. */
import { ejercicio, L, R, C, B, cono, seta, pica, escalera, valla, mini, pase, corre, conduce, tiro, presiona, a } from "./base.js";

export default [
  ejercicio({
    id: "bj-pilla", cat: "benjamin", obj: "calentamiento",
    titulo: "Pilla-pilla con balón",
    objetivo: "Conducir protegiendo el balón y escapar con cambios de dirección; pasar para salvarse.",
    dur: 10, jugadores: "8–14", material: { balones: "1 por cada dos", setas: 4, petos: 2 },
    zona: [0, 0, 20, 20],
    fichas: [
      seta(-10, -10), seta(10, -10), seta(-10, 10), seta(10, 10),
      L(1, -6, -4), L(2, 5, -6), L(3, 5, 5), L(4, -6, 6), R(1, 0, 0), B(-5.3, -3.8),
    ],
    balonEn: "l1",
    acciones: [
      conduce(-2.5, -1.5), a(corre("l3", 2, 2)),
      presiona("r1"),
      conduce(-6, 4, [[-4.5, 1]]),
      pase("l4"),
    ],
    pasos: [
      "Todos se mueven por el cuadrado; los que tienen balón conducen. El pillador (con peto) está en el centro.",
      "El pillador sale a por el 1.",
      "El 1 se escapa con un cambio de dirección, protegiendo el balón con el cuerpo.",
      "Para salvarse se lo pasa a un compañero sin balón: quien tiene el balón no puede ser pillado.",
    ],
    facil: ["Más balones: casi todos conducen.", "El pillador anda deprisa, sin correr."],
    dificil: ["Dos pilladores.", "Solo se puede pasar con la pierna menos hábil."],
    claves: ["El cuerpo entre el pillador y el balón.", "Cambiar de dirección con el exterior.", "Pasar antes de que el pillador llegue, no cuando ya está encima."],
    errores: ["Huir mirando al suelo.", "Quedarse con el balón hasta que te pillan."],
  }),

  ejercicio({
    id: "bj-relevos", cat: "benjamin", obj: "tecnica",
    titulo: "Relevos en slalom",
    objetivo: "Conducción en slalom con los dos pies y entrega del balón al siguiente de la fila.",
    dur: 12, jugadores: "2 filas de 3–5", material: { picas: 5, conos: 2, balones: 2 },
    zona: [0, 0, 22, 9],
    fichas: [
      pica(-6, 0), pica(-3, 0), pica(0, 0), pica(3, 0), pica(6, 0), cono(-10, 0), cono(9.5, 0),
      L(1, -9, 0.6), L(2, -9.5, 3), L(3, -11.5, 3), B(-8.3, 0.8),
    ],
    balonEn: "l1",
    acciones: [
      conduce(8.5, 0, [[-6, 1.4], [-3, -1.4], [0, 1.4], [3, -1.4], [6, 1.4]]),
      conduce(-7, 3, [[6, 3.2], [-2, 3.4]]),
      pase("l2"),
      conduce(-3.5, 1.3, [[-6, -1.3]]),
    ],
    pasos: [
      "El 1 sale en slalom entre las picas, con toques cortos y los dos pies, hasta el cono del final.",
      "Vuelve conduciendo rápido por fuera de las picas.",
      "Entrega el balón con un pase al 2, que espera fuera de la línea de salida.",
      "El 2 sale en slalom. Gana la fila que termina primero sin tirar ninguna pica.",
    ],
    facil: ["Picas más separadas (4 m) o en línea recta, sin slalom."],
    dificil: ["Solo con el exterior del pie.", "Slalom con la pierna menos hábil y vuelta con la buena."],
    claves: ["Toques cortos cerca de cada pica.", "Interior para un lado, exterior para el otro.", "Levantar la vista al salir de la última pica."],
    errores: ["Balón demasiado largo: se salta picas.", "Usar solo la pierna buena."],
  }),

  ejercicio({
    id: "bj-triangulo", cat: "benjamin", obj: "tecnica",
    titulo: "Pasa y sigue en triángulo",
    objetivo: "Pase con el interior y control orientado; después de pasar, moverse.",
    dur: 12, jugadores: "4–6 por triángulo", material: { conos: 3, balones: 2 },
    zona: [0, 0, 14, 14],
    fichas: [
      cono(-5, 4), cono(5, 4), cono(0, -5),
      L(1, -5, 4), L(2, 5, 4), L(3, 0, -5), L(4, -6.5, 5), B(-4.3, 4.2),
    ],
    balonEn: "l1",
    acciones: [
      pase("l2"), a(corre("l1", 6.5, 5.3)),
      pase("l3"), a(corre("l2", 1.4, -6.3)),
      pase("l4"), a(corre("l3", -6.3, 6.4)),
    ],
    pasos: [
      "El 1 pasa al 2 y sigue a su pase: se coloca detrás del cono del 2.",
      "El 2 controla hacia el siguiente cono y pasa al 3; luego sigue a su pase.",
      "El 3 pasa al 4 y sigue. La rueda no para: pasar y correr.",
    ],
    facil: ["Dos toques obligatorios: controlar y pasar.", "Conos a 6 m."],
    dificil: ["Cambiar el sentido al pitido.", "A un toque."],
    claves: ["Control orientado: el primer toque ya apunta al siguiente cono.", "Pase raso y al pie bueno del compañero.", "Correr nada más pasar."],
    errores: ["Controlar hacia atrás y perder tiempo.", "Pasar y quedarse mirando."],
  }),

  ejercicio({
    id: "bj-circuito", cat: "benjamin", obj: "fisico",
    titulo: "Circuito de vallas y escalera con gol",
    objetivo: "Coordinación, saltos bajos y frecuencia de pies, acabando en tiro.",
    dur: 12, jugadores: "4–8", material: { vallas: 3, escalera: 1, miniporterias: 1, balones: 6 },
    zona: [0, 0, 22, 10],
    fichas: [
      valla(-7, 0), valla(-5.5, 0), valla(-4, 0), escalera(1, 0), mini(10, 0), cono(-10, 1.5),
      L(1, -9.5, 0), L(2, -10, 1.8), C("e", 6, -3.8), B(6.6, -3.6),
    ],
    balonEn: "ce",
    acciones: [
      corre("l1", -2, 0, [[-7, 0], [-5.5, 0], [-4, 0]]),
      corre("l1", 4.5, 0, [[-1, 0], [3, 0]]),
      pase("l1"),
      tiro(10, -0.7),
    ],
    pasos: [
      "El 1 salta las tres vallas con los pies juntos, cayendo suave.",
      "Cruza la escalera con un pie en cada hueco.",
      "El entrenador le pasa el balón al salir de la escalera.",
      "Controla y tira a la miniportería. Sale el 2.",
    ],
    facil: ["Sustituir las vallas por setas en el suelo."],
    dificil: ["Vallas a la pata coja.", "Escalera lateral.", "Tiro de primeras."],
    claves: ["Caer con las rodillas un poco dobladas.", "Brazos activos al saltar.", "Llegar equilibrado al balón antes de tirar."],
    errores: ["Tocar las vallas por mirar el balón.", "Llegar corriendo de más y no controlar."],
  }),

  ejercicio({
    id: "bj-rondo", cat: "benjamin", obj: "tactica",
    titulo: "Rondo 3 contra 1 en el cuadrado",
    objetivo: "Primer rondo: ocupar la esquina libre para que el compañero siempre tenga a quién pasar.",
    dur: 12, jugadores: "4 por cuadrado", material: { conos: 4, balones: 2, petos: 1 },
    zona: [0, 0, 10, 10],
    fichas: [
      cono(-5, -5), cono(5, -5), cono(-5, 5), cono(5, 5),
      L(1, -4.5, -4.5), L(2, 4.5, -4.5), L(3, -4.5, 4.5), R(1, 0, 0), B(-3.8, -4.3),
    ],
    balonEn: "l1",
    acciones: [
      pase("l2"), a(presiona("r1")),
      corre("l3", 4.5, 4.5), a(pase("l3")),
      corre("l1", -4.5, 4.5), a(pase("l1")), a(presiona("r1")),
    ],
    pasos: [
      "El 1 pasa al 2 y el defensor sale a por el 2.",
      "El 3 corre a la esquina libre (la de al lado del 2) y recibe.",
      "El 1 ocupa la esquina que deja el 3 y recibe de nuevo. Si el defensor toca el balón, cambia con quien falló.",
    ],
    facil: ["El defensor solo puede tapar, no robar.", "Cuadrado de 12 m."],
    dificil: ["Máximo dos toques.", "Cuadrado de 8 m."],
    claves: ["Siempre en una esquina libre, al lado del que tiene el balón.", "Pasar lejos del defensor.", "Moverse antes de que llegue el pase."],
    errores: ["Quedarse en la misma esquina que un compañero.", "Pasar por el centro, donde está el defensor."],
  }),

  ejercicio({
    id: "bj-blocaje", cat: "benjamin", obj: "porteros",
    titulo: "Blocaje raso y saque con la mano",
    objetivo: "Atrapar balones rasos, levantarse rápido y sacar con la mano al compañero.",
    dur: 12, jugadores: "1–2 porteros + 2", material: { picas: 2, balones: 6, setas: 2 },
    zona: [0, 0, 13, 11],
    fichas: [
      seta(3, -3), seta(3, 3),
      pica(5.5, -3), pica(5.5, 3),
      L("p", 4.5, 0), C("e", -4, -1), L(2, -1, 4.5), B(-3.3, -0.9),
    ],
    balonEn: "ce",
    acciones: [
      corre("lp", 4.6, -0.7), a(pase("lp")),
      corre("l2", -2, 3.6), a(pase("l2")),
      pase("ce"), a(tiro(5.5, 2.4)),
    ],
    pasos: [
      "El portero se coloca en la línea del balón; el entrenador chuta raso al cuerpo y el portero se agacha y atrapa con las dos manos.",
      "Se levanta y saca rodando con la mano al 2, que se ofrece abierto a la banda.",
      "El 2 devuelve al entrenador, que chuta de primeras a un lado: estirada.",
    ],
    facil: ["Balones lentos y siempre al cuerpo."],
    dificil: ["Dos porteros alternándose.", "Tiros a media altura."],
    claves: ["Rodilla al suelo de lado para que no pase entre las piernas.", "Mirar al compañero antes de sacar.", "Saque rodando, suave y al pie."],
    errores: ["Blocar con las piernas abiertas.", "Sacar sin mirar."],
  }),

  ejercicio({
    id: "bj-parejas", cat: "benjamin", obj: "calma",
    titulo: "Toques por parejas y estiramientos",
    objetivo: "Bajar el ritmo con pases suaves, control con la planta y estiramientos guiados.",
    dur: 8, jugadores: "Por parejas", material: { balones: "1 por pareja", conos: "2 por pareja" },
    zona: [0, 0, 10, 6],
    fichas: [cono(-4.5, 0), cono(4.5, 0), L(1, -3, 0), L(2, 3, 0), B(-2.3, 0.2)],
    balonEn: "l1",
    acciones: [
      pase("l2"),
      pase("l1"),
      conduce(1.8, 0.3),
    ],
    pasos: [
      "Pase suave con el interior al compañero.",
      "El 2 para con la planta y devuelve. Diez pases cada uno.",
      "El 1 se acerca conduciendo despacio y estiran juntos mientras el entrenador repasa la sesión.",
    ],
    facil: ["Pases con la mano, rodando."],
    dificil: ["Control con un pie y pase con el otro."],
    claves: ["Respirar despacio.", "Pases flojos y precisos.", "Estirar sin rebotes."],
    errores: ["Pases fuertes: no es una competición."],
  }),
];
