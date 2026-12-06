# Fortnite Tracker · Corrección de OAuth y sincronización OWNER

## Verificación Epic

El gateway exige una prueba vigente para la sesión GEO ARMY y la cuenta Epic vinculada. El callback y Mi carrera validan los campos del contrato, el nombre y el formato UTC de `verifiedAt`. La vigencia la determina el gateway en `POST /verify/complete` y `GET /verify`.

Si el POST responde con éxito y su JSON no confirma la propiedad, el callback consulta una vez `GET /verify` con la misma sesión. Los rechazos explícitos del POST se mantienen, incluso cuando existe una prueba anterior. Los controles de OWNER y de coincidencia de sesión se aplican antes de utilizar la respuesta.

El enlace de retorno a Mi carrera señala la navegación desde Epic. La página consulta el perfil y la prueba de propiedad. La primera lectura de estadísticas se solicita con el botón **Actualizar ahora**. El indicador de retorno no transporta datos ni activa permisos.

## Sincronización

El puente del Tracker conserva en memoria el intervalo de 60 segundos después de que el gateway reporta una consulta efectuada. Cuando `POST /refresh` responde `429 REFRESH_RATE_LIMITED`, el puente transmite la espera de `Retry-After` a Mi carrera. Si el encabezado falta, usa 60 segundos. El botón queda deshabilitado con una cuenta atrás. Cuando termina la espera, el botón vuelve a estar disponible sin iniciar otra petición. Las lecturas que ya estaban en la vista se conservan y el límite no se muestra como un error de API.

Al volver a una pestaña de Mundo 03, el sitio comprueba sesión y permisos con la función existente. Si se mantienen, conserva el iframe y su estado. Un cierre de sesión, un cambio de usuario o una pérdida de acceso descarta la vista. Un evento `SIGNED_IN` repetido con el mismo token mantiene el iframe. Un cambio de token vuelve a validar el acceso.

## Alcance y comprobación

- Se conservan la verificación temporal, el acceso web OWNER y `rankingEligible: false`.
- Las pruebas con datos sintéticos cubren los dos desfases del reloj del navegador, el GET de respaldo ante un éxito ambiguo, el rechazo explícito, el cambio de sesión y el control OWNER.
- El flujo del Tracker se probó con un intervalo devuelto por el servidor, el valor de respaldo de 60 segundos, el retorno desde Epic, cambios de pestaña y de acceso y la cuenta atrás sin reintento automático.
- Reversión mediante el revert del commit web. El gateway, su configuración, Supabase y las vinculaciones activas no se modifican.
