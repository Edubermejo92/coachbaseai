/* Acceso con Google y Apple (Sign in with Google / Sign in with Apple).
   Solo el FRONTEND: pide el id_token al proveedor y lo manda al servidor
   (/.netlify/functions/airtable, action "oauth"), que es quien lo verifica
   contra Google / Apple y quien crea la sesión firmada. Nunca se confía
   solo en lo que dice el cliente: un id_token inventado no pasa la
   verificación del servidor y no entra nadie.
   No usa Supabase Auth: el login propio (PBKDF2 + sesiones firmadas) sigue
   intacto, y una cuenta OAuth es una cuenta normal del plan gratis. */

const AIR = "/.netlify/functions/airtable";

/* Client IDs públicos (no son secretos: van en el HTML/JS que descarga
   cualquiera). Se ponen en Netlify como variables VITE_* para que el build
   las incruste; sin ellas el botón de ese proveedor no se muestra. */
export const OAUTH_GOOGLE_CLIENT_ID =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_CLIENT_ID) || "";
export const OAUTH_APPLE_CLIENT_ID =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_APPLE_CLIENT_ID) || "";
/* Apple exige una redirect URI registrada en el Service ID, aunque se use
   popup: tiene que ser la URL pública de la app. */
export const OAUTH_APPLE_REDIRECT_URI =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_APPLE_REDIRECT_URI) ||
  (typeof window !== "undefined" ? window.location.origin : "https://coachbase-ai.netlify.app");

export const oauthDisponible = (provider) =>
  provider === "google" ? !!OAUTH_GOOGLE_CLIENT_ID : provider === "apple" ? !!OAUTH_APPLE_CLIENT_ID : false;

const cargarScript = (src) =>
  new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`no se pudo cargar ${src}`));
    document.head.appendChild(s);
  });

/* Google Identity Services: devuelve el id_token (JWT) de Google.
   Si el aviso automático se descarta (sin sesión de Google, cookies
   bloqueadas...), se pinta el botón oficial de Google en el elemento dado
   y se espera a que se pulse. */
export const signInWithGoogle = async (botonEl) => {
  if (!OAUTH_GOOGLE_CLIENT_ID) throw new Error("google_no_configurado");
  await cargarScript("https://accounts.google.com/gsi/client");
  const google = window.google?.accounts?.id;
  if (!google) throw new Error("google_no_disponible");
  return new Promise((resolve, reject) => {
    let resuelto = false;
    const listo = (r) => { if (!resuelto) { resuelto = true; resolve(r); } };
    google.initialize({
      client_id: OAUTH_GOOGLE_CLIENT_ID,
      callback: (resp) => {
        if (resp?.credential) listo({ provider: "google", idToken: resp.credential });
        else reject(new Error("google_sin_token"));
      },
    });
    if (botonEl) {
      google.renderButton(botonEl, { theme: "outline", size: "large", width: 320, text: "continue_with" });
    }
    google.prompt((n) => {
      /* prompt() no devuelve el token: solo avisa si el aviso se mostró.
         Si no se mostró (p. ej. "suppressed_by_user"), queda el botón. */
      if (n?.isNotDisplayed?.() && !botonEl) reject(new Error("google_cancelado"));
    });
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
