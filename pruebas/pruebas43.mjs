/* Planes de club (Club S/M/L): todo su cuerpo técnico es PRO.
   1) La regla (netlify/lib/plan-club.mts), sin red.
   2) Lo que contesta stripe.mts ?action=estado, que es de donde la app saca
      si la cuenta es PRO al entrar. Airtable de mentira: se sustituye fetch. */
import fs from "node:fs";
import { execSync } from "node:child_process";

let ok = 0, mal = 0;
const escribe = console.log.bind(console);
const registro = [];
console.log = (...a) => registro.push(a.join(" "));
console.error = (...a) => registro.push(a.join(" "));
const dice = (n, c, e = "") => { (c ? ok++ : mal++); escribe(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };
const tmp = (n) => new URL(n, import.meta.url).pathname;

/* ================= 1. La regla ================= */
execSync(`npx esbuild ${tmp("../netlify/lib/plan-club.mts")} --format=esm --platform=node --outfile=${tmp("planclub.tmp.mjs")}`, { stdio: "pipe" });
const P = await import(tmp("planclub.tmp.mjs"));
const M = P.PRECIOS_CLUB.club_m, L = P.PRECIOS_CLUB.club_l, S = P.PRECIOS_CLUB.club_s;
const MENSUAL = "price_1TxatlHuBVT1cFkv7MVZ5Zjv";
const ahora = new Date("2026-12-13T12:00:00Z");
const del = ["dir@c.com", "ent@c.com", "seg@c.com"];
dice("plan de club activo de alguien del club → ese plan", P.planDelClub([{ email: "DIR@c.com ", estado: "Activa", price: M }], del, ahora)?.nombre === "Club M");
dice("en periodo de prueba también cuenta", P.planDelClub([{ email: "dir@c.com", estado: "Periodo de prueba", price: S }], del, ahora)?.nivel === "club_s");
dice("cancelada, impago o caducada no cuenta", !P.planDelClub([
  { email: "dir@c.com", estado: "Cancelada", price: M },
  { email: "dir@c.com", estado: "Impago", price: M },
  { email: "dir@c.com", estado: "Activa", price: M, fin: "2026-12-01T00:00:00Z" },
], del, ahora));
dice("un PRO individual (mensual) de alguien del club no hace PRO a los demás", !P.planDelClub([{ email: "dir@c.com", estado: "Activa", price: MENSUAL }], del, ahora));
dice("el plan de otro club no cuenta", !P.planDelClub([{ email: "otro@x.com", estado: "Activa", price: L }], del, ahora));
dice("con dos planes, el de más nivel", P.planDelClub([{ email: "dir@c.com", estado: "Activa", price: S }, { email: "ent@c.com", estado: "Activa", price: L }], del, ahora)?.nombre === "Club L");
dice("solo cuerpo técnico y dirección", ["entrenador", "segundo", "delegado", "director", "club"].every((r) => P.ROLES_PLAN_CLUB.includes(r)) && !P.ROLES_PLAN_CLUB.includes("familia") && !P.ROLES_PLAN_CLUB.includes("jugador"));
const stripeSrc = fs.readFileSync(tmp("../netlify/functions/stripe.mts"), "utf8");
dice("los precios de club coinciden con los de stripe.mts", ["club_s", "club_m", "club_l"].every((k) => stripeSrc.includes(`${k}:`) && stripeSrc.includes(P.PRECIOS_CLUB[k])));

/* ================= 2. stripe.mts ?action=estado ================= */
execSync(`npx esbuild ${tmp("../netlify/functions/stripe.mts")} --bundle --format=esm --platform=node --target=node20 --outfile=${tmp("fn-stripe43.tmp.mjs")}`, { stdio: "pipe" });
const ENV = { AIRTABLE_TOKEN: "patDeMentira", AIRTABLE_BASE: "appDVtUWdtfzkV1sA", AUTH_SECRET: "secreto-43", STRIPE_SECRET_KEY: "x" };
globalThis.Netlify = { env: { get: (k) => ENV[k] } };
const U = { nombre: "fldSnD1rqmHptkRlA", email: "fldJWlJ17YuZNe4Jx", club: "fldV2DDL6v5szs0y3" };
const SF = { email: "fldVivShmbaSNuCcC", estado: "fldKsbWLFhmwWGjjX", customer: "fld9VDGUvRR4oLSqc", price: "fldCnl3Bf54HU6N8b", fin: "fldSJpmXi4bmtriIs" };
const usuarios = [
  { id: "recDIR", fields: { [U.email]: "dir@c.com", [U.club]: ["recCLUBC"] } },
  { id: "recENT", fields: { [U.email]: "ent@c.com", [U.club]: ["recCLUBC"] } },
  { id: "recFAM", fields: { [U.email]: "fam@c.com", [U.club]: ["recCLUBC"] } },
  { id: "recOTRO", fields: { [U.email]: "otro@x.com", [U.club]: ["recCLUBX"] } },
  { id: "recSOLO", fields: { [U.email]: "solo@x.com", [U.club]: ["recCLUBX"] } },
];
let subs = [];
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.includes("api.airtable.com")) {
    const recs = u.includes("tblZf4dFeq4FCjHGJ") ? usuarios : u.includes("tblb6s8eKcLK9LCw9") ? subs : [];
    return new Response(JSON.stringify({ records: recs }), { status: 200 });
  }
  return new Response("{}", { status: 200 });
};
const { default: handler } = await import(tmp("fn-stripe43.tmp.mjs"));
const b64u = (b) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const firmar = async (p) => {
  const cuerpo = b64u(new TextEncoder().encode(JSON.stringify({ ...p, exp: Date.now() + 3600_000 })));
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(ENV.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${cuerpo}.${b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(cuerpo))))}`;
};
const estado = async (sesion) => {
  const r = await handler(new Request("https://x/.netlify/functions/stripe?action=estado", { headers: { "x-cb-token": await firmar(sesion) } }));
  return r.json();
};
const ent = { id: "recENT", email: "ent@c.com", rol: "entrenador" };

let d = await estado(ent);
dice("sin plan de club: el entrenador no es PRO", d.pro === false && !d.club, JSON.stringify(d));
subs = [{ id: "s1", fields: { [SF.email]: "dir@c.com", [SF.estado]: "Activa", [SF.customer]: "cus_DEL_DIRECTOR", [SF.price]: M } }];
d = await estado(ent);
dice("el club paga Club M → el entrenador es PRO por el club", d.pro === true && d.club === true && d.planClub === "Club M", JSON.stringify(d));
dice("no se le da nada de la suscripción de quien paga", d.customerId === null && d.periodoFin === null && !JSON.stringify(d).includes("cus_DEL_DIRECTOR"));
d = await estado({ id: "recFAM", email: "fam@c.com", rol: "familia" });
dice("familia: el plan de club no le cambia nada", d.pro === false);
d = await estado({ id: "recOTRO", email: "otro@x.com", rol: "entrenador" });
dice("un entrenador de otro club no es PRO", d.pro === false);
d = await estado({ id: "recDIR", email: "dir@c.com", rol: "director" });
dice("quien paga sigue siendo PRO por su propia suscripción", d.pro === true && !d.club && d.customerId === "cus_DEL_DIRECTOR");
subs = [{ id: "s1", fields: { [SF.email]: "dir@c.com", [SF.estado]: "Cancelada", [SF.customer]: "cus_DEL_DIRECTOR", [SF.price]: M } }];
d = await estado(ent);
dice("el club deja de pagar → el entrenador deja de ser PRO", d.pro === false);
subs = [{ id: "s1", fields: { [SF.email]: "dir@c.com", [SF.estado]: "Activa", [SF.price]: MENSUAL } }];
d = await estado(ent);
dice("un PRO individual del director no hace PRO al resto", d.pro === false);
subs = [{ id: "s2", fields: { [SF.email]: "ent@c.com", [SF.estado]: "Activa", [SF.customer]: "cus_ENT", [SF.price]: MENSUAL } }];
d = await estado(ent);
dice("el PRO individual sigue igual (sin marca de club)", d.pro === true && !d.club && d.customerId === "cus_ENT");

/* La app: `conPro` quita el PRO guardado si el servidor dice que ya no */
const app = fs.readFileSync(tmp("../src/App.jsx"), "utf8");
const fuente = app.slice(app.indexOf("const conPro = (sx, d) => {"), app.indexOf("const airSub = async (email) => {"));
const conPro = new Function(`${fuente}; return conPro;`)();
dice("la app marca PRO del club con el nombre del plan", JSON.stringify(conPro({ email: "e" }, { pro: true, club: true, planClub: "Club M" })) === JSON.stringify({ email: "e", pro: true, proClub: "Club M" }));
dice("si ya no es PRO, se le quita (antes se quedaba para siempre)", conPro({ email: "e", pro: true, proClub: "Club M" }, { pro: false }).pro === false);
dice("si el servidor falla, no se toca nada", conPro({ email: "e", pro: true }, { pro: false, error: "airtable" }).pro === true && conPro({ email: "e", pro: true }, null).pro === true);
dice("las funciones PRO y los topes del plan oficial para el club", app.includes("(esClubChamartinVergara(session.club) || session.proClub) ? LIMITS.oficial"));

for (const f of ["planclub.tmp.mjs", "fn-stripe43.tmp.mjs"]) fs.rmSync(tmp(f), { force: true });
escribe(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
