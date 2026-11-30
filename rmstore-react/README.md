# RMSTORE React

Frontend de RMSTORE para DSY1104. React consulta Productos para el catálogo y el stock, y Catálogos para las categorías. Los dos microservicios y MySQL se inician con Compose desde el proyecto completo.

## Desarrollo y pruebas

Inicia RMSTORE con `bash iniciar-rmstore-mac.sh` desde la raíz de `RMSTORE-FINAL`. Para levantar React manualmente desde `rmstore-react` con los backends activos:

```bash
npm ci
npm run dev
```

Vite sirve la tienda en [127.0.0.1:5174](http://127.0.0.1:5174) y redirige las rutas de Productos al puerto 8081 y las de Catálogos al 8082.

```bash
npm run test -- --run --coverage
npm run build
```

El reporte Vitest se abre en `coverage/index.html`. El umbral es 60 % por archivo productivo en cada métrica aplicable.

## Vitrina pública en S3

Desde `rmstore-react`, con Docker y ambos microservicios activos:

```bash
npm ci
npm run build:vitrina
```

El comando genera `dist-vitrina/` con React y dos archivos JSON exportados desde Productos y Catálogos. El build usa las rutas del propio sitio para leerlos. Cada nueva exportación incorpora los datos actuales de MySQL. Si un servicio no responde o devuelve un listado vacío, el comando informa el error.

Sube el **contenido** de `dist-vitrina/` a la raíz del bucket del sitio preservando sus carpetas. Mantén `index.html` como documento de inicio y configúralo como documento de error para abrir enlaces directos de React Router. Los objetos `api/productos` y `api/v1/categorias` requieren acceso de lectura desde el sitio y tipo de contenido `application/json`. Al terminar, abre la tienda y comprueba que ambos listados y el detalle carguen.

La vitrina permite consultar una copia del catálogo. El stock en vivo, la administración y la confirmación de compras se demuestran con la versión Docker. Las sesiones y el pago conservan su simulación académica.

## Build con servicios desplegados

Si el equipo publica los backends, copia `.env.example` a `.env.production.local` con las bases públicas y ejecuta `npm run build`. Los microservicios deben permitir el origen del sitio mediante CORS. Las variables `VITE_*` son visibles para el navegador.

Código de los dos backends. [RMSTOREBACKEND](https://github.com/JuqZ47/RMSTOREBACKEND)
