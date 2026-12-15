// Solo consultas del catálogo. Ningún texto de fichas, equipos o usuarios.
export const amazonES = consulta => `https://www.amazon.es/s?k=${encodeURIComponent(consulta)}&tag=coachai-21`;
export const categorias = ["personal", "entreno", "porteria"];
export const idiomas = ["es", "en", "fr", "pt", "de"];
export const productos = [
  ["camiseta de fútbol personalizada nombre y dorsal", "Camiseta con nombre y dorsal", "Custom name and number shirt", "Comprueba la tabla de tallas y el límite de letras antes de elegir el dorsal.", "Check sizing and the character limit before picking a number."],
  ["espinilleras fútbol personalizadas nombre", "Espinilleras personalizadas", "Personalised shin guards", "Mide la distancia entre la rodilla y el tobillo para elegir la talla.", "Measure from knee to ankle to choose the right size."],
  ["bolsa botas fútbol personalizada iniciales", "Botero con iniciales", "Monogrammed boot bag", "Busca un compartimento ventilado y espacio para las dos botas.", "Look for a ventilated compartment with room for both boots."],
  ["botella deportiva fútbol personalizada nombre", "Botella con nombre", "Personalised water bottle", "Elige un cierre hermético y una boca ancha para facilitar la limpieza.", "Choose a leakproof cap and a wide opening for easy cleaning."],
];

// Una selección nueva cada miércoles. El enlace del aviso identifica solo
// la sección, nunca el usuario ni el producto.
export function indiceSemana(fecha) {
  return Math.floor((Date.parse(fecha + "T00:00:00Z") - Date.UTC(2026, 0, 7)) / 604800000);
}
export function avisoMaterial(categoria, idioma) {
  const textos = {
    es: ["Publicidad · CoachBase AI", "Ideas para personalizar tu equipación", "Material para tus entrenamientos", "Equipamiento de portería", "Enlaces de afiliado. Baja en Mi cuenta."],
    en: ["Ad · CoachBase AI", "Personalised football gear", "Training equipment", "Goalkeeping essentials", "Affiliate links. Opt out in My account."],
    fr: ["Publicité · CoachBase AI", "Équipement personnalisé", "Matériel d’entraînement", "Équipement de gardien", "Liens affiliés. Désactivation dans Mon compte."],
    pt: ["Publicidade · CoachBase AI", "Equipamento personalizado", "Material de treino", "Material de guarda-redes", "Links de afiliado. Desative em A minha conta."],
    de: ["Werbung · CoachBase AI", "Personalisierte Ausrüstung", "Trainingszubehör", "Torwartausrüstung", "Affiliate-Links. In Mein Konto abbestellen."],
  };
  if (!categorias.includes(categoria) || !idiomas.includes(idioma)) return null;
  const t = textos[idioma];
  return { titulo: t[0], cuerpo: t[1 + categorias.indexOf(categoria)] + ". " + t[4],
    url: "/?material=seleccion", tag: "cb-material" };
}
