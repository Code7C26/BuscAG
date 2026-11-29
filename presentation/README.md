# BUSCAG — EL EXPERIMENTO · versión aula 2.5.0

Reconstrucción de 24 escenas en seis actos, 25:00 nominales y video original reservado 21:30–22:30. React/TypeScript/Vite/Motion, Canvas limitado y SVG/CSS. Fuente, imágenes, guion y recursos locales. Se conservan Studio, presentador, backups, IndexedDB, import/export y el iniciador Windows con la corrección de rutas estáticas 1.0.1.

## Windows

Extraer el ZIP en una carpeta nueva, usar Node 24 LTS (24.13+ de la serie 24) y ejecutar INICIAR-WINDOWS.cmd. No abrir dist/index.html como archivo. / es el proyector; /presenter es privado; /studio edita. El ZIP compilado funciona sin npm install. Cerrar el servidor anterior antes de iniciar otra copia.

## Aula y votaciones

Leer AULA-OPERACION.md. La opción preferida es un servicio público HTTPS independiente para Android/iPhone con Wi-Fi o datos móviles. No se genera ningún QR de votación con localhost. Los QR no se habilitan hasta configurar un origen compatible mediante el panel privado. Su clave se guarda sólo en data/voting-private.json, excluida de Git/ZIP/exportaciones.

El servicio independiente está publicado en https://buscag-el-experimento-votos.reedyrook2.chatgpt.site y pasó preflight HTTP externo. La PC se autoriza con el botón Conectar encuestas siguiendo CONECTAR-ENCUESTAS.md. Ver PENDIENTES.md. No se afirma funcionamiento en teléfonos físicos. El modo «Manos levantadas» funciona localmente y conserva resultados manuales separados de votos online. El ensayo usa ejemplos ficticios rotulados y nunca borra datos reales.

GitHub es privado; su QR requiere una cuenta con acceso. El dominio público confirmado por el titular es buscag-2677c.web.app. La demo usa el entorno de prueba documentado, buscag-prueba.web.app, y requiere ensayo con dos cuentas autorizadas. Ningún QR demuestra por sí solo que el MVP esté operativo.

## Desarrollo y pruebas

```sh
npm ci
npm run build
npm test
npm run test:portable
npm run verify:qr
node scripts/scene-text-qa.mjs docs/PROYECCION-TEXTO-2.5.json
node scripts/projection-qa.mjs
npm run test:classroom
npm run pack:windows
```

Para las pruebas de navegador hace falta Chromium de Playwright o /usr/bin/chromium. test:classroom revisa 24 escenas, 1080p/720p, dos encuestas con Worker/SQL sintéticos, QR decodificados en pantalla, viewports Android/iPhone y conteo manual. Es emulación de red y dispositivos, no aceptación física. test:browser puede apuntar a un ZIP extraído mediante BUSCAG_TEST_PACKAGE_DIR. No reconstruye ese paquete.

Servidor de producción de esta presentación local: node server/index.mjs. Desarrollo: npm run dev. No copiar variables o secretos del MVP. No se cambia src/code, Firebase, Supabase ni ramas principales.

SCRIPT.md contiene el discurso nuevo y STORYBOARD.md el resumen escena por escena. docs/archive conserva el guion/storyboard anteriores y el proyecto original. Exportar antes de restaurar/importar otra versión. Un proyecto anterior puede conservar textos pero requerirá asignar actos y ajustar tiempos antes del ensayo nuevo.

## Conexión simplificada 2.1.1

La conexión manual de claves descrita en versiones anteriores queda reemplazada por **Conectar encuestas** → **Abrir autorización privada** → comparar código y autorizar con tu cuenta propietaria ChatGPT. No hace falta administrar ADMIN_KEY. Seguir CONECTAR-ENCUESTAS.md. La comprobación final con la sesión real del propietario y teléfonos físicos sigue pendiente del titular.

La versión 2.1.1 corrige un rechazo real del runtime de Sites antes de mostrar el código. Ver CORRECCION-AUTORIZACION-2.1.1.md. Usar un enlace de conexión nuevo.

## Revisión funcional de 25 minutos

Guion completo y PDF: docs/Guion_BuscAG_Valentino_German_25min.pdf. Cambios: docs/REVISION_CONTENIDO_25.md. Auditoría de funciones reales: docs/AUDITORIA_FUNCIONES.md. 24 escenas, 12 minutos de intervención por estudiante y un minuto de video. Usar carpeta nueva o respaldar y restaurar la plantilla desde Studio; los proyectos de 30 minutos conservan sus propios tiempos al importarse.


## Proyección cinematográfica

La edición 2.5 conserva el guion privado, los actos y la duración de la edición 2.4 (`bfc9d91`). Recupera explicaciones de la 2.3 para que se entiendan los pasos de la demostración, los permisos, la validación y el piloto sin perder espacio de lectura. La [comparación visual](docs/COMPARACION-2.3-2.4-2.5.pdf) muestra las 24 escenas de las tres versiones. La apertura recoge el negro y el azul del anuncio. El minuto de video previsto en el guion se conserva en la escena 20. Su espacio multimedia mantiene la configuración y el contenido del proyecto de origen.

La composición de proyección está en `src/projection.css`. Inter, la brújula, las capturas y los fotogramas del anuncio se sirven localmente. Los QR son vectoriales, con cuatro módulos blancos de margen. Cada QR ocupa desde el inicio aproximadamente el 73 % de la altura del escenario. Los QR de votación aparecen en sus encuestas, el de la app en la escena 21 y el del repositorio en la escena 23. Hacé clic en cualquier QR para ampliarlo sobre fondo blanco hasta el 92 % de la altura en 16:9. Escape o el botón de cierre devuelven el foco al QR original y conservan la escena. La votación sigue recibiendo actualizaciones mientras el código está ampliado. El cierre dedica la pantalla al símbolo y al lema de BuscAG. La proyección conserva el avance manual. Elegir **Rendimiento bajo** en Studio o reducir movimiento desde el sistema desactiva la animación del escenario.

`projection-qa.mjs` guarda capturas y métricas a 1920×1080 y 1280×720 en `generated/projection/`. Usa un servicio de votación aislado y decodifica los QR directamente desde el navegador. La comprobación física de distancia, iluminación y teléfonos depende del salón.
