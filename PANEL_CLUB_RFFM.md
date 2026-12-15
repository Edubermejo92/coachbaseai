# Panel del club

El entrenador abre **Ver panel del club** desde Inicio o Calendario. Si falta la vinculación, debe elegir el equipo oficial en Calendario y confirmar la letra. El panel consulta la RFFM al abrirse y puede reutilizar la respuesta pública durante cinco minutos. No modifica partidos, actas ni minutos.

## Ejemplo de revisión

El Club Deportivo Chamartín Vergara 1995 ya tiene vinculado su Infantil B. La selección de ejemplo para 2026-27, Primera Infantil, grupo 6, es

```json
{"temporada":"22","tipojuego":"1","competicion":"26737828","grupo":"26737834","equipo":"3360008"}
```

La aplicación obtiene estos campos de `rffm_equipos.seleccion` para el equipo autorizado. El ejemplo no se carga como valor por defecto. El panel no requiere otra migración ni nuevas claves.

## Verificación antes de publicar

1. Ejecutar `npm run build` y `PRUEBAS_SUPABASE=1 node pruebas/pruebas46.mjs`. La prueba usa Postgres local y respuestas simuladas.
2. Con una cuenta de ensayo en un entorno aislado, abrir el panel del equipo vinculado. Comprobar la localía, la hora de Madrid y que un resultado pendiente quede vacío. Comparar la clasificación y los goleadores con sus enlaces de origen.
3. Abrir manualmente un enlace de acta de un partido ya publicado. La aplicación genera la URL a partir del código de acta y la competición. La RFFM decide cuándo está disponible. El servidor no descarga actas ni fichas de jugadores.
4. Cambiar a otra categoría y verificar su selección independiente. Los nombres de los goleadores se abrevian en el servidor antes de enviar el panel al navegador.
