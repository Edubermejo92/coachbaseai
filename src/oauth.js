/* Acceso con Google y Apple (Sign in with Google / Sign in with Apple).
   Solo el FRONTEND: pide el id_token al proveedor y lo manda al servidor
   (/.netlify/functions/airtable, action "oauth"), que es quien lo verifica
   contra Google / Apple y quien crea la sesión firmada. Nunca se confía
   solo en lo que dice el cliente: un id_token inventado no pasa la
   verificación del servidor y no entra nadie.
   No usa Supabase Auth: el login propio (PBKDF2 + sesiones firmadas) sigue
   intacto, y una cuenta OAuth es una cuenta normal del plan gratis. */

import { ES_NATIVA, ES_IOS } from "./plataforma.js";

const AIR = "/.netlify/functions/airtable";

/* Client IDs públicos (no son secretos: van en el HTML/JS que descarga
   cualquiera). Se ponen en Netlify como variables VITE_* para que el build
   las incruste; sin ellas el botón de ese proveedor no se muestra. */
/* `import.meta.env` lo sustituye Vite al construir por un objeto con las
   variables; en Node (pruebas) no existe y queda {}. No usar `typeof
   import.meta`: deja un import.meta suelto en el paquete final. */
const ENV = import.meta.env || {};
export const OAUTH_GOOGLE_CLIENT_ID = ENV.VITE_GOOGLE_CLIENT_ID || "";
export const OAUTH_APPLE_CLIENT_ID = ENV.VITE_APPLE_CLIENT_ID || "";
/* Apple exige una redirect URI registrada en el Service ID, aunque se use
   popup: tiene que ser la URL pública de la app. */
export const OAUTH_APPLE_REDIRECT_URI =
  ENV.VITE_APPLE_REDIRECT_URI ||
  (typeof window !== "undefined" ? window.location.origin : "https://coachbase-ai.netlify.app");

/* En la WEB (en la app nativa no: ahí va oauthNativoDisponible). */
export const oauthDisponible = (provider) =>
  provider === "google" ? !!OAUTH_GOOGLE_CLIENT_ID : provider === "apple" ? !!OAUTH_APPLE_CLIENT_ID : false;

/* ---------------- En la app de iPhone ----------------
   Dentro de la app NO valen los botones de la web: Google bloquea su
   inicio de sesión dentro de vistas web empotradas, y el de Apple por
   JavaScript abre una ventana que la app no sabe cerrar. Se usan los
   nativos (@capgo/capacitor-social-login): la hoja de Apple del sistema y
   el SDK de Google para iOS. El servidor verifica el token igual que el de
   la web; lo único que cambia es su destinatario (el Bundle ID para Apple,
   el ID de cliente iOS para Google: ver audienciasApple/Google).
   Regla de Apple (4.8): si se ofrece Google, se ofrece Apple. Aquí Apple
   está siempre en iOS, y Google solo si se ha configurado su ID de cliente
   de iOS (VITE_GOOGLE_IOS_CLIENT_ID) además del de la web. */
export const APPLE_BUNDLE_ID = "com.ebldigital.coachbaseai";
export const OAUTH_GOOGLE_IOS_CLIENT_ID = ENV.VITE_GOOGLE_IOS_CLIENT_ID || "";
export const oauthNativoDisponible = (provider, { nativa = ES_NATIVA, ios = ES_IOS, googleIos = OAUTH_GOOGLE_IOS_CLIENT_ID, googleWeb = OAUTH_GOOGLE_CLIENT_ID } = {}) => {
  if (!nativa) return false;
  if (provider === "apple") return ios;
  if (provider === "google") return !!googleIos && !!googleWeb;
  return false;
};
let socialListo = null;
const socialLogin = () => {
  if (!socialListo) {
    socialListo = (async () => {
      const { SocialLogin } = await import("@capgo/capacitor-social-login");
      const cfg = {};
      if (oauthNativoDisponible("apple")) cfg.apple = { clientId: APPLE_BUNDLE_ID, redirectUrl: "" };
      if (oauthNativoDisponible("google")) cfg.google = { iOSClientId: OAUTH_GOOGLE_IOS_CLIENT_ID, iOSServerClientId: OAUTH_GOOGLE_CLIENT_ID, mode: "online" };
      await SocialLogin.initialize(cfg);
      return SocialLogin;
    })().catch((e) => { socialListo = null; throw e; });
  }
  return socialListo;
};
/* ¿La persona ha cerrado la hoja sin elegir? No es un error que enseñar. */
export const esCancelacion = (e) => /cancel|1001|closed|dismiss/i.test(String(e?.message || e || ""));
/* Devuelve { provider, idToken, name, codigo }. `codigo` es el código de
   autorización de Apple: hace falta para revocar sus tokens al borrar la
   cuenta (ver borrarCuenta en el servidor). */
export const entrarNativo = async (provider) => {
  if (!oauthNativoDisponible(provider)) throw new Error(`${provider}_no_configurado`);
  const SL = await socialLogin();
  if (provider === "apple") {
    const { result } = await SL.login({ provider: "apple", options: { scopes: ["email", "name"] } });
    if (!result?.idToken) throw new Error("apple_sin_token");
    const nombre = [result.profile?.givenName, result.profile?.familyName].filter(Boolean).join(" ");
    return { provider, idToken: result.idToken, name: nombre, codigo: result.authorizationCode || result.accessToken?.token || "" };
  }
  const { result } = await SL.login({ provider: "google", options: { scopes: ["email", "profile"] } });
  if (!result?.idToken) throw new Error("google_sin_token");
  return { provider, idToken: result.idToken, name: result.profile?.name || "", codigo: "" };
};

const cargarScript = (src) =>
  new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`no se pudo cargar ${src}`));
    document.head.appendChild(s);
  });

/* Google Identity Services: pinta el BOTÓN OFICIAL de Google en `el` y
   llama a `alToken(idToken)` cuando la persona elige su cuenta.
   Por qué el botón oficial y no un botón propio + google.accounts.id.prompt():
   · prompt() es el aviso «One Tap»: si la persona lo cierra, Google deja de
     enseñarlo durante un tiempo creciente (y con FedCM ni avisa de que no se
     ha mostrado), así que un botón propio que solo llama a prompt() se queda
     sin hacer nada y la promesa no termina nunca;
   · Google exige su botón (o uno que siga sus normas de marca) para
     «Continuar con Google».
   El botón oficial abre siempre la ventana de elección de cuenta. */
export const montarBotonGoogle = async (el, alToken, { idioma = "es", ancho = 320 } = {}) => {
  if (!OAUTH_GOOGLE_CLIENT_ID) throw new Error("google_no_configurado");
  if (!el) throw new Error("google_sin_boton");
  await cargarScript("https://accounts.google.com/gsi/client");
  const google = window.google?.accounts?.id;
  if (!google) throw new Error("google_no_disponible");
  google.initialize({
    client_id: OAUTH_GOOGLE_CLIENT_ID,
    ux_mode: "popup",
    callback: (resp) => { if (resp?.credential) alToken(resp.credential); },
  });
  el.innerHTML = "";
  google.renderButton(el, {
    type: "standard", theme: "outline", size: "large", shape: "pill",
    text: "continue_with", logo_alignment: "left", locale: idioma,
    width: Math.max(200, Math.min(400, Math.round(ancho))),
  });
};

/* Sign in with Apple JS: devuelve el id_token de Apple. El nombre y el
   correo del usuario solo llegan la PRIMERA vez que se autoriza la app;
   después Apple solo devuelve el token, y el nombre ya está en la cuenta. */
export const signInWithApple = async () => {
  if (!OAUTH_APPLE_CLIENT_ID) throw new Error("apple_no_configurado");
  await cargarScript("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js");
  const AppleID = window.AppleID;
  if (!AppleID?.auth) throw new Error("apple_no_disponible");
  AppleID.auth.init({
    clientId: OAUTH_APPLE_CLIENT_ID,
    scope: "name email",
    redirectURI: OAUTH_APPLE_REDIRECT_URI,
    usePopup: true,
  });
  const r = await AppleID.auth.signIn();
  const idToken = r?.authorization?.id_token;
  if (!idToken) throw new Error("apple_sin_token");
  const nombre = [r?.user?.name?.firstName, r?.user?.name?.lastName].filter(Boolean).join(" ");
  return { provider: "apple", idToken, name: nombre || "" };
};

/* Manda el id_token al servidor y devuelve su respuesta tal cual
   ({ ok, token, user, ... } o { ok: false, reason }). */
export const oauthLogin = async (provider, idToken, name = "") => {
  try {
    const r = await fetch(AIR, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "oauth", provider, idToken, name }),
    });
    if (!r.ok) return null;
    return await r.json().catch(() => null);
  } catch {
    return null;
  }
};
