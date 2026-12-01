# RMSTORE React — Frontend integrado

Este frontend ya consume el microservicio Spring Boot de productos. **Primero inicia MySQL y Spring Boot**.

Lee el manual completo: [`../README.md`](../README.md).

```bash
npm ci
npm run dev
```

Abre http://localhost:5174. Vite envía `/api` a Productos en el puerto 8081
y `/api/v1` a Catálogos en el puerto 8082.

El login, el registro y la administración de usuarios pasan por la API de Productos.
React guarda el JWT en `sessionStorage`, lo incluye en la administración y lo
envía al descontar stock desde el checkout o el POS. El carrito se conserva
mientras el cliente inicia sesión. Las cuentas antiguas del navegador requieren
alta mediante el registro o el panel de usuarios.

Para regenerar la vitrina de solo lectura, inicia las dos API y ejecuta
`npm run build:vitrina`. La salida `dist-vitrina/` contiene los listados
exportados desde MySQL. Para el frontend completo con API HTTPS, configura
`.env.production.local` a partir de `.env.example` y ejecuta `npm run build`.
