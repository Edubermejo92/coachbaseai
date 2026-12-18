import { getStore } from "@netlify/blobs";

// Una clave por marca para que dos dispositivos no sobrescriban toda la lista.
// La sesión firmada determina el propietario. No se copian ejercicios ni datos de jugadores.
const almacen = () => getStore({name:"favoritos-entreno",consistency:"strong"});

export async function favoritosEntreno(usuario:string, equipo:string) {
  const prefix = usuario + "/" + equipo + "/";
  const {blobs} = await almacen().list({prefix});
  return blobs.filter(b=>b.key.startsWith(prefix)).map(b=>b.key.slice(prefix.length));
}

export async function marcarEntreno(usuario:string, equipo:string, rec:string, marcado:boolean) {
  const clave = [usuario,equipo,rec].join("/");
  if (marcado) await almacen().set(clave,"1");
  else await almacen().delete(clave);
}

export async function limpiarFavoritosEntreno(usuario:string) {
  const store = almacen();
  const {blobs} = await store.list({prefix:usuario+"/"});
  for (const {key} of blobs) await store.delete(key);
}
