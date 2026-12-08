/* App de iPhone: lo que hace la web cuando va dentro de la app (sin
   navegador real: funciones puras de src/plataforma.js y src/oauth.js). */
import { urlServidor, esPaginaSuelta, ORIGEN_PUBLICO, VENTAS, ES_NATIVA, urlPublica } from "../src/plataforma.js";
import { oauthNativoDisponible } from "../src/oauth.js";
import fs from "node:fs";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

dice("en Node/web no es la app nativa y sí se vende", ES_NATIVA === false && VENTAS === true);
dice("en la app, las llamadas al servidor van a la web pública", urlServidor("/.netlify/functions/airtable?res=x", true) === `${ORIGEN_PUBLICO}/.netlify/functions/airtable?res=x`);
dice("en la web se quedan relativas", urlServidor("/.netlify/functions/airtable", false) === "/.netlify/functions/airtable");
dice("otras direcciones no se tocan", urlServidor("https://api.otra.com/x", true) === "https://api.otra.com/x" && urlServidor("/assets/a.js", true) === "/assets/a.js");
dice("páginas sueltas que se abren en Safari", ["/privacidad", "/privacidad/", "/eliminar-cuenta/", "/vivo/?c=AB12", "/documents/x.pdf"].every(esPaginaSuelta));
dice("la app misma no es página suelta", !["/", "/?ficha=x", "/assets/x.js", "/privacidad-x"].some(esPaginaSuelta));
dice("urlPublica en la web usa el origen de la página", typeof urlPublica("/vivo/") === "string");

/* Regla 4.8 de Apple: si se ofrece Google, se ofrece Apple */
const cfg = (o) => ({ nativa: true, ios: true, googleIos: "", googleWeb: "", ...o });
dice("en la web no hay botones nativos", !oauthNativoDisponible("apple", { nativa: false }) && !oauthNativoDisponible("google", { nativa: false }));
dice("en el iPhone Apple está siempre", oauthNativoDisponible("apple", cfg({})));
dice("Google en el iPhone solo con sus dos ID de cliente", !oauthNativoDisponible("google", cfg({ googleWeb: "w" })) && !oauthNativoDisponible("google", cfg({ googleIos: "i" })) && oauthNativoDisponible("google", cfg({ googleIos: "i", googleWeb: "w" })));
dice("nunca Google sin Apple en el iPhone", [cfg({}), cfg({ googleIos: "i", googleWeb: "w" })].every((c) => !oauthNativoDisponible("google", c) || oauthNativoDisponible("apple", c)));

/* El proyecto de Xcode */
const plist = fs.readFileSync(new URL("../ios/App/App/Info.plist", import.meta.url), "utf8");
for (const k of ["NSCameraUsageDescription", "NSPhotoLibraryUsageDescription", "NSPhotoLibraryAddUsageDescription", "ITSAppUsesNonExemptEncryption", "CFBundleURLTypes"]) {
  dice(`Info.plist lleva ${k}`, plist.includes(`<key>${k}</key>`));
}
dice("Info.plist: arm64 (no armv7)", plist.includes("<string>arm64</string>") && !plist.includes("armv7"));
const ent = fs.readFileSync(new URL("../ios/App/App/App.entitlements", import.meta.url), "utf8");
dice("derecho de «Iniciar sesión con Apple»", ent.includes("com.apple.developer.applesignin"));
const priv = fs.readFileSync(new URL("../ios/App/App/PrivacyInfo.xcprivacy", import.meta.url), "utf8");
dice("manifiesto de privacidad sin seguimiento", /<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(priv));
const pbx = fs.readFileSync(new URL("../ios/App/App.xcodeproj/project.pbxproj", import.meta.url), "utf8");
dice("el proyecto incluye el manifiesto y los derechos", pbx.includes("PrivacyInfo.xcprivacy in Resources") && (pbx.match(/CODE_SIGN_ENTITLEMENTS = App\/App.entitlements;/g) || []).length === 2);
dice("Bundle ID com.ebldigital.coachbaseai y solo iPhone", (pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = com.ebldigital.coachbaseai;/g) || []).length === 2 && (pbx.match(/TARGETED_DEVICE_FAMILY = 1;/g) || []).length === 2);
const cap = JSON.parse(fs.readFileSync(new URL("../capacitor.config.json", import.meta.url), "utf8"));
dice("capacitor.config: mismo Bundle ID y la web de dist/", cap.appId === "com.ebldigital.coachbaseai" && cap.webDir === "dist" && !cap.server?.url);

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
