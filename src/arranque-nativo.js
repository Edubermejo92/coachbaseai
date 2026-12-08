/* Se importa el PRIMERO en main.jsx: deja preparada la app nativa (ver
   plataforma.js) antes de que App.jsx haga ninguna llamada. En la web no
   hace nada. */
import { instalarPlataforma } from "./plataforma.js";
instalarPlataforma();
