/* ================= CLUBES DE FÚTBOL DE MADRID =================
   Las sugerencias del campo "Nombre del club" al registrarse. No es un
   listado cerrado ni el censo oficial de la federación (la web de la RFFM no
   es accesible desde donde se montó esto): solo los clubes de Madrid capital
   y de la Comunidad de los que hay constancia. Nada inventado: un nombre
   parecido a uno real pero mal escrito acabaría creando un club duplicado.
   Si un club no está, se escribe y se crea igual. Para el listado completo
   hay que importar el de la federación.
   Orden alfabético por el nombre propio del club, sin contar las siglas de
   delante (CD, AD, CF, EF, UD…): "CD Canillas" va en la C, junto a "Canillas",
   y no en un bloque de doscientas "CD" seguidas. Ver ordenClub. */

const NOMBRES = [
  // Madrid capital
  "Real Madrid CF", "Club Atlético de Madrid", "Rayo Vallecano de Madrid", "Club Deportivo Chamartín Vergara 1995",
  "CD Canillas", "Sporting de Hortaleza", "CD Vicálvaro", "CD Moratalaz", "EF Concepción", "CD Puerta Bonita",
  "AD Unión Adarve", "Real CD Carabanchel", "CD Aluche", "CD Santa Ana", "CD Internacional de Madrid",
  "AD Complutense", "Club Estudiantes de Madrid", "AD Parque Coimbra", "CDE La Salle Colegio",
  "CDE CHAMARTIN F.C.", 
  // Zona norte
  "UD San Sebastián de los Reyes", "CD Alcobendas Sport", 
  "CD Paracuellos Antamira", 
  // Zona este y Corredor del Henares
  "CD Avance", "Torrejón CF", "CDE Torrejón CF", "CD Coslada", 
  "CD Arganda", "CD Cristo de Rivas", 
  // Zona sur
  "Getafe CF", "CD Leganés", "AD Alcorcón", "CD Móstoles URJC", 
  "CD Lugo Fuenlabrada", "CD Parla", "AD Pinto", "Atlético Pinto", "Real Aranjuez CF", 
  
  // Zona oeste y sierra
  "EF Las Rozas", "Las Rozas CF", "CF Rayo Majadahonda", "CD Boadilla",
  "AD Villaviciosa de Odón", "CDA Navalcarnero", "CD Galapagar", "CU Collado Villalba",
  
  // Los que ya estaban en la app (v3.9.9 y antes)
  "Club Deportivo Chamartín Vergara 1995", "Club Atlético de Madrid", "Sporting de Hortaleza", "Rayo Vallecano de Madrid", "Getafe CF", "CD Leganés", "AD Alcorcón", "EF Las Rozas", "CD Canillas", "AD Complutense", "CD Aluche", "Club Estudiantes de Madrid", "AD Colonia Moscardó", "CD Ciudad de Móstoles", "UD San Sebastián de los Reyes", "CD Parla", "Fuenlabrada CF", "CDE Torrejón CF", "AD Pinto", "CD Boadilla", "Real Sociedad Deportiva Alcalá", "CD Numancia de Tres Cantos", "AD Ciempozuelos", "CD Villaverde", "AD Nuevo Versalles", "CD Estrella Roja", "CD Ursaria", "UD San Fernando de Henares", "CD Pozuelo de Alarcón", "Rivas Fútbol Club", "AD Nuevo Boadilla", "CD Guadalajara Villaverde", "CD Trival Valderas", "Atlético Pinto", "CD Cristo de Rivas", "Torrejón CF", "AD Parque Coimbra", "CDE La Salle Colegio", "Real Madrid CF",
];

/* Siglas de la forma jurídica que van delante del nombre y no cuentan para
   ordenar (con o sin puntos). */
const SIGLAS = /^(club deportivo elemental|club deportivo|club|escuela de futbol|agrupacion deportiva|union deportiva|club de futbol|cde|cdf|cda|cd|ad|cf|ef|ud|cu|rsd|sd|cdb|cp|af)\.?\s+/;
const sinTildes = (v) => String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const ordenClub = (nombre) => sinTildes(nombre).replace(/\./g, "").replace(/\s+/g, " ").trim().replace(SIGLAS, "");

/* Sin repetidos (mismo nombre con otras mayúsculas, tildes o puntos) y en
   orden alfabético por el nombre propio. */
const vistos = new Set();
export const CLUBES_MADRID = NOMBRES.filter((n) => {
  const k = sinTildes(n).replace(/\./g, "").replace(/\s+/g, " ").trim();
  if (vistos.has(k)) return false;
  vistos.add(k);
  return true;
}).sort((a, b) => ordenClub(a).localeCompare(ordenClub(b), "es") || a.localeCompare(b, "es"));
