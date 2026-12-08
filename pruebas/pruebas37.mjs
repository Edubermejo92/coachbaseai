/* Acceso con Google / Apple: lo que se puede comprobar sin credenciales
   reales de Google/Apple (ver OAUTH_SETUP.md §5). La verificación del
   id_token contra Google/Apple solo se puede probar con un client ID /
   Service ID creados en sus consolas y un token real. */
import { oauthDisponible, montarBotonGoogle, signInWithApple } from "../src/oauth.js";
let ok = 0, mal = 0;
const dice = (n, c, e = "") => { (c ? ok++ : mal++); console.log(`${c ? "✓" : "✗"} ${n}${e ? "  → " + e : ""}`); };

dice("sin VITE_GOOGLE_CLIENT_ID, Google no se ofrece", oauthDisponible("google") === false);
dice("sin VITE_APPLE_CLIENT_ID, Apple no se ofrece", oauthDisponible("apple") === false);
dice("proveedor desconocido no se ofrece", oauthDisponible("facebook") === false);

let errGoogle = "";
try { await montarBotonGoogle(null, () => {}); } catch (e) { errGoogle = e.message; }
dice("sin client ID, Google falla antes de cargar nada", errGoogle === "google_no_configurado", errGoogle);

let errApple = "";
try { await signInWithApple(); } catch (e) { errApple = e.message; }
dice("sin client ID, Apple falla antes de cargar nada", errApple === "apple_no_configurado", errApple);

console.log(`\n${ok} correctas · ${mal} fallos`);
process.exit(mal ? 1 : 0);
