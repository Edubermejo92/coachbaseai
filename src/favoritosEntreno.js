import { useEffect, useMemo, useReducer } from "react";

const textos = {
  es:["Favoritos","Añadir a favoritos","Quitar de favoritos","Marca con la estrella una sesión o plantilla para verla aquí.","Pendiente de sincronizar","¿Cargar este entrenamiento en el planificador? Sustituirá los cambios sin guardar.","Guardar y añadir a favoritos"],
  en:["Favourites","Add to favourites","Remove from favourites","Star a session or template to see it here.","Waiting to sync","Load this session in the planner? Unsaved changes will be replaced.","Save and add to favourites"],
  fr:["Favoris","Ajouter aux favoris","Retirer des favoris","Touchez l’étoile d’une séance ou d’un modèle pour le retrouver ici.","En attente de synchronisation","Charger cette séance dans le planning ? Les modifications non enregistrées seront remplacées.","Enregistrer et ajouter aux favoris"],
  de:["Favoriten","Zu Favoriten hinzufügen","Aus Favoriten entfernen","Markiere eine Einheit oder Vorlage mit dem Stern, um sie hier zu sehen.","Synchronisierung ausstehend","Training in den Planer laden? Ungespeicherte Änderungen werden ersetzt.","Speichern und zu Favoriten hinzufügen"],
  pt:["Favoritos","Adicionar aos favoritos","Remover dos favoritos","Marca uma sessão ou modelo com a estrela para o veres aqui.","A aguardar sincronização","Carregar este treino no planeador? As alterações não guardadas serão substituídas.","Guardar e adicionar aos favoritos"]
};
export function textosFavoritos(lang) {
  const [titulo,poner,quitar,vacio,pendiente,reemplazar,guardar] = textos[lang] || textos.es;
  return {titulo,poner,quitar,vacio,pendiente,reemplazar,guardar};
}

export function claveFavoritos(s) {
  if (!s) return "";
  return "cb_fav_entreno:" + JSON.stringify([s.email === "demo" ? "demo" : s.userId || s.email, s.team?.rec || s.team?.id || ""]);
}

// Cola por cuenta y equipo. Una respuesta de lectura tardía no puede desmarcar
// una estrella recién pulsada. Solo se reintenta el último estado de cada id.
export function crearFavoritos(clave, nube, refrescar) {
  let ids = new Set(), pendientes = new Map(), activo = false, ocupado = false;
  try {
    const cache = JSON.parse(localStorage.getItem(clave));
    if (Array.isArray(cache?.ids)) ids = new Set(cache.ids);
    if (Array.isArray(cache?.pendientes)) pendientes = new Map(cache.pendientes);
  } catch { /* Sin almacenamiento local aún se puede usar la nube. */ }
  const avisar = () => {
    try { localStorage.setItem(clave, JSON.stringify({ids:[...ids],pendientes:[...pendientes]})); } catch {}
    refrescar();
  };
  const cambiar = (id,valor) => valor ? ids.add(id) : ids.delete(id);
  async function sincronizar(leer = true) {
    if (!activo || !nube || ocupado) return;
    ocupado = true;
    try {
      if (leer) {
        const remotos = await nube();
        if (!activo) return;
        ids = new Set(remotos);
        pendientes.forEach((valor,id)=>cambiar(id,valor));
        avisar();
      }
      while (activo && pendientes.size) {
        const [id,valor] = pendientes.entries().next().value;
        const disponible = await nube({rec:id,marcado:valor});
        if (!activo) return;
        if (pendientes.get(id) === valor) {
          pendientes.delete(id);
          if (!disponible) ids.delete(id);
        }
        avisar();
      }
    } catch { /* Se conserva la cola hasta recuperar la conexión. */ }
    finally { ocupado = false; }
  }
  return {
    tiene:id=>ids.has(id),
    lista:sesiones=>sesiones.filter(p=>ids.has(p.rec)),
    pendiente:()=>pendientes.size > 0,
    marcar(id,valor) {
      if (!id || !activo || ids.has(id) === valor) return;
      cambiar(id,valor);
      if (nube) pendientes.set(id,valor);
      avisar();
      sincronizar(false);
    },
    iniciar() {
      activo = true;
      const recargar = () => sincronizar();
      window.addEventListener("online",recargar);
      window.addEventListener("focus",recargar);
      recargar();
      return () => {
        activo = false;
        window.removeEventListener("online",recargar);
        window.removeEventListener("focus",recargar);
      };
    }
  };
}

export function useFavoritosEntreno(session, habilitado, consultar) {
  const [,refrescar] = useReducer(n=>n+1,0);
  const clave = claveFavoritos(session);
  const equipo = habilitado && session?.email !== "demo" && !session?.sinServidor && session?.team?.rec;
  const favoritos = useMemo(()=>crearFavoritos(clave,equipo ? cambio=>consultar(equipo,cambio) : null,refrescar),[clave,equipo,consultar]);
  useEffect(()=>favoritos.iniciar(),[favoritos]);
  return favoritos;
}
