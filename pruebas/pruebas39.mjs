/* App de iPhone: lo que necesita el servidor.
   · Borrar la cuenta desde la app (guía 5.1.1(v) de Apple), también las de
     familia y jugador, y que su sesión deje de valer al momento.
   · CORS solo para los orígenes de las apps nativas (capacitor://localhost).
   · Tokens de Apple y Google emitidos para la app nativa: su destinatario es
     el Bundle ID / el ID de cliente iOS, no el de la web. */
import { fake, login, call, handler, T } from "./run.mjs";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

/* ---------- CORS ---------- */
const pedir = (metodo, origen, cab = {}) => handler(new Request("https://x/api?res=equipos", { method: metodo, headers: { ...(origen ? { origin: origen } : {}), ...cab } }));
let r = await pedir("OPTIONS", "capacitor://localhost", { "access-control-request-method": "POST", "access-control-request-headers": "content-type, x-cb-token" });
dice("la app de iPhone puede preguntar (OPTIONS 204)", r.status === 204 && r.headers.get("access-control-allow-origin") === "capacitor://localhost", String(r.status));
dice("y se le permite mandar x-cb-token", /x-cb-token/.test(r.headers.get("access-control-allow-headers") || ""));
r = await pedir("GET", "capacitor://localhost");
dice("las respuestas a la app llevan su origen permitido", r.headers.get("access-control-allow-origin") === "capacitor://localhost", String(r.headers.get("access-control-allow-origin")));
r = await pedir("OPTIONS", "https://web-ajena.example.com", { "access-control-request-method": "POST" });
dice("una web ajena no (OPTIONS 403, sin cabeceras)", r.status === 403 && !r.headers.get("access-control-allow-origin"), String(r.status));
r = await pedir("GET", "https://web-ajena.example.com");
dice("ni sus respuestas llevan permiso", !r.headers.get("access-control-allow-origin"));
r = await pedir("GET", "");
dice("la web (mismo origen) sigue igual", r.status === 200 && !r.headers.get("access-control-allow-origin"), String(r.status));

/* ---------- Borrar la cuenta ---------- */
const borrar = (token, extra = {}) => call("", { method: "POST", token, body: { action: "borrarCuenta", ...extra } });
r = await borrar("", { confirmar: true });
dice("sin sesión no se borra nada", r.status === 401);
const tDir = await login("dir@a.com");
r = await borrar(tDir);
dice("sin confirmar, no", r.status === 400 && r.body.reason === "sin_confirmar", JSON.stringify(r.body));
r = await call("", { method: "POST", body: { action: "login", email: "ebldigital92@gmail.com", password: "coach1234" } });
r = await borrar(r.body.token, { confirmar: true });
dice("la cuenta Master no se borra desde aquí", r.status === 403 && r.body.reason === "master", JSON.stringify(r.body));
dice("(y sigue ahí)", fake.db[T.USUARIOS].some((u) => u.id === "recMASTER"));

const tEnt = await login("ent@a.com");
r = await call("?res=asistencia&team=recSEN", { token: tEnt });
dice("antes de borrar, su sesión funciona", r.status === 200, String(r.status));
r = await borrar(tEnt, { confirmar: true });
dice("el entrenador borra su cuenta", r.body.ok === true, JSON.stringify(r.body));
dice("sin Stripe configurado ni código de Apple, lo dice", r.body.stripe === -1 && r.body.apple === "sin_codigo", JSON.stringify(r.body));
dice("su ficha de usuario ya no existe", !fake.db[T.USUARIOS].some((u) => u.id === "recENT"));
dice("los datos del equipo se quedan en el club", fake.db[T.JUGADORES].filter((j) => (j.fields.Equipo || []).includes("recSEN")).length === 19);
r = await call("?res=asistencia&team=recSEN", { token: tEnt });
dice("su sesión deja de valer al momento (401)", r.status === 401, String(r.status));
r = await call("", { method: "POST", body: { action: "login", email: "ent@a.com", password: "coach1234" } });
dice("y ya no puede entrar con su contraseña", r.body.ok === false, JSON.stringify(r.body));
r = await borrar(tEnt, { confirmar: true });
dice("repetir con el mismo token no hace nada más (401)", r.status === 401);

/* Familia (cuenta de solo lectura): también puede borrar la suya */
r = await call("", { method: "POST", body: { action: "register", plan: "familia", name: "Marta Prueba", email: "marta39@familia.com", password: "familia1234", teamRec: "recSEN", hijoNombre: "jugador 3", hijoDorsal: 3 } });
const tFam = r.body.token;
dice("(se registra una familia)", !!tFam, JSON.stringify(r.body).slice(0, 80));
r = await call("?res=jugadores&team=recSEN", { method: "POST", token: tFam, body: { Nombre: "Intruso" } });
dice("la familia sigue sin poder escribir en el equipo", r.status === 403, String(r.status));
r = await borrar(tFam, { confirmar: true });
dice("pero sí puede borrar su propia cuenta", r.body.ok === true, JSON.stringify(r.body));

/* ---------- Tokens de la app nativa ---------- */
const ALG = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const k = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", k.publicKey)), kid: "n1", alg: "RS256", use: "sig" };
const b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const firmar = async (cuerpo) => {
  const h = b64u(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "n1" })));
  const p = b64u(new TextEncoder().encode(JSON.stringify(cuerpo)));
  const f = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k.privateKey, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(f)}`;
};
const fetchAntes = globalThis.fetch;
globalThis.fetch = (u, i) => {
  const url = String(u);
  const json = (d) => Promise.resolve(new Response(JSON.stringify(d), { status: 200, headers: { "content-type": "application/json" } }));
  if (url === "https://www.googleapis.com/oauth2/v3/certs" || url === "https://appleid.apple.com/auth/keys") return json({ keys: [jwk] });
  return fetchAntes(u, i);
};
const getAntes = globalThis.Netlify.env.get;
const env = {};
globalThis.Netlify.env.get = (x) => (x in env ? env[x] : getAntes(x));
const ahora = () => Math.floor(Date.now() / 1000);
const entrar = (provider, idToken) => call("", { method: "POST", body: { action: "oauth", provider, idToken } });

r = await entrar("apple", await firmar({ iss: "https://appleid.apple.com", aud: "com.ebldigital.coachbaseai", sub: "a1", email: "dir@a.com", email_verified: true, exp: ahora() + 600 }));
dice("Apple desde la app (aud = Bundle ID): entra sin configurar nada más", r.body.ok === true && r.body.user?.email === "dir@a.com", JSON.stringify(r.body).slice(0, 90));
r = await entrar("apple", await firmar({ iss: "https://appleid.apple.com", aud: "com.otra.app", sub: "a1", email: "dir@a.com", email_verified: true, exp: ahora() + 600 }));
dice("un token de Apple para OTRA app: fuera", r.body.ok === false && r.body.reason === "token_invalido");
const IOS = "123-ios.apps.googleusercontent.com", WEB = "123-web.apps.googleusercontent.com";
const g = (aud) => firmar({ iss: "https://accounts.google.com", aud, sub: "g1", email: "dir@a.com", email_verified: true, exp: ahora() + 600 });
env.GOOGLE_CLIENT_ID = WEB;
r = await entrar("google", await g(IOS));
dice("Google con el ID de cliente iOS sin configurarlo en Netlify: fuera", r.body.ok === false);
env.GOOGLE_IOS_CLIENT_ID = IOS;
r = await entrar("google", await g(IOS));
dice("con GOOGLE_IOS_CLIENT_ID puesto: entra", r.body.ok === true, JSON.stringify(r.body).slice(0, 60));
r = await entrar("google", await g(WEB));
dice("y el de la web sigue valiendo", r.body.ok === true);

/* ---------- Revocar Apple al borrar ---------- */
r = await entrar("apple", await firmar({ iss: "https://appleid.apple.com", aud: "com.ebldigital.coachbaseai", sub: "a2", email: "apple.borra@icloud.com", email_verified: true, exp: ahora() + 600 }));
const tApple = r.body.token;
r = await borrar(tApple, { confirmar: true, appleCodigo: "c0d1g0" });
dice("con código de Apple pero sin la clave .p8 en Netlify: se borra igual y lo dice", r.body.ok === true && r.body.apple === "sin_claves", JSON.stringify(r.body));

/* Con clave: se pide el token a Apple con un client_secret firmado (ES256) y se revoca */
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pkcs8 = Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64");
env.APPLE_TEAM_ID = "EQUIPO1234"; env.APPLE_KEY_ID = "CLAVE5678";
env.APPLE_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----\\n${pkcs8.match(/.{1,64}/g).join("\\n")}\\n-----END PRIVATE KEY-----`;
const vistos = [];
const fetchAntes2 = globalThis.fetch;
globalThis.fetch = async (u, i) => {
  const url = String(u);
  if (url === "https://appleid.apple.com/auth/token" || url === "https://appleid.apple.com/auth/revoke") {
    const form = new URLSearchParams(String(i?.body || ""));
    vistos.push({ url, form: Object.fromEntries(form) });
    if (url.endsWith("/token")) return new Response(JSON.stringify({ refresh_token: "rt-123", access_token: "at" }), { status: 200 });
    return new Response("", { status: 200 });
  }
  return fetchAntes2(u, i);
};
r = await entrar("apple", await firmar({ iss: "https://appleid.apple.com", aud: "com.ebldigital.coachbaseai", sub: "a3", email: "apple.revoca@icloud.com", email_verified: true, exp: ahora() + 600 }));
r = await borrar(r.body.token, { confirmar: true, appleCodigo: "codigo-de-apple" });
dice("con la clave: borra y revoca en Apple", r.body.ok === true && r.body.apple === "revocado", JSON.stringify(r.body));
const tk = vistos.find((v) => v.url.endsWith("/token"))?.form || {};
const rv = vistos.find((v) => v.url.endsWith("/revoke"))?.form || {};
dice("pide el token con el código y el Bundle ID", tk.code === "codigo-de-apple" && tk.client_id === "com.ebldigital.coachbaseai" && tk.grant_type === "authorization_code");
const [cab, cuerpo, firma] = String(tk.client_secret || "").split(".");
const dec = (x) => JSON.parse(Buffer.from(x.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString());
let firmaOk = false;
try {
  firmaOk = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, kp.publicKey,
    Buffer.from(firma.replace(/-/g, "+").replace(/_/g, "/"), "base64"), new TextEncoder().encode(`${cab}.${cuerpo}`));
} catch { firmaOk = false; }
dice("con un client_secret ES256 bien firmado (equipo, clave, Apple, Bundle ID)",
  firmaOk && dec(cab).alg === "ES256" && dec(cab).kid === "CLAVE5678" && dec(cuerpo).iss === "EQUIPO1234" && dec(cuerpo).aud === "https://appleid.apple.com" && dec(cuerpo).sub === "com.ebldigital.coachbaseai",
  JSON.stringify(cab ? dec(cuerpo) : null));
dice("y revoca el token de refresco", rv.token === "rt-123" && rv.token_type_hint === "refresh_token");

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
