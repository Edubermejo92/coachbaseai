/* Publicidad (AdSense en la web, AdMob en la app de iPhone).
   1. Quién la ve: se evalúa la condición REAL de App.jsx (`pagaDeVerdad` y
      `verPublicidad`) con varios tipos de cuenta. La ven el entrenador con plan
      gratis que no paga y las familias; nunca jugadores, clubes, PRO, prueba,
      Master, demo ni el Chamartín.
   2. Cómo se pide en iOS: no personalizada, apta para todos, sin pedir el
      permiso de seguimiento de Apple, y apagada si no hay ID de bloque real. */
import { readFileSync } from "node:fs";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

const app = lee("src/App.jsx");
const expr = (nombre) => (app.match(new RegExp(`const ${nombre} = (.+);\\n`)) || [])[1];
const paga = expr("pagaDeVerdad");
const ver = expr("verPublicidad");
dice("App.jsx define pagaDeVerdad y verPublicidad", !!paga && !!ver);

const esClubChamartinVergara = (c) => String(c || "").toLowerCase().includes("chamartin vergara");
const decide = (session, { verGratis = false, trialDaysLeft = 0 } = {}) => {
  const pagaDeVerdad = new Function("session", "verGratis", "trialDaysLeft", "esClubChamartinVergara", `return (${paga});`)(session, verGratis, trialDaysLeft, esClubChamartinVergara);
  return new Function("session", "pagaDeVerdad", `return (${ver});`)(session, pagaDeVerdad);
};
const base = { email: "a@b.es", club: "Mi equipo", plan: "free", role: "entrenador", pro: false };

dice("entrenador con plan gratis → SÍ", decide(base) === true);
dice("sin sesión → no", !decide(null));
dice("entrenador PRO → no", !decide({ ...base, pro: true }));
dice("entrenador en prueba → no", !decide(base, { trialDaysLeft: 5 }));
dice("entrenador de un club (plan oficial) → no", !decide({ ...base, plan: "oficial" }));
dice("familia (plan oficial) → SÍ", decide({ ...base, role: "familia", plan: "oficial" }) === true);
dice("familia con plan gratis → SÍ", decide({ ...base, role: "familia", plan: "free" }) === true);
dice("familia del Chamartín → no", !decide({ ...base, role: "familia", plan: "oficial", club: "C.D. Chamartin Vergara 1995" }));
dice("familia en la demo → no", !decide({ ...base, role: "familia", email: "demo" }));
dice("jugador → no", !decide({ ...base, role: "jugador" }));
dice("cuenta de club → no", !decide({ ...base, role: "club" }));
dice("director → no", !decide({ ...base, role: "director" }));
dice("segundo y delegado → no", !decide({ ...base, role: "segundo" }) && !decide({ ...base, role: "delegado" }));
dice("Master → no", !decide({ ...base, role: "master" }));
dice("Chamartín Vergara, aunque fuera plan gratis → no", !decide({ ...base, club: "C.D. Chamartín Vergara 1995".normalize("NFD").replace(/[̀-ͯ]/g, "") }));
dice("usuario demo → no", !decide({ ...base, email: "demo" }));

const admob = lee("src/admob.js");
dice("AdMob solo en iOS y con ID de bloque real", /ADMOB_ACTIVO = ES_IOS && \/\^ca-app-pub-/.test(admob));
dice("anuncios no personalizados (npa)", /npa:\s*true/.test(admob));
dice("contenido apto para todos", /maxAdContentRating:\s*MaxAdContentRating\.General/.test(admob));
dice("no pide el permiso de seguimiento de Apple (ATT)", !/requestTrackingAuthorization\s*\(/.test(admob));
dice("pide el consentimiento RGPD antes del primer anuncio", admob.indexOf("requestConsentInfo") > 0 && admob.indexOf("requestConsentInfo") < admob.indexOf("showBanner"));
dice("si Google dice que no se puede pedir, no se pide", /if \(!info\.canRequestAds\) return false/.test(admob));
dice("Info.plist lleva GADApplicationIdentifier", /<key>GADApplicationIdentifier<\/key>/.test(lee("ios/App/App/Info.plist")));
dice("el plugin está enlazado en el paquete de iOS", /CapacitorCommunityAdmob/.test(lee("ios/App/CapApp-SPM/Package.swift")));

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
