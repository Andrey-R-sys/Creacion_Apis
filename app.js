const output = document.querySelector("#api-output code");
const statusBadge = document.querySelector("#http-status");
const API_BASE = window.location.protocol === "file:" ? "http://127.0.0.1:8080" : "";

let authToken = localStorage.getItem("apiToken") || "";
let currentUser = JSON.parse(localStorage.getItem("apiUser") || "null");

const showResponse = (status, payload) => {
  statusBadge.textContent = status;
  statusBadge.className = `http-status ${status >= 400 ? "error" : "ok"}`;
  output.textContent = JSON.stringify(payload, null, 2);
};

const formData = (form) => Object.fromEntries(new FormData(form).entries());

const api = async (path, options = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
    const payload = await response.json();
    showResponse(response.status, payload);
    return { response, payload };
  } catch (error) {
    const payload = {
      success: false,
      error: {
        code: "BACKEND_UNAVAILABLE",
        message: "No se pudo conectar con el backend local.",
        details: {
          help: "Abre la pagina desde http://127.0.0.1:8080 o ejecuta: node server.js",
        },
      },
    };
    showResponse(503, payload);
    return { response: { ok: false, status: 503 }, payload };
  }
};

const addChatMessage = (role, text, label = role === "user" ? "Tu" : "Gemini") => {
  const chat = document.querySelector("#gemini-chat");
  if (!chat) return;

  const message = document.createElement("div");
  message.className = `chat-message ${role}`;
  const strong = document.createElement("strong");
  strong.textContent = label;
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  message.append(strong, paragraph);
  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;
};

const setAiMode = (provider) => {
  const badge = document.querySelector("#ai-mode");
  if (!badge) return;
  badge.textContent = provider?.includes("Google Gemini") ? "Gemini real" : "Gemini demo";
  badge.className = `badge ${provider?.includes("Google Gemini") ? "success" : "warning"}`;
};

const renderUsers = (users = []) => {
  const container = document.querySelector("#users-list");
  container.innerHTML = "";

  users.forEach((user) => {
    const item = document.createElement("article");
    item.className = "item";
    item.innerHTML = `
      <div class="item-header">
        <div>
          <strong>${user.name}</strong>
          <small>${user.email}</small>
        </div>
        <span class="badge">${user.role}</span>
      </div>
      <small>ID: ${user.id} | Creado: ${new Date(user.createdAt).toLocaleString()}</small>
    `;
    container.appendChild(item);
  });
};

const renderTasks = (tasks = []) => {
  const container = document.querySelector("#tasks-list");
  container.innerHTML = "";

  tasks.forEach((task) => {
    const item = document.createElement("article");
    item.className = "item";
    item.innerHTML = `
      <div class="item-header">
        <div>
          <strong>${task.title}</strong>
          <small>Prioridad: ${task.priority}</small>
        </div>
        <span class="badge ${task.status === "completada" ? "success" : "warning"}">${task.status}</span>
      </div>
      <div class="actions">
        <button class="ghost" data-action="toggle-task" data-id="${task.id}">PATCH /tasks/${task.id}</button>
        <button class="ghost danger" data-action="delete-task" data-id="${task.id}">DELETE /tasks/${task.id}</button>
      </div>
    `;
    container.appendChild(item);
  });
};

const renderProducts = (products = []) => {
  const container = document.querySelector("#products-list");
  const productSelect = document.querySelector("#order-product");
  container.innerHTML = "";
  productSelect.innerHTML = "";

  products.forEach((product) => {
    const item = document.createElement("article");
    item.className = "item";
    item.innerHTML = `
      <div class="item-header">
        <div>
          <strong>${product.name}</strong>
          <small>${product.category} | $${product.price.toLocaleString("es-MX")}</small>
        </div>
        <span class="badge ${product.stock > 0 ? "success" : "warning"}">Stock: ${product.stock}</span>
      </div>
    `;
    container.appendChild(item);

    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = `${product.name} - stock ${product.stock}`;
    productSelect.appendChild(option);
  });
};

const renderOrders = (orders = []) => {
  const orderSelect = document.querySelector("#payment-order");
  orderSelect.innerHTML = "";

  orders.forEach((order) => {
    const option = document.createElement("option");
    option.value = order.id;
    option.textContent = `Pedido #${order.id} - $${order.total.toLocaleString("es-MX")} - ${order.status}`;
    orderSelect.appendChild(option);
  });
};

const renderPayments = (payments = []) => {
  const list = document.querySelector("#payments-list");
  list.innerHTML = "";

  payments.forEach((payment) => {
    const item = document.createElement("article");
    item.className = "item";
    item.innerHTML = `
      <div class="item-header">
        <div>
          <strong>Pago #${payment.id}</strong>
          <small>${payment.provider} | ${payment.mode || "demo"} | Pedido #${payment.orderId} | $${payment.amount.toLocaleString("es-MX")}</small>
          <small>${payment.providerPaymentId || ""}</small>
        </div>
        <span class="badge ${payment.status === "paid" ? "success" : "warning"}">${payment.status}</span>
      </div>
      ${
        payment.checkoutUrl
          ? `<div class="actions"><a class="button-link" href="${payment.checkoutUrl}" target="_blank" rel="noreferrer">Abrir pago Stripe</a></div>`
          : ""
      }
    `;
    list.appendChild(item);
  });
};

const loadProducts = async () => {
  const { response, payload } = await api("/api/products");
  if (response.ok) renderProducts(payload.data);
};

const loadOrders = async () => {
  const { response, payload } = await api("/api/orders");
  if (response.ok) renderOrders(payload.data);
};

const loadPayments = async () => {
  const { response, payload } = await api("/api/payments");
  if (response.ok) renderPayments(payload.data);
};

const loadTasks = async () => {
  const { response, payload } = await api("/api/tasks");
  if (response.ok) renderTasks(payload.data);
};

const loadUsers = async () => {
  const { response, payload } = await api("/api/users");
  if (response.ok) renderUsers(payload.data);
};

const refreshCommerce = async () => {
  await loadProducts();
  if (authToken) await loadOrders();
};

const demoLogin = async () => {
  if (authToken) {
    const { response } = await api("/api/auth/me");
    if (response.ok) return true;

    authToken = "";
    currentUser = null;
    localStorage.removeItem("apiToken");
    localStorage.removeItem("apiUser");
  }

  const { response, payload } = await api("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: "admin@api.dev", password: "123456" }),
  });

  if (!response.ok) return false;

  authToken = payload.data.accessToken;
  currentUser = payload.data.user;
  localStorage.setItem("apiToken", authToken);
  localStorage.setItem("apiUser", JSON.stringify(currentUser));
  return true;
};

const bootstrap = async () => {
  const logged = await demoLogin();
  await loadProducts();

  if (logged) {
    await loadUsers();
    await loadTasks();
    await loadOrders();
    await loadPayments();
  }
};

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", async () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".module").forEach((module) => module.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`#${button.dataset.target}`).classList.add("active");

    if (button.dataset.target === "users") await loadUsers();
    if (button.dataset.target === "tasks") await loadTasks();
    if (button.dataset.target === "commerce") await refreshCommerce();
    if (button.dataset.target === "payments" && authToken) {
      await loadOrders();
      await loadPayments();
    }
  });
});

document.querySelector("#register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = formData(event.currentTarget);
  const { response } = await api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (response.ok) event.currentTarget.reset();
});

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = formData(event.currentTarget);
  const { response, payload } = await api("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (response.ok) {
    authToken = payload.data.accessToken;
    currentUser = payload.data.user;
    localStorage.setItem("apiToken", authToken);
    localStorage.setItem("apiUser", JSON.stringify(currentUser));
    await refreshCommerce();
  }
});

document.querySelector("#me-button").addEventListener("click", async () => {
  await api("/api/auth/me");
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST" });
  authToken = "";
  currentUser = null;
  localStorage.removeItem("apiToken");
  localStorage.removeItem("apiUser");
});

document.querySelector("#user-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { response } = await api("/api/users", {
    method: "POST",
    body: JSON.stringify(formData(event.currentTarget)),
  });
  if (response.ok) {
    event.currentTarget.reset();
    await loadUsers();
  }
});

document.querySelector("#list-users").addEventListener("click", loadUsers);

document.querySelector("#task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { response } = await api("/api/tasks", {
    method: "POST",
    body: JSON.stringify(formData(event.currentTarget)),
  });
  if (response.ok) {
    event.currentTarget.reset();
    await loadTasks();
  }
});

document.querySelector("#list-tasks").addEventListener("click", loadTasks);

document.querySelector("#tasks-list").addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.action === "toggle-task") {
    await api(`/api/tasks/${button.dataset.id}`, { method: "PATCH" });
  }

  if (button.dataset.action === "delete-task") {
    await api(`/api/tasks/${button.dataset.id}`, { method: "DELETE" });
  }

  await loadTasks();
});

document.querySelector("#product-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { response } = await api("/api/products", {
    method: "POST",
    body: JSON.stringify(formData(event.currentTarget)),
  });
  if (response.ok) {
    event.currentTarget.reset();
    await refreshCommerce();
  }
});

document.querySelector("#list-products").addEventListener("click", loadProducts);

document.querySelector("#order-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { response } = await api("/api/orders", {
    method: "POST",
    body: JSON.stringify(formData(event.currentTarget)),
  });
  if (response.ok) await refreshCommerce();
});

document.querySelector("#payment-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const paymentWindow = window.open("about:blank", "_blank", "noopener");
  if (paymentWindow) {
    paymentWindow.document.write("<p>Creando pagina de pago en Stripe...</p>");
  }

  const { response, payload } = await api("/api/payments", {
    method: "POST",
    body: JSON.stringify(formData(event.currentTarget)),
  });

  if (response.ok) {
    if (payload.data.checkoutUrl && paymentWindow) {
      paymentWindow.location.href = payload.data.checkoutUrl;
    } else if (paymentWindow) {
      paymentWindow.document.body.innerHTML =
        "<p>No se recibio URL de Stripe. Revisa STRIPE_SECRET_KEY o la consola JSON.</p>";
    }
    await loadPayments();
    return;
  }

  if (paymentWindow) {
    paymentWindow.document.body.innerHTML = "<p>No se pudo crear la pagina de pago.</p>";
  }
});

document.querySelector("#payment-webhook").addEventListener("click", async () => {
  await api("/api/payments/webhook", { method: "POST" });
  await loadPayments();
  if (authToken) await loadOrders();
});

document.querySelector("#weather-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { city } = formData(event.currentTarget);
  const { response, payload } = await api(`/api/weather/current?city=${encodeURIComponent(city)}`);

  if (response.ok) {
    const weather = payload.data;
    document.querySelector("#weather-result").innerHTML = `
      <h3>${weather.city}</h3>
      <div class="weather-temp">${weather.temperatureC}°C</div>
      <p>${weather.condition}</p>
      <span class="badge">Humedad ${weather.humidity}%</span>
      <span class="badge">Viento ${weather.windSpeedKmh} km/h</span>
    `;
  }
});

document.querySelector("#ai-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const textarea = form.querySelector("textarea");
  const data = formData(form);
  addChatMessage("user", data.prompt);
  addChatMessage("assistant", "Pensando...", "Gemini");

  const pendingMessages = document.querySelectorAll("#gemini-chat .chat-message.assistant");
  const pending = pendingMessages[pendingMessages.length - 1];

  const { response, payload } = await api("/api/ai/chat", {
    method: "POST",
    body: JSON.stringify(data),
  });

  if (pending) pending.remove();

  if (response.ok) {
    setAiMode(payload.data.provider);
    addChatMessage("assistant", payload.data.answer, "Gemini");
    textarea.value = "";
    return;
  }

  addChatMessage("assistant", payload.error?.message || "No pude responder.", "Gemini");
});

bootstrap();
