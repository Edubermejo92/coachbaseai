/* Ataque o defensa: qué fase del juego trabaja cada ejercicio y qué se busca
   en ella. `ataque` y `defensa` son el objetivo en esa fase; si hay los dos,
   el ejercicio es de ataque y defensa (hay oposición que también aprende). */
const A = (ataque) => ({ ataque });
const D = (defensa) => ({ defensa });
const AD = (ataque, defensa) => ({ ataque, defensa });

export const FASES_EJERCICIO = {
  /* prebenjamín */
  "pb-semaforos": A("Conducir con el balón controlado y la cabeza levantada para ver el espacio libre."),
  "pb-puente": A("Pasar con precisión al compañero por el hueco."),
  "pb-escalera": A("Coordinar los apoyos para llegar equilibrado al tiro."),
  "pb-guardian": AD("Si el guardián sale, pasar al compañero libre y tirar.", "El guardián sale a por el balón y tapa el pase al compañero."),
  "pb-manos": D("Proteger la portería: atrapar el balón con las dos manos sin dejar rechace."),
  "pb-estatuas": A("Pase suave al pie del compañero y control con la planta."),
  /* benjamín */
  "bj-pilla": AD("Proteger el balón con el cuerpo y escapar cambiando de dirección.", "El pillador encierra al que conduce contra la línea."),
  "bj-relevos": A("Conducir rápido con los dos pies sin que se escape el balón."),
  "bj-triangulo": A("Pasar y moverse enseguida para volver a ofrecerse."),
  "bj-circuito": A("Llegar coordinado y equilibrado al remate."),
  "bj-rondo": AD("Ocupar la esquina libre para tener siempre línea de pase.", "Tapar la línea de pase más cercana al balón."),
  "bj-blocaje": D("Atrapar sin rechace y empezar el ataque con un saque rápido."),
  "bj-parejas": A("Pase y control con precisión, sin prisa."),
  /* alevín */
  "al-carrera": A("Pasar al espacio, por delante del compañero que corre."),
  "al-puertas": A("Orientar el control hacia el espacio libre antes de que llegue el rival."),
  "al-3contra2": AD("Fijar al defensor y soltar al compañero libre para finalizar.", "Los dos defensas se ayudan: uno sale al balón y el otro cubre."),
  "al-duelo": AD("Ganar la posición y proteger el balón hasta tirar.", "Llegar antes y defender perfilado, sin entrar a lo loco."),
  "al-desvio": D("Llegar a tiempo al tiro moviéndose con pasos laterales."),
  "al-corner": A("Cambiar el ángulo del centro y llegar al remate con ventaja."),
  "al-rueda": A("Salir al encuentro del balón y pasar con la pierna menos hábil."),
  /* infantil */
  "in-rondo": AD("Circular rápido, lejos del defensor.", "Presionar al que recibe y tapar el pase por dentro."),
  "in-rombo": A("Pared y ataque del espacio después de pasar."),
  "in-salida": AD("Salir jugando por el lado libre cuando presionan por uno.", "El delantero presiona en curva para llevar la salida a un lado."),
  "in-persecucion": AD("Velocidad con balón y finalización antes de que llegue el rival.", "Perseguir sin rendirse hasta el último toque."),
  "in-centros": D("Dominar el área en los centros y empezar el contraataque."),
  "in-falta": A("Atacar el primer palo llegando lanzado desde atrás."),
  "in-pica": A("Precisión en el golpeo."),
  /* cadete */
  "ca-largo": A("Combinar en corto para lanzar en largo y llegar al apoyo."),
  "ca-recorte": AD("Superar al defensor con un recorte y golpear desde fuera.", "El defensor no se lanza: espera el recorte perfilado."),
  "ca-tercer": AD("Encontrar al tercer hombre a la espalda de la línea rival.", "El que salta a presionar deja espalda: el de al lado la cierra."),
  "ca-6segundos": D("Presión inmediata tras pérdida para robar en menos de 6 segundos."),
  "ca-achicar": D("Reducir el ángulo y aguantar de pie hasta el tiro."),
  "ca-segundo": A("Liberar al rematador del segundo palo con un bloqueo."),
  "ca-trote": A("Pase y conducción a ritmo suave."),
  /* juvenil */
  "ju-rondo52": AD("Romper la línea de presión con el pase entre los dos defensores.", "Los dos defensores juntos cierran el pase interior y salen rápido tras robar."),
  "ju-orientacion": A("Cambiar el juego y atacar el lado débil."),
  "ju-presion": D("Presión alta: llevar la salida rival a la banda y robar en el pase al lateral."),
  "ju-transicion": A("Atacar rápido tras robar, antes de que el rival se reorganice."),
  "ju-esfuerzos": A("Llegar al remate tras sprint y cambio de dirección."),
  "ju-pies": A("Salir jugando desde el portero hacia el lado libre de la presión."),
  "ju-frontal": A("Engañar a la barrera y disparar sin oposición."),
  "ju-circulacion": A("Circular con apoyos y cambios de lado a ritmo bajo."),
  /* senior */
  "se-estrella": A("Apoyo de cara, descarga de primeras y pase largo."),
  "se-centro": A("Centro tras conducción y llegada de dos rematadores a dos alturas."),
  "se-bloque": D("Bascular como bloque hacia el balón y cerrar el cambio de juego."),
  "se-contra": A("Contraataque: primer pase hacia delante y ataque del área en pocos toques."),
  "se-reducido": AD("Usar al comodín y atacar la portería libre.", "Presión inmediata tras pérdida en espacio reducido."),
  "se-espalda": D("Proteger la espalda de la defensa saliendo de la portería."),
  "se-cornerdef": D("Defender el córner con zona y marcas, despejar lejos y salir en bloque."),
  "se-rueda": A("Golpeos largos suaves y conducción al trote."),
};

export const FASES = {
  ataque: { n: "Ataque", icono: "⚔" },
  defensa: { n: "Defensa", icono: "🛡" },
  ambas: { n: "Ataque y defensa", icono: "⚔🛡" },
};
export const faseDe = (f = {}) => (f.ataque && f.defensa ? "ambas" : f.defensa ? "defensa" : "ataque");
