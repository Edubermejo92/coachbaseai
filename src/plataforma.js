/* ============================================================
   La web dentro de la app de iPhone (Capacitor)
   ------------------------------------------------------------
   La misma web de Netlify se empaqueta dentro de la app nativa (ios/). Ahí
   la página no vive en https://coachbase-ai.netlify.app sino en
   capacitor://localhost, y eso rompe cuatro cosas que en la web van solas.
   Todo se arregla aquí, en un único sitio, y SOLO dentro de la app: en el
   navegador este módulo no cambia nada.

   1. El servidor. Las llamadas son relativas (/.netlify/functions/…): en la
      app irían a capacitor://localhost. Se reescriben a la web pública
      (el servidor acepta ese origen: ver CORS en netlify/lib/cors.mts).
   2. Enlaces que se comparten (retransmisión en directo, ficha del rival):
      con window.location.origin saldría capacitor://localhost, que no abre
      nadie. Se construyen con `urlPublica()`.
   3. Descargas. En una app de iPhone un <a download> o un blob: no hacen
      nada. Se guarda el archivo en el iPhone y se abre la hoja de compartir
      de iOS (Guardar en Archivos, Guardar vídeo, WhatsApp…).
   4. Páginas sueltas (/privacidad, /eliminar-cuenta, /vivo…): dentro de la
      app no tendrían botón de volver. Se abren en Safari.

   Además decide qué NO se enseña en iOS (ver VENTAS): Apple no permite
   vender suscripciones digitales fuera de su sistema de compras desde la
   app, ni enlazar a la compra en la web (guía 3.1.1).
   ============================================================ */
import { Capacitor } from "@capacitor/core";

export const ES_NATIVA = (() => { try { return Capacitor.isNativePlatform(); } catch { return false; } })();
export const PLATAFORMA = (() => { try { return Capacitor.getPlatform(); } catch { return "web"; } })();
export const ES_IOS = ES_NATIVA && PLATAFORMA === "ios";

/* La web pública, que es también donde vive el servidor. */
export const ORIGEN_PUBLICO = "https://coachbase-ai.netlify.app";

/* En iOS no se vende nada dentro de la app: ni planes, ni precios, ni
   «Hazte PRO», ni enlaces al pago de la web. Quien ya tiene PRO (de su club
   o de la web) lo sigue teniendo al entrar. Si algún día se venden
   suscripciones dentro de la app, tendrá que ser con las compras de Apple
   (StoreKit) y entonces esto se vuelve a abrir. */
export const VENTAS = !ES_IOS;

/* Dirección para compartir o abrir fuera de la app. */
export const urlPublica = (ruta = "/") => {
  const r = String(ruta || "/");
  if (ES_NATIVA) return ORIGEN_PUBLICO + (r.startsWith("/") ? r : `/${r}`);
  try { return window.location.origin + (r.startsWith("/") ? r : `/${r}`); } catch { return ORIGEN_PUBLICO + r; }
};

/* Una ruta relativa al servidor → absoluta en la app. Se deja exportada
   para las pruebas. */
export const urlServidor = (u, nativa = ES_NATIVA) =>
  nativa && typeof u === "string" && u.startsWith("/.netlify/") ? ORIGEN_PUBLICO + u : u;

/* ¿Es un enlace a una página suelta de la web (no a la propia app)? */
export const esPaginaSuelta = (ruta) => /^\/(privacidad|eliminar-cuenta|vivo|documents|condiciones)(\/|$|\?)/.test(String(ruta || ""));

const nombreSeguro = (n) => String(n || "archivo").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "archivo";

const aBase64 = (blob) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1] || "");
  r.onerror = () => mal(r.error);
  r.readAsDataURL(blob);
});

/* Guarda archivos en la caché de la app y devuelve sus rutas para la hoja
   de compartir. */
const guardarEnCache = async (archivos) => {
  const { Filesystem, Directory } = await import("@capacitor/filesystem");
  const uris = [];
  for (const f of archivos) {
    const { uri } = await Filesystem.writeFile({
      path: `compartir/${Date.now()}-${nombreSeguro(f.name)}`,
      data: await aBase64(f), directory: Directory.Cache, recursive: true,
    });
    uris.push(uri);
  }
  return uris;
};

/* La hoja de compartir de iOS con lo que sea: texto, enlace y/o archivos. */
export const compartirNativo = async ({ title, text, url, files } = {}) => {
  const { Share } = await import("@capacitor/share");
  const uris = files?.length ? await guardarEnCache(files) : undefined;
  await Share.share({ title: title || undefined, text: text || undefined, url: url || undefined, files: uris, dialogTitle: title || undefined });
};

/* Lo que antes era una descarga: se baja el contenido (blob:, data: o una
   URL) y se ofrece con la hoja de compartir. */
export const descargarNativo = async (href, nombre) => {
  const resp = await fetch(href);
  const blob = await resp.blob();
  const file = new File([blob], nombreSeguro(nombre || "archivo"), { type: blob.type || "application/octet-stream" });
  await compartirNativo({ title: file.name, files: [file] });
};

let instalada = false;
export const instalarPlataforma = () => {
  if (!ES_NATIVA || instalada || typeof window === "undefined") return;
  instalada = true;
  try { document.documentElement.classList.add("app-nativa", `app-${PLATAFORMA}`); } catch { /* noop */ }
  /* Márgenes del iPhone (barra de inicio abajo): la app ya usa
     env(safe-area-inset-*), que solo vale algo con viewport-fit=cover. La
     barra de estado de arriba no tapa nada: la vista web empieza debajo
     (StatusBar.overlaysWebView = false en capacitor.config.json). */
  try {
    const vp = document.querySelector('meta[name="viewport"]');
    if (vp && !/viewport-fit/.test(vp.content)) vp.content = `${vp.content}, viewport-fit=cover`;
  } catch { /* noop */ }

  /* 1. Servidor */
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = (u, init) => fetchOriginal(urlServidor(u), init);

  /* 3. Descargas hechas con código: a.href = blob; a.download = …; a.click() */
  const clickOriginal = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function clickNativo() {
    if (this.hasAttribute("download") && this.href) {
      descargarNativo(this.href, this.getAttribute("download") || "").catch(() => {});
      return;
    }
    return clickOriginal.call(this);
  };
  /* … y las que son un enlace en pantalla, y 4. páginas sueltas */
  document.addEventListener("click", (e) => {
    const a = e.target?.closest?.("a[href]");
    if (!a) return;
    if (a.hasAttribute("download")) {
      e.preventDefault();
      descargarNativo(a.href, a.getAttribute("download") || "").catch(() => {});
      return;
    }
    let destino;
    try { destino = new URL(a.getAttribute("href"), window.location.href); } catch { return; }
    if (destino.origin === window.location.origin && esPaginaSuelta(destino.pathname)) {
      e.preventDefault();
      window.open(ORIGEN_PUBLICO + destino.pathname + destino.search + destino.hash, "_blank");
    }
  }, true);

  /* La hoja de compartir del sistema, también para lo que ya usa
     navigator.share (alineación, vídeos de la pizarra…). */
  try {
    Object.defineProperty(navigator, "share", { configurable: true, value: (datos) => compartirNativo(datos || {}) });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  } catch { /* noop */ }
};
