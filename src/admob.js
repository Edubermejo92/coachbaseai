/* ============================================================
   AdMob en la app de iPhone (Capacitor)
   ------------------------------------------------------------
   PREPARADO PERO APAGADO. Sin VITE_ADMOB_IOS_BANNER_ID no se pide nada a
   Google y todas las funciones de aquí no hacen nada. En la web no se usa
   nunca (allí iría AdSense: ver AdBanner en App.jsx).

   A quién se le enseña: lo decide `verPublicidad` en App.jsx (solo el plan
   gratis del entrenador sin club; nunca familias, jugadores, clubes, PRO,
   prueba ni el Chamartín). Este módulo solo pinta o quita el banner.

   Criterios fijados a propósito:
   - Anuncios NO personalizados (npa): la app guarda datos de menores y no
     queremos perfilar a nadie con ella. Por eso tampoco se pide el permiso
     de seguimiento de iOS (ATT) ni se usa el IDFA.
   - Contenido apto para todos los públicos (maxAdContentRating General).
   - Consentimiento RGPD con el formulario de Google (UMP) antes de pedir el
     primer anuncio; si Google dice que no se pueden pedir, no se pide.
   - Un solo banner abajo. El hueco que ocupa se publica en la variable CSS
     --admob-alto para que la barra inferior y el contenido suban y el
     anuncio no tape nada (ver index.css de App.jsx).

   Para encenderlo (ver ACCIONES_FUTURAS.md):
   1. Crear la app y un bloque de anuncios «Banner» en AdMob.
   2. Poner el ID de la APP en ios/App/App/Info.plist (GADApplicationIdentifier,
      hoy lleva el de pruebas de Google) y el del BLOQUE en Netlify como
      VITE_ADMOB_IOS_BANNER_ID. Compilar en Xcode.
   3. Mientras se prueba, VITE_ADMOB_PRUEBAS=1 fuerza anuncios de prueba.
   ============================================================ */
import { ES_IOS } from "./plataforma.js";

const BANNER_ID = String(import.meta.env?.VITE_ADMOB_IOS_BANNER_ID || "").trim();
const PRUEBAS = String(import.meta.env?.VITE_ADMOB_PRUEBAS || "") === "1";

/* Encendido solo en la app de iPhone y con un ID de bloque real. */
export const ADMOB_ACTIVO = ES_IOS && /^ca-app-pub-\d+\/\d+$/.test(BANNER_ID);

let plugin = null;          // el módulo se carga con import() solo si hace falta
let preparado = null;       // promesa de initialize + consentimiento
let visible = false;
let quitarOyente = null;

const fijarAlto = (px) => {
  try { document.documentElement.style.setProperty("--admob-alto", `${Math.max(0, Math.round(px || 0))}px`); } catch { /* sin DOM */ }
};

async function preparar() {
  if (!ADMOB_ACTIVO) return false;
  if (!preparado) {
    preparado = (async () => {
      plugin = await import("@capacitor-community/admob");
      const { AdMob, MaxAdContentRating, AdmobConsentStatus } = plugin;
      await AdMob.initialize({
        initializeForTesting: PRUEBAS,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
        maxAdContentRating: MaxAdContentRating.General,
      });
      /* RGPD: Google decide si en este país hace falta preguntar. */
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
        info = await AdMob.showConsentForm();
      }
      if (!info.canRequestAds) return false;
      const { BannerAdPluginEvents } = plugin;
      const h = await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (t) => fijarAlto(t?.height));
      quitarOyente = () => h.remove();
      return true;
    })().catch(() => false);
  }
  return preparado;
}

/* Enseña el banner (idempotente). */
export async function mostrarBanner() {
  if (!ADMOB_ACTIVO || visible) return;
  const ok = await preparar();
  if (!ok || visible) return;
  const { AdMob, BannerAdPosition, BannerAdSize } = plugin;
  try {
    await AdMob.showBanner({
      adId: BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      npa: true,
      isTesting: PRUEBAS,
    });
    visible = true;
  } catch { fijarAlto(0); }
}

/* Quita el banner y devuelve el hueco (al pasar a PRO, cerrar sesión…). */
export async function ocultarBanner() {
  if (!ADMOB_ACTIVO || !plugin) return;
  try { await plugin.AdMob.removeBanner(); } catch { /* no había banner */ }
  visible = false;
  fijarAlto(0);
}

/* Para el enlace «Privacidad de los anuncios» que exige Google en el EEE. */
export async function abrirOpcionesPrivacidad() {
  if (!ADMOB_ACTIVO || !(await preparar())) return;
  try { await plugin.AdMob.showPrivacyOptionsForm(); } catch { /* no disponible */ }
}

export const _soloPruebas = { quitarOyente: () => quitarOyente?.() };
