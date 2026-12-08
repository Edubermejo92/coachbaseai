/* Acceso con Google / Apple en el SERVIDOR (action "oauth").
   Sin credenciales reales de Google no se puede pedir un id_token de
   verdad, pero sí comprobar lo que importa: que el servidor solo acepta
   tokens firmados con las claves publicadas por el proveedor, dirigidos a
   NUESTRO client ID, del emisor correcto y sin caducar. Para eso la prueba
   genera su propia pareja de claves, publica la pública como si fuera la
   JWKS de Google/Apple y firma tokens con la privada. */
import { fake, call, T } from "./run.mjs";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

/* ---- Claves «de Google» y «de Apple» de mentira ---- */
const ALG = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
const par = async (kid) => {
  const k = await crypto.subtle.generateKey(ALG, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("jwk", k.publicKey);
  return { kid, privada: k.privateKey, jwk: { ...pub, kid, alg: "RS256", use: "sig" } };
};
const k1 = await par("k1"), k2 = await par("k2"), intruso = await par("k1"), kApple = await par("a1");
const b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const firmar = async (clave, cuerpo, cab = {}) => {
  const h = b64u(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT", kid: clave.kid, ...cab })));
  const p = b64u(new TextEncoder().encode(JSON.stringify(cuerpo)));
  const f = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", clave.privada, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(f)}`;
};

/* La JWKS que «publica» Google en cada momento, y cuántas veces se pide. */
let jwksGoogle = [k1.jwk];
let pedidasGoogle = 0;
const fetchAntes = globalThis.fetch;
globalThis.fetch = (u, i) => {
  const url = String(u);
  const json = (d) => Promise.resolve(new Response(JSON.stringify(d), { status: 200, headers: { "content-type": "application/json" } }));
  if (url === "https://www.googleapis.com/oauth2/v3/certs") { pedidasGoogle++; return json({ keys: jwksGoogle }); }
  if (url === "https://appleid.apple.com/auth/keys") return json({ keys: [kApple.jwk] });
  return fetchAntes(u, i);
};

const CID = "1234-prueba.apps.googleusercontent.com";
const APPLE_CID = "com.ebldigital.coachbaseai.web";
const getAntes = globalThis.Netlify.env.get;
let conClientes = false;
globalThis.Netlify.env.get = (k) => (conClientes && k === "GOOGLE_CLIENT_ID" ? CID : conClientes && k === "APPLE_CLIENT_ID" ? APPLE_CID : getAntes(k));

const ahora = () => Math.floor(Date.now() / 1000);
const google = (email, extra = {}) => ({ iss: "https://accounts.google.com", aud: CID, sub: "g-" + email, email, email_verified: true, name: "Nombre Google", iat: ahora(), exp: ahora() + 3600, ...extra });
const entrar = (idToken, provider = "google", name = "") => call("", { method: "POST", body: { action: "oauth", provider, idToken, name } });

/* ---- Sin client ID en Netlify no entra nadie ---- */
let r = await entrar(await firmar(k1, google("ent@a.com")));
dice("sin GOOGLE_CLIENT_ID configurado, no entra", r.body.ok === false && r.body.reason === "token_invalido", JSON.stringify(r.body));
conClientes = true;

/* ---- Cuenta que ya existe ---- */
r = await entrar(await firmar(k1, google("ent@a.com")));
dice("Google con el correo de una cuenta existente: entra", r.body.ok === true && r.body.nuevo === false, JSON.stringify(r.body).slice(0, 120));
dice("con su rol y su equipo de siempre", r.body.user?.rol === "Entrenador principal" && r.body.user?.team?.rec === "recSEN", JSON.stringify(r.body.user?.team || null).slice(0, 80));
dice("y el plan de una ficha sin plan es el de club, como con contraseña", r.body.user?.plan === "Oficial", r.body.user?.plan);
const tok = r.body.token;
r = await call("?res=asistencia&team=recSEN", { token: tok });
dice("la sesión que devuelve vale para usar la app", r.status === 200, String(r.status));
r = await entrar(await firmar(k1, google("ENT@A.com")));
dice("el correo se compara sin mayúsculas", r.body.ok === true && r.body.nuevo === false);

/* ---- Cuenta nueva ---- */
r = await entrar(await firmar(k1, google("nuevo.entrenador@gmail.com")), "google");
dice("correo nuevo: se crea una cuenta gratis y entra", r.body.ok === true && r.body.nuevo === true && r.body.user?.plan === "Gratis" && r.body.user?.estado === "Activo", JSON.stringify(r.body).slice(0, 140));
dice("con el nombre que da Google", r.body.user?.name === "Nombre Google", r.body.user?.name);
r = await entrar(await firmar(k1, google("nuevo.entrenador@gmail.com")));
dice("la segunda vez entra en la misma cuenta, sin duplicarla", r.body.ok === true && r.body.nuevo === false
  && fake.db[T.USUARIOS].filter((u) => String(u.fields.fldJWlJ17YuZNe4Jx).toLowerCase() === "nuevo.entrenador@gmail.com").length === 1);

/* ---- Tokens que NO deben entrar ---- */
const malo = async (n, token, provider = "google") => {
  const x = await entrar(token, provider);
  dice(n, x.body.ok === false && x.body.reason === "token_invalido", JSON.stringify(x.body));
};
await malo("token para OTRA app (aud distinto): fuera", await firmar(k1, google("ent@a.com", { aud: "otra-app.apps.googleusercontent.com" })));
await malo("token caducado: fuera", await firmar(k1, google("ent@a.com", { exp: ahora() - 10 })));
await malo("emisor que no es Google: fuera", await firmar(k1, google("ent@a.com", { iss: "https://malo.example.com" })));
await malo("correo sin verificar por Google: fuera", await firmar(k1, google("ent@a.com", { email_verified: false })));
await malo("firmado con otra clave (aunque diga kid k1): fuera", await firmar(intruso, google("ent@a.com")));
const bueno = await firmar(k1, google("ent@a.com"));
const [h, , f] = bueno.split(".");
const cambiado = b64u(new TextEncoder().encode(JSON.stringify(google("dir@a.com"))));
await malo("cambiar el correo de un token bueno: fuera", `${h}.${cambiado}.${f}`);
const sinFirma = `${b64u(new TextEncoder().encode(JSON.stringify({ alg: "none", typ: "JWT" })))}.${b64u(new TextEncoder().encode(JSON.stringify(google("dir@a.com"))))}.`;
await malo("token sin firma (alg none): fuera", sinFirma);
await malo("texto cualquiera: fuera", "esto-no-es-un-jwt");
r = await entrar(await firmar(k1, google("ent@a.com")), "facebook");
dice("proveedor que no es Google ni Apple: 400", r.status === 400 && r.body.reason === "provider", JSON.stringify(r.body));

/* ---- Google también emite con iss sin https ---- */
r = await entrar(await firmar(k1, google("ent@a.com", { iss: "accounts.google.com" })));
dice("emisor «accounts.google.com» (sin https) también vale", r.body.ok === true);

/* ---- Google cambia de clave: no se queda nadie fuera durante la caché ---- */
jwksGoogle = [k1.jwk, k2.jwk];
const antes = pedidasGoogle;
r = await entrar(await firmar(k2, google("ent@a.com")));
dice("token con una clave nueva de Google: se vuelve a pedir la JWKS y entra", r.body.ok === true && pedidasGoogle === antes + 1, `${JSON.stringify(r.body).slice(0, 60)} · pedidas ${pedidasGoogle - antes}`);
r = await entrar(await firmar(k2, google("ent@a.com")));
dice("y la siguiente vez ya está en caché", r.body.ok === true && pedidasGoogle === antes + 1);

/* ---- Master: solo la cuenta de EBLDigital, también con Google ---- */
r = await entrar(await firmar(k1, google("impostor@a.com")));
dice("una ficha marcada «Master» que no es la de EBLDigital no entra como Master", r.body.ok === true && r.body.user?.rol !== "Master", r.body.user?.rol);

/* ---- Cuenta suspendida ---- */
/* (Se cambian fichas que ya existen: con Supabase, las pruebas solo pueden
   modificar filas sembradas, no añadir nuevas a mano.) */
fake.db[T.USUARIOS].find((u) => u.id === "recDIRB").fields.fldEkbPe6UgCx0Lfy = "Suspendido";
r = await entrar(await firmar(k1, google("dir@b.com")));
dice("una cuenta suspendida no entra", r.body.ok === false && r.body.reason === "suspendido", JSON.stringify(r.body));

/* ---- Ficha creada por el club y sin reclamar ---- */
/* La ficha del club (club@a.com, equipo Infantil B) como si el Master la
   hubiera creado y nadie la hubiera reclamado: sin contraseña y pendiente. */
const fichaClub = fake.db[T.USUARIOS].find((u) => u.id === "recCLU");
delete fichaClub.fields.fldVX372lPNj7Bab8;
fichaClub.fields.fldEkbPe6UgCx0Lfy = "Pendiente";
r = await entrar(await firmar(k1, google("club@a.com")));
dice("una invitación sin reclamar se reclama con Google: entra activa, con su equipo", r.body.ok === true && r.body.nuevo === false && r.body.user?.estado === "Activo" && r.body.user?.team?.rec === "recIB", JSON.stringify(r.body.user || r.body).slice(0, 140));
const inv = fake.db[T.USUARIOS].find((u) => u.id === "recCLU");
dice("y queda activa y con contraseña (aleatoria) en la base", inv?.fields?.fldEkbPe6UgCx0Lfy === "Activo" && String(inv?.fields?.fldVX372lPNj7Bab8 || "").startsWith("pbkdf2$"), JSON.stringify(inv?.fields?.fldEkbPe6UgCx0Lfy));

/* ---- Apple ---- */
const apple = (email, extra = {}) => ({ iss: "https://appleid.apple.com", aud: APPLE_CID, sub: "a-" + email, email, email_verified: "true", iat: ahora(), exp: ahora() + 600, ...extra });
r = await entrar(await firmar(kApple, apple("ent@a.com")), "apple");
dice("Apple con el correo de una cuenta existente: entra", r.body.ok === true && r.body.user?.team?.rec === "recSEN", JSON.stringify(r.body).slice(0, 100));
r = await entrar(await firmar(kApple, apple("abc123@privaterelay.appleid.com")), "apple", "Ana Apple");
dice("Apple con correo oculto: cuenta nueva con ese correo y el nombre que da Apple", r.body.ok === true && r.body.nuevo === true && r.body.user?.email === "abc123@privaterelay.appleid.com" && r.body.user?.name === "Ana Apple", JSON.stringify(r.body.user || r.body).slice(0, 120));
await malo("Apple con el correo sin verificar: fuera", await firmar(kApple, apple("ent@a.com", { email_verified: "false" })), "apple");
await malo("token de Google presentado como Apple: fuera", await firmar(k1, google("ent@a.com")), "apple");

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
