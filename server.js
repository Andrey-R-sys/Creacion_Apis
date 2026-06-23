const http = require("node:http");
const { randomUUID } = require("node:crypto");
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
const { readFile } = require("node:fs/promises");
const path = require("node:path");

const loadLocalEnv = () => {
  const envPath = path.join(__dirname, ".env");
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...valueParts] = trimmed.split("=");
    if (!process.env[key]) process.env[key] = valueParts.join("=").trim();
  }
};

loadLocalEnv();

const PORT = Number(process.env.PORT || 8080);
const PUBLIC_DIR = __dirname;
const DATA_FILE = path.join(__dirname, "data.json");
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "";
const DEMO_SWAGGER_TOKEN = "demo-swagger-token";

const db = {
  users: [
    {
      id: 1,
      name: "Admin API",
      email: "admin@api.dev",
      password: "123456",
      role: "admin",
      createdAt: new Date().toISOString(),
    },
  ],
  tasks: [
    {
      id: 1,
      title: "Disenar endpoints principales",
      priority: "alta",
      status: "pendiente",
      ownerId: 1,
      createdAt: new Date().toISOString(),
    },
  ],
  products: [
    {
      id: 1,
      name: "Laptop de desarrollo",
      category: "Tecnologia",
      price: 18500,
      stock: 8,
    },
    {
      id: 2,
      name: "Silla ergonomica",
      category: "Hogar",
      price: 3299,
      stock: 5,
    },
  ],
  orders: [],
  payments: [],
  aiHistory: [],
};

const loadSavedData = () => {
  if (!existsSync(DATA_FILE)) return;

  try {
    const saved = JSON.parse(readFileSync(DATA_FILE, "utf8").replace(/^\uFEFF/, ""));
    for (const key of Object.keys(db)) {
      if (Array.isArray(saved[key])) db[key] = saved[key];
    }

    for (const user of db.users) {
      if (!user.password) {
        user.password = user.email === "admin@api.dev" ? "123456" : "temporal123";
      }
    }
  } catch (error) {
    console.warn("No se pudo leer data.json, usando datos iniciales.");
  }
};

const saveDb = () => {
  writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
};

loadSavedData();

const sessions = new Map();

const openApi = {
  openapi: "3.0.3",
  info: {
    title: "Laboratorio Profesional de APIs",
    version: "1.0.0",
    description:
      "Backend local con APIs de usuarios, tareas, productos, pedidos, pagos simulados, clima y chat estilo Gemini.",
  },
  servers: [{ url: "http://localhost:8080" }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "Token demo",
      },
    },
  },
  paths: {
    "/api/demo/state": {
      get: {
        tags: ["Demo"],
        summary: "Ver todos los datos actuales del backend",
        responses: {
          200: {
            description: "Estado actual de usuarios, tareas, productos, pedidos y pagos",
          },
        },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Autenticacion"],
        summary: "Registrar usuario",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: {
                name: "Ana Torres",
                email: "ana@email.com",
                password: "123456",
                role: "cliente",
              },
            },
          },
        },
        responses: { 201: { description: "Usuario registrado" } },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Autenticacion"],
        summary: "Iniciar sesion",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: { email: "admin@api.dev", password: "123456" },
            },
          },
        },
        responses: { 200: { description: "Token generado" } },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Autenticacion"],
        summary: "Obtener usuario autenticado",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Usuario autenticado" } },
      },
    },
    "/api/auth/users": {
      get: {
        tags: ["Autenticacion"],
        summary: "Ver usuarios registrados",
        responses: {
          200: {
            description: "Usuarios registrados por autenticacion",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Usuarios registrados.",
                  data: [
                    {
                      id: 1,
                      name: "Admin API",
                      email: "admin@api.dev",
                      role: "admin",
                      createdAt: "2026-06-23T00:00:00.000Z",
                    },
                  ],
                },
              },
            },
          },
        },
      },
    },
    "/api/users": {
      get: {
        tags: ["Usuarios"],
        summary: "Listar usuarios",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Listado de usuarios",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Listado de usuarios.",
                  data: [
                    {
                      id: 1,
                      name: "Admin API",
                      email: "admin@api.dev",
                      role: "admin",
                      createdAt: "2026-06-23T00:00:00.000Z",
                    },
                  ],
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Usuarios"],
        summary: "Crear usuario como admin",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: { name: "Luis Mendoza", email: "luis@email.com", role: "cliente" },
            },
          },
        },
        responses: {
          201: {
            description: "Usuario creado",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Usuario creado por administrador.",
                  data: {
                    id: 2,
                    name: "Luis Mendoza",
                    email: "luis@email.com",
                    role: "cliente",
                    createdAt: "2026-06-23T00:00:00.000Z",
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/tasks": {
      get: {
        tags: ["Tareas"],
        summary: "Listar tareas",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Listado de tareas" } },
      },
      post: {
        tags: ["Tareas"],
        summary: "Crear tarea",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: { title: "Documentar endpoints", priority: "alta" },
            },
          },
        },
        responses: { 201: { description: "Tarea creada" } },
      },
    },
    "/api/tasks/{id}": {
      patch: {
        tags: ["Tareas"],
        summary: "Cambiar estado de tarea",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Tarea actualizada" } },
      },
      delete: {
        tags: ["Tareas"],
        summary: "Eliminar tarea",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Tarea eliminada" } },
      },
    },
    "/api/products": {
      get: {
        tags: ["Productos y ventas"],
        summary: "Listar productos",
        responses: { 200: { description: "Catalogo de productos" } },
      },
      post: {
        tags: ["Productos y ventas"],
        summary: "Crear producto como admin",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: {
                name: "Teclado mecanico",
                category: "Tecnologia",
                price: 799,
                stock: 12,
              },
            },
          },
        },
        responses: { 201: { description: "Producto creado" } },
      },
    },
    "/api/orders": {
      get: {
        tags: ["Productos y ventas"],
        summary: "Listar pedidos",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Listado de pedidos" } },
      },
      post: {
        tags: ["Productos y ventas"],
        summary: "Crear pedido",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: { productId: 1, quantity: 1 },
            },
          },
        },
        responses: { 201: { description: "Pedido creado" } },
      },
    },
    "/api/payments": {
      get: {
        tags: ["Pagos"],
        summary: "Listar pagos",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: "Listado de pagos Stripe o demo" } },
      },
      post: {
        tags: ["Pagos"],
        summary: "Crear pago con Stripe PaymentIntent",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: { orderId: 1, provider: "Stripe" },
            },
          },
        },
        responses: { 201: { description: "PaymentIntent de Stripe o pago demo creado" } },
      },
    },
    "/api/payments/webhook": {
      post: {
        tags: ["Pagos"],
        summary: "Confirmar pago pendiente por webhook simulado",
        responses: { 200: { description: "Pago confirmado" } },
      },
    },
    "/api/weather/current": {
      get: {
        tags: ["Clima"],
        summary: "Consultar clima real con Open-Meteo",
        parameters: [{ name: "city", in: "query", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "Clima actual" } },
      },
    },
    "/api/ai/chat": {
      post: {
        tags: ["Inteligencia artificial"],
        summary: "Chat estilo Gemini",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              example: { prompt: "Explica como funciona una API REST" },
            },
          },
        },
        responses: { 200: { description: "Respuesta generada por Gemini o modo demo local" } },
      },
    },
  },
};

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const sendJson = (res, status, payload) => {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload));
};

const ok = (res, data, message = "Operacion realizada correctamente.", status = 200) => {
  sendJson(res, status, { success: true, message, data });
};

const fail = (res, status, code, message, details = {}) => {
  sendJson(res, status, { success: false, error: { code, message, details } });
};

const nextId = (collection) =>
  collection.length ? Math.max(...collection.map((item) => item.id)) + 1 : 1;

const sanitizeUser = ({ password, ...user }) => user;

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || "");

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const getAuthUser = (req) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return null;

  if (token === DEMO_SWAGGER_TOKEN) {
    const admin = db.users.find((item) => item.role === "admin") || db.users[0];
    return admin ? sanitizeUser(admin) : null;
  }

  const userId = sessions.get(token);
  if (!userId) return null;
  const user = db.users.find((item) => item.id === userId);
  return user ? sanitizeUser(user) : null;
};

const requireAuth = (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    fail(res, 401, "UNAUTHORIZED", "Debes iniciar sesion para usar este endpoint.");
    return null;
  }

  return user;
};

const requireAdmin = (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return null;

  if (user.role !== "admin") {
    fail(res, 403, "FORBIDDEN", "Este endpoint requiere permisos de administrador.");
    return null;
  }

  return user;
};

const weatherDescription = (code) => {
  if ([0].includes(code)) return "Despejado";
  if ([1, 2, 3].includes(code)) return "Parcialmente nublado";
  if ([45, 48].includes(code)) return "Niebla";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "Lluvia";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Nieve";
  if ([95, 96, 99].includes(code)) return "Tormenta";
  return "Condicion no especificada";
};

const currentDemoState = () => ({
  users: db.users.map(sanitizeUser),
  tasks: db.tasks,
  products: db.products,
  orders: db.orders,
  payments: db.payments,
  aiHistory: db.aiHistory,
});

const createStripePaymentIntent = async (order) => {
  if (!STRIPE_SECRET_KEY) return null;

  const params = new URLSearchParams();
  params.set("amount", String(Math.round(order.total * 100)));
  params.set("currency", "mxn");
  params.set("description", `Pedido #${order.id} - Laboratorio APIs`);
  params.set("metadata[orderId]", String(order.id));
  params.set("automatic_payment_methods[enabled]", "true");

  const response = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error?.message || "Stripe no pudo crear el PaymentIntent.");
  }

  return payload;
};

const createStripeCheckoutSession = async (order, req) => {
  if (!STRIPE_SECRET_KEY) return null;

  const origin = `http://${req.headers.host}`;
  const itemNames = order.items.map((item) => `${item.name} x${item.quantity}`).join(", ");
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${origin}/?payment=cancel`);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "mxn");
  params.set("line_items[0][price_data][unit_amount]", String(Math.round(order.total * 100)));
  params.set("line_items[0][price_data][product_data][name]", `Pedido #${order.id}`);
  params.set("line_items[0][price_data][product_data][description]", itemNames);
  params.set("metadata[orderId]", String(order.id));

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error?.message || "Stripe no pudo crear la Checkout Session.");
  }

  return payload;
};

const localAiReply = (prompt) => {
  const text = prompt.toLowerCase();

  if (text.includes("api rest") || text.includes("rest")) {
    return "Gemini demo: una API REST organiza recursos como usuarios, tareas o productos en endpoints. El cliente hace peticiones HTTP como GET, POST, PATCH o DELETE, y el servidor responde normalmente en JSON con datos, mensajes y codigos de estado.";
  }

  if (text.includes("auth") || text.includes("login") || text.includes("token")) {
    return "Gemini demo: la autenticacion valida quien eres. En esta demo haces login, el backend crea un token y luego el frontend lo manda en Authorization: Bearer TOKEN para acceder a rutas protegidas.";
  }

  if (text.includes("swagger") || text.includes("openapi")) {
    return "Gemini demo: Swagger usa una especificacion OpenAPI para mostrar endpoints, parametros, cuerpos JSON, respuestas y botones de prueba. En este proyecto esta disponible en /api-docs.";
  }

  if (text.includes("pago") || text.includes("stripe") || text.includes("mercado")) {
    return "Gemini demo: un pago profesional normalmente se crea en el backend, se confirma por un webhook firmado del proveedor y despues se actualiza el pedido. Aqui se simula ese flujo sin cobrar dinero.";
  }

  if (text.includes("clima")) {
    return "Gemini demo: la API de clima de este proyecto funciona como adaptador. Recibe una ciudad, consulta Open-Meteo desde el backend y devuelve una respuesta JSON mas simple para el frontend.";
  }

  return `Gemini demo: entendi tu pregunta sobre "${prompt}". Para usar Gemini real sin escribir la clave en la pagina, configura GEMINI_API_KEY en el servidor. Mientras tanto, este modo demo mantiene funcionando el chat y todo el backend.`;
};

const extractGeminiText = (payload) => {
  const parts = payload?.candidates?.[0]?.content?.parts || [];
  return parts.map((part) => part.text || "").join("\n").trim();
};

const callGemini = async (prompt) => {
  const models = [...new Set([GEMINI_MODEL, "gemini-2.5-flash", "gemini-2.0-flash", "gemini-flash-latest"])];
  const errors = [];

  for (const model of models) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
        }),
      },
    );

    const payload = await response.json();

    if (response.ok) {
      return {
        model,
        text: extractGeminiText(payload) || "Gemini no devolvio texto.",
        tokens: payload.usageMetadata?.totalTokenCount || null,
      };
    }

    errors.push(`${model}: ${payload.error?.message || "error desconocido"}`);
  }

  throw new Error(errors.join(" | "));
};

const swaggerHtml = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Swagger - Laboratorio APIs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
    <style>
      body { margin: 0; background: #f6f8fb; }
      .live-panel {
        margin: 18px;
        padding: 16px;
        border: 1px solid #d9e2ef;
        border-radius: 8px;
        background: white;
        font-family: Arial, sans-serif;
      }
      .live-panel h1 { margin: 0 0 8px; font-size: 22px; }
      .live-panel p { margin: 0 0 12px; color: #5b6678; }
      .live-panel pre {
        max-height: 300px;
        overflow: auto;
        margin: 0;
        padding: 12px;
        border-radius: 8px;
        background: #0f172a;
        color: #dbeafe;
      }
      .live-actions { display: flex; gap: 8px; margin-bottom: 12px; }
      .live-actions button, .live-actions a {
        border: 0;
        border-radius: 8px;
        background: #2563eb;
        color: white;
        cursor: pointer;
        font-weight: 700;
        padding: 9px 12px;
        text-decoration: none;
      }
    </style>
  </head>
  <body>
    <section class="live-panel">
      <h1>Datos actuales del backend</h1>
      <p>Esta caja lee <code>/api/demo/state</code>. Si creas usuarios o pagos desde la pagina, pulsa actualizar aqui o ejecuta el endpoint en Swagger.</p>
      <div class="live-actions">
        <button id="refresh-live-data">Actualizar datos</button>
        <a href="/api/demo/state" target="_blank" rel="noreferrer">Abrir JSON</a>
      </div>
      <pre id="live-data">Cargando...</pre>
    </section>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      async function refreshLiveData() {
        const response = await fetch("/api/demo/state");
        const payload = await response.json();
        document.querySelector("#live-data").textContent = JSON.stringify(payload, null, 2);
      }

      document.querySelector("#refresh-live-data").addEventListener("click", refreshLiveData);
      refreshLiveData();

      window.ui = SwaggerUIBundle({
        url: "/openapi.json",
        dom_id: "#swagger-ui",
        persistAuthorization: true,
        docExpansion: "list",
        defaultModelsExpandDepth: 1,
        requestInterceptor: (request) => {
          request.headers.Authorization = "Bearer ${DEMO_SWAGGER_TOKEN}";
          return request;
        }
      });
    </script>
  </body>
</html>`;

const serveStatic = async (res, pathname) => {
  const filePath = pathname === "/" ? "/index.html" : pathname;
  const resolved = path.resolve(PUBLIC_DIR, `.${filePath}`);

  if (!resolved.startsWith(PUBLIC_DIR)) {
    return fail(res, 403, "FORBIDDEN", "Ruta no permitida.");
  }

  try {
    const data = await readFile(resolved);
    const ext = path.extname(resolved);
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(data);
  } catch {
    fail(res, 404, "NOT_FOUND", "Archivo no encontrado.");
  }
};

const handleApi = async (req, res, url) => {
  const method = req.method;
  const pathname = url.pathname;
  const body = ["POST", "PATCH", "PUT"].includes(method) ? await readBody(req) : {};

  if (body === null) {
    return fail(res, 400, "INVALID_JSON", "El cuerpo de la peticion no es JSON valido.");
  }

  if (method === "GET" && pathname === "/api/demo/state") {
    return ok(res, currentDemoState(), "Estado actual del backend.");
  }

  if (method === "POST" && pathname === "/api/auth/register") {
    if (!body.name || !body.email || !body.password) {
      return fail(res, 400, "VALIDATION_ERROR", "Nombre, email y contrasena son requeridos.");
    }

    if (!isEmail(body.email)) {
      return fail(res, 400, "VALIDATION_ERROR", "El email no tiene un formato valido.");
    }

    if (body.password.length < 6) {
      return fail(res, 400, "VALIDATION_ERROR", "La contrasena debe tener al menos 6 caracteres.");
    }

    if (db.users.some((user) => user.email === body.email.trim().toLowerCase())) {
      return fail(res, 409, "EMAIL_EXISTS", "Ya existe un usuario con ese email.");
    }

    const user = {
      id: nextId(db.users),
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      password: body.password,
      role: body.role || "cliente",
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    saveDb();
    return ok(res, sanitizeUser(user), "Usuario registrado correctamente.", 201);
  }

  if (method === "POST" && pathname === "/api/auth/login") {
    const user = db.users.find(
      (item) => item.email === String(body.email || "").trim().toLowerCase() && item.password === body.password,
    );

    if (!user) {
      return fail(res, 401, "INVALID_CREDENTIALS", "Email o contrasena incorrectos.");
    }

    const token = `demo_${randomUUID()}`;
    sessions.set(token, user.id);

    return ok(res, {
      accessToken: token,
      tokenType: "Bearer",
      user: sanitizeUser(user),
    }, "Login correcto. Token generado.");
  }

  if (method === "GET" && pathname === "/api/auth/me") {
    const user = requireAuth(req, res);
    if (!user) return;
    return ok(res, { user }, "Usuario autenticado.");
  }

  if (method === "GET" && pathname === "/api/auth/users") {
    return ok(res, db.users.map(sanitizeUser), "Usuarios registrados.");
  }

  if (method === "POST" && pathname === "/api/auth/logout") {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (token) sessions.delete(token);
    return ok(res, null, "Sesion cerrada correctamente.");
  }

  if (method === "GET" && pathname === "/api/users") {
    return ok(res, db.users.map(sanitizeUser), "Listado de usuarios.");
  }

  if (method === "POST" && pathname === "/api/users") {
    if (!requireAdmin(req, res)) return;

    if (!body.name || !isEmail(body.email)) {
      return fail(res, 400, "VALIDATION_ERROR", "Nombre y email valido son requeridos.");
    }

    if (db.users.some((user) => user.email === body.email.trim().toLowerCase())) {
      return fail(res, 409, "EMAIL_EXISTS", "El email ya esta registrado.");
    }

    const user = {
      id: nextId(db.users),
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      password: "temporal123",
      role: body.role || "cliente",
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    saveDb();
    return ok(res, sanitizeUser(user), "Usuario creado por administrador.", 201);
  }

  if (method === "GET" && pathname === "/api/tasks") {
    return ok(res, db.tasks, "Listado de tareas.");
  }

  if (method === "POST" && pathname === "/api/tasks") {
    const user = requireAuth(req, res);
    if (!user) return;

    if (!body.title || body.title.trim().length < 3) {
      return fail(res, 400, "VALIDATION_ERROR", "El titulo debe tener al menos 3 caracteres.");
    }

    const task = {
      id: nextId(db.tasks),
      title: body.title.trim(),
      priority: body.priority || "media",
      status: "pendiente",
      ownerId: user.id,
      createdAt: new Date().toISOString(),
    };

    db.tasks.push(task);
    saveDb();
    return ok(res, task, "Tarea creada.", 201);
  }

  const taskMatch = pathname.match(/^\/api\/tasks\/(\d+)$/);
  if (taskMatch && method === "PATCH") {
    const user = requireAuth(req, res);
    if (!user) return;
    const task = db.tasks.find((item) => item.id === Number(taskMatch[1]));
    if (!task) return fail(res, 404, "NOT_FOUND", "La tarea no existe.");
    if (user.role !== "admin" && task.ownerId !== user.id) {
      return fail(res, 403, "FORBIDDEN", "No puedes modificar tareas de otro usuario.");
    }

    task.status = task.status === "pendiente" ? "completada" : "pendiente";
    saveDb();
    return ok(res, task, "Tarea actualizada.");
  }

  if (taskMatch && method === "DELETE") {
    const user = requireAuth(req, res);
    if (!user) return;
    const index = db.tasks.findIndex((item) => item.id === Number(taskMatch[1]));
    if (index === -1) return fail(res, 404, "NOT_FOUND", "La tarea no existe.");
    const task = db.tasks[index];
    if (user.role !== "admin" && task.ownerId !== user.id) {
      return fail(res, 403, "FORBIDDEN", "No puedes eliminar tareas de otro usuario.");
    }

    db.tasks.splice(index, 1);
    saveDb();
    return ok(res, { id: Number(taskMatch[1]) }, "Tarea eliminada.");
  }

  if (method === "GET" && pathname === "/api/products") {
    return ok(res, db.products, "Catalogo de productos.");
  }

  if (method === "POST" && pathname === "/api/products") {
    if (!requireAdmin(req, res)) return;

    const price = Number(body.price);
    const stock = Number(body.stock);
    if (!body.name || price <= 0 || stock < 0) {
      return fail(res, 400, "VALIDATION_ERROR", "Nombre, precio y stock validos son requeridos.");
    }

    const product = {
      id: nextId(db.products),
      name: body.name.trim(),
      category: body.category || "General",
      price,
      stock,
    };

    db.products.push(product);
    saveDb();
    return ok(res, product, "Producto creado.", 201);
  }

  if (method === "GET" && pathname === "/api/orders") {
    return ok(res, db.orders, "Listado de pedidos.");
  }

  if (method === "POST" && pathname === "/api/orders") {
    const user = requireAuth(req, res);
    if (!user) return;
    const product = db.products.find((item) => item.id === Number(body.productId));
    const quantity = Number(body.quantity);
    if (!product) return fail(res, 404, "NOT_FOUND", "Producto no encontrado.");
    if (quantity <= 0) return fail(res, 400, "VALIDATION_ERROR", "La cantidad debe ser mayor a cero.");
    if (product.stock < quantity) {
      return fail(res, 409, "INSUFFICIENT_STOCK", "No hay inventario suficiente.", {
        availableStock: product.stock,
      });
    }

    product.stock -= quantity;
    const order = {
      id: nextId(db.orders),
      userId: user.id,
      items: [{ productId: product.id, name: product.name, quantity, price: product.price }],
      total: product.price * quantity,
      status: "pending_payment",
      createdAt: new Date().toISOString(),
    };
    db.orders.push(order);
    saveDb();
    return ok(res, order, "Pedido creado y stock actualizado.", 201);
  }

  if (method === "GET" && pathname === "/api/payments") {
    return ok(res, db.payments, "Listado de pagos.");
  }

  if (method === "POST" && pathname === "/api/payments") {
    if (!requireAuth(req, res)) return;
    const order = db.orders.find((item) => item.id === Number(body.orderId));
    if (!order) return fail(res, 404, "NOT_FOUND", "Primero crea un pedido.");

    let stripePaymentIntent = null;
    let stripeCheckoutSession = null;
    let provider = body.provider || "Stripe";
    let status = "requires_confirmation";
    let providerPaymentId = `pay_demo_${randomUUID().slice(0, 8)}`;
    let clientSecret = null;
    let checkoutUrl = null;
    let mode = "stripe_demo_without_secret_key";

    if (provider === "Stripe") {
      try {
        stripeCheckoutSession = await createStripeCheckoutSession(order, req);
        if (stripeCheckoutSession) {
          status = stripeCheckoutSession.payment_status || stripeCheckoutSession.status || "open";
          providerPaymentId = stripeCheckoutSession.id;
          clientSecret = stripeCheckoutSession.client_secret || null;
          checkoutUrl = stripeCheckoutSession.url || null;
          mode = "stripe_checkout_session";
        }
      } catch (error) {
        return fail(res, 502, "STRIPE_API_ERROR", "Stripe no pudo crear la pagina de pago.", {
          message: error.message,
        });
      }
    }

    const payment = {
      id: nextId(db.payments),
      orderId: order.id,
      provider,
      amount: order.total,
      currency: "mxn",
      status,
      providerPaymentId,
      clientSecret,
      checkoutUrl,
      mode,
      stripePaymentIntent,
      stripeCheckoutSession,
      createdAt: new Date().toISOString(),
    };
    db.payments.push(payment);
    saveDb();
    const message =
      mode === "stripe_checkout_session"
        ? "Pagina de pago de Stripe creada correctamente."
        : "Pago demo creado. Agrega STRIPE_SECRET_KEY para abrir Stripe Checkout real.";
    return ok(res, payment, message, 201);
  }

  if (method === "POST" && pathname === "/api/payments/webhook") {
    const payment = db.payments.find((item) => item.status !== "paid");
    if (!payment) return fail(res, 404, "NOT_FOUND", "No hay pagos pendientes por confirmar.");
    payment.status = "paid";
    const order = db.orders.find((item) => item.id === payment.orderId);
    if (order) order.status = "paid";
    saveDb();
    return ok(res, { payment, order }, "Webhook simulado validado. Pago confirmado.");
  }

  if (method === "GET" && pathname === "/api/weather/current") {
    const city = url.searchParams.get("city")?.trim();
    if (!city || city.length < 2) {
      return fail(res, 400, "VALIDATION_ERROR", "La ciudad es requerida.");
    }

    try {
      const searchUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es&format=json`;
      const searchResponse = await fetch(searchUrl);
      const searchPayload = await searchResponse.json();
      const place = searchPayload.results?.[0];
      if (!place) {
        return fail(res, 404, "CITY_NOT_FOUND", "No se encontro esa ciudad en Open-Meteo.");
      }

      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
      const weatherResponse = await fetch(weatherUrl);
      const weatherPayload = await weatherResponse.json();
      const current = weatherPayload.current;
      return ok(res, {
        city: `${place.name}, ${place.country}`,
        latitude: place.latitude,
        longitude: place.longitude,
        temperatureC: current.temperature_2m,
        condition: weatherDescription(current.weather_code),
        humidity: current.relative_humidity_2m,
        windSpeedKmh: current.wind_speed_10m,
        source: "Open-Meteo",
      }, "Clima real consultado correctamente.");
    } catch {
      return fail(res, 503, "WEATHER_API_ERROR", "No se pudo consultar la API de clima.");
    }
  }

  if (method === "POST" && pathname === "/api/ai/chat") {
    const prompt = String(body.prompt || "").trim();
    if (prompt.length < 10) {
      return fail(res, 400, "VALIDATION_ERROR", "El prompt debe tener al menos 10 caracteres.");
    }

    let answerText = localAiReply(prompt);
    let provider = "Gemini demo local sin API key";
    let model = "gemini-demo-local";
    let tokens = Math.ceil(prompt.length / 4) + 48;

    if (GEMINI_API_KEY) {
      try {
        const gemini = await callGemini(prompt);
        answerText = gemini.text;
        provider = "Google Gemini";
        model = gemini.model;
        tokens = gemini.tokens;
      } catch (error) {
        answerText = `Gemini no respondio correctamente: ${error.message}. Active modo demo local para mantener el chat funcionando.`;
        provider = "Gemini con fallback local";
      }
    }

    const answer = {
      id: nextId(db.aiHistory),
      prompt,
      answer: answerText,
      model,
      provider,
      tokens,
      createdAt: new Date().toISOString(),
    };
    db.aiHistory.push(answer);
    saveDb();
    return ok(res, answer, provider === "Google Gemini" ? "Respuesta real de Gemini generada." : "Respuesta de Gemini demo generada.");
  }

  fail(res, 404, "NOT_FOUND", "Endpoint no encontrado.");
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/api-docs") {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    return res.end(swaggerHtml);
  }

  if (url.pathname === "/openapi.json") {
    return sendJson(res, 200, openApi);
  }

  if (url.pathname.startsWith("/api/")) {
    return handleApi(req, res, url);
  }

  return serveStatic(res, url.pathname);
});

server.listen(PORT, () => {
  console.log(`Servidor listo en http://localhost:${PORT}`);
  console.log(`Swagger disponible en http://localhost:${PORT}/api-docs`);
});
