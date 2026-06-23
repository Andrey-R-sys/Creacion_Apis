# Laboratorio Profesional de APIs

Aplicacion educativa con frontend, backend local y Swagger/OpenAPI para practicar APIs de usuarios, tareas, productos, pedidos, pagos, clima e inteligencia artificial.

## Ejecutar

```bash
node server.js
```

Luego abre:

- App: http://127.0.0.1:8080
- Swagger: http://127.0.0.1:8080/api-docs
- Estado demo: http://127.0.0.1:8080/api/demo/state

## Variables de entorno

Crea un archivo `.env` local con:

```env
GEMINI_API_KEY=tu_clave_de_gemini
GEMINI_MODEL=gemini-3.5-flash
STRIPE_SECRET_KEY=sk_test_tu_clave_de_stripe
```

No subas `.env` a GitHub.

## Usuario demo

```text
Email: admin@api.dev
Password: 123456
```

## Modulos

- Autenticacion
- Usuarios
- Tareas
- Productos y ventas
- Pagos con Stripe Checkout
- Clima con Open-Meteo
- Chat con Gemini
