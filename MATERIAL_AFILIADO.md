# Material de fútbol y afiliación

La web abre búsquedas en Amazon.es con el identificador de EBLDigital `coachai-21`. No incorpora precios, imágenes de Amazon ni datos de la plantilla. La atribución y las comisiones se comprueban en Amazon Afiliados. Los enlaces no se muestran en la aplicación nativa ni en los WebView detectados por CoachBase.

## Publicación

1. Verificar en Amazon Afiliados que el dominio web publicado figura en la cuenta y que el identificador está activo. Consultar las [políticas de Amazon.es](https://afiliados.amazon.es/help/operating/policies) antes de habilitar una aplicación nativa. En esa aplicación se requieren la aprobación y enlaces generados con herramientas admitidas por Amazon.
2. Aplicar la migración `supabase/migrations/20261215160000_material_afiliado.sql` después de las migraciones de usuarios, suscripciones y Web Push. Las altas comerciales empiezan vacías. La vista solo admite acceso de servidor.
3. Desplegar la web y las funciones de Netlify juntas. Se reutilizan las claves VAPID de los avisos deportivos. La función programada `avisos-material` requiere Supabase y solo corre en producción. Airtable sin Supabase no admite Web Push.
4. En una cuenta de prueba de adulto apta, revisar **Mi cuenta → Material a tu medida**. Elegir la categoría y comprobar el destino del enlace sin comprar. Con los avisos del navegador activados, aceptar la publicidad por separado. Desactivarla y comprobar que el aviso deportivo de prueba sigue funcionando.

## Funcionamiento

- Las familias y entrenadores gratuitos que cumplen los criterios de publicidad pueden confirmar la mayoría de edad y elegir entre artículos personalizables, entrenamiento o portería. La selección rota los miércoles. La sesión de demostración y las cuentas de jugador quedan excluidas.
- La preferencia del anuncio se guarda en el navegador. Al aceptar Web Push comercial se guardan la categoría, el idioma y la fecha por suscripción. Un cambio de titular borra el permiso.
- El miércoles de 18:00 a 18:29, hora peninsular española, se comprueban los permisos vigentes. La clave semanal en `push_enviados` limita el envío a una vez por cuenta entre los dispositivos autorizados. El aviso abre únicamente `/?material=seleccion`. La persona decide si continúa a Amazon.
- Para retirar esta función, revertir el commit de la rama y desplegar de nuevo. La migración es aditiva y compatible con el código anterior. Si se retira la función definitivamente, anular los consentimientos almacenados antes de una eventual reactivación.
