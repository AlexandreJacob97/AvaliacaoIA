import { randomUUID } from "node:crypto";
import express from "express";
import path from "node:path";
import { productFromRow, withTransaction } from "./database.js";

const MAX_SAFE_CENTS = Number.MAX_SAFE_INTEGER;
const allowedFrontendOrigins = new Set([
  "http://localhost:5501",
  "http://127.0.0.1:5501"
]);
const manipulatedPriceFields = new Set([
  "price",
  "priceCents",
  "unitPrice",
  "unitPriceCents",
  "subtotal",
  "subtotalCents",
  "total",
  "totalCents"
]);

function apiError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function containsClientPrice(value) {
  return value && typeof value === "object" &&
    Object.keys(value).some(key => manipulatedPriceFields.has(key));
}

export function createApp(database, projectDirectory) {
  const app = express();
  app.disable("x-powered-by");
  app.use((request, response, next) => {
    const origin = request.get("Origin");
    const serverOrigin = `${request.protocol}://${request.get("host")}`;
    const sameOrigin = !origin || origin === serverOrigin;

    if (origin && !sameOrigin && !allowedFrontendOrigins.has(origin)) {
      return next(apiError(403, "ORIGIN_NOT_ALLOWED", "Esta origem não está autorizada."));
    }

    if (origin && !sameOrigin) {
      response.setHeader("Access-Control-Allow-Origin", origin);
      response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      response.setHeader("Access-Control-Allow-Headers", "Content-Type");
      response.setHeader("Vary", "Origin");
    }

    if (request.method === "OPTIONS") {
      return response.sendStatus(204);
    }
    return next();
  });
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.get("/api/products", (_request, response) => {
    const rows = database.prepare(`
      SELECT id, name, description, price_cents, category, available
      FROM products
      WHERE available = 1
      ORDER BY id
    `).all();
    response.json(rows.map(productFromRow));
  });

  app.get("/api/categories", (_request, response) => {
    const rows = database.prepare(`
      SELECT DISTINCT category
      FROM products
      WHERE available = 1
      ORDER BY category
    `).all();
    response.json(rows.map(row => row.category));
  });

  app.get("/api/products/:id", (request, response, next) => {
    if (!/^[1-9]\d*$/.test(request.params.id)) {
      return next(apiError(404, "PRODUCT_NOT_FOUND", "Produto não encontrado."));
    }

    const row = database.prepare(`
      SELECT id, name, description, price_cents, category, available
      FROM products
      WHERE id = ? AND available = 1
    `).get(Number(request.params.id));
    if (!row) {
      return next(apiError(404, "PRODUCT_NOT_FOUND", "Produto não encontrado."));
    }
    response.json(productFromRow(row));
  });

  app.post("/api/orders", (request, response, next) => {
    try {
      const body = request.body;
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw apiError(400, "INVALID_BODY", "Envie um objeto JSON com a lista de itens.");
      }
      if (containsClientPrice(body)) {
        throw apiError(400, "CLIENT_PRICE_NOT_ALLOWED", "Os preços e o total são calculados pelo servidor.");
      }
      if (!Array.isArray(body.items) || body.items.length === 0) {
        throw apiError(400, "EMPTY_ORDER", "Adicione ao menos um produto ao pedido.");
      }

      const quantities = new Map();
      for (const item of body.items) {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          throw apiError(400, "INVALID_ITEM", "Cada item deve informar produto e quantidade.");
        }
        if (containsClientPrice(item)) {
          throw apiError(400, "CLIENT_PRICE_NOT_ALLOWED", "Os preços e o total são calculados pelo servidor.");
        }
        if (!Number.isSafeInteger(item.productId) || item.productId <= 0) {
          throw apiError(400, "INVALID_PRODUCT_ID", "O identificador do produto deve ser um inteiro positivo.");
        }
        if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
          throw apiError(400, "INVALID_QUANTITY", "A quantidade deve ser um inteiro positivo.");
        }

        const quantity = (quantities.get(item.productId) || 0) + item.quantity;
        if (!Number.isSafeInteger(quantity)) {
          throw apiError(400, "INVALID_QUANTITY", "A quantidade informada é muito grande.");
        }
        quantities.set(item.productId, quantity);
      }

      const findProduct = database.prepare(`
        SELECT id, name, price_cents, available
        FROM products
        WHERE id = ?
      `);
      const items = [];
      let totalCents = 0;
      for (const [productId, quantity] of quantities) {
        const product = findProduct.get(productId);
        if (!product) {
          throw apiError(404, "PRODUCT_NOT_FOUND", `Produto ${productId} não encontrado.`);
        }
        if (!product.available) {
          throw apiError(409, "PRODUCT_UNAVAILABLE", `${product.name} está indisponível.`);
        }
        const subtotalCents = product.price_cents * quantity;
        if (!Number.isSafeInteger(subtotalCents) || totalCents > MAX_SAFE_CENTS - subtotalCents) {
          throw apiError(400, "ORDER_TOTAL_TOO_LARGE", "O valor do pedido excede o limite permitido.");
        }
        totalCents += subtotalCents;
        items.push({
          productId: product.id,
          name: product.name,
          unitPriceCents: product.price_cents,
          quantity,
          subtotalCents
        });
      }

      const order = {
        id: randomUUID(),
        status: "confirmed",
        items,
        totalCents,
        createdAt: new Date().toISOString()
      };

      const insertOrder = database.prepare(`
        INSERT INTO orders (id, status, total_cents, created_at)
        VALUES (?, ?, ?, ?)
      `);
      const insertItem = database.prepare(`
        INSERT INTO order_items (order_id, product_id, name, unit_price_cents, quantity, subtotal_cents)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      withTransaction(database, () => {
        insertOrder.run(order.id, order.status, order.totalCents, order.createdAt);
        for (const item of order.items) {
          insertItem.run(order.id, item.productId, item.name, item.unitPriceCents, item.quantity, item.subtotalCents);
        }
      });

      response.status(201).json({
        id: order.id,
        status: order.status,
        items: order.items.map(item => ({
          productId: item.productId,
          name: item.name,
          unitPrice: item.unitPriceCents / 100,
          quantity: item.quantity,
          subtotal: item.subtotalCents / 100
        })),
        total: order.totalCents / 100,
        createdAt: order.createdAt
      });
    } catch (error) {
      next(error);
    }
  });

  app.use("/api", (_request, _response, next) => {
    next(apiError(404, "NOT_FOUND", "Rota da API não encontrada."));
  });

  if (projectDirectory) {
    app.use("/images", express.static(path.join(projectDirectory, "images"), {
      dotfiles: "deny",
      index: false
    }));
    app.get("/", (_request, response) => response.sendFile("index.html", { root: projectDirectory }));
    app.get("/styles.css", (_request, response) => response.sendFile("styles.css", { root: projectDirectory }));
    app.get("/script.js", (_request, response) => response.sendFile("script.js", { root: projectDirectory }));
  } else {
    app.get("/", (_request, response) => response.status(404).end());
  }

  app.use((error, _request, response, _next) => {
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
      ? error.status
      : 500;
    if (status === 500) {
      console.error("Request failed:", error.message);
    }
    const invalidJson = error.type === "entity.parse.failed";
    const oversizedBody = error.type === "entity.too.large";
    const message = status === 500
      ? "Ocorreu um erro interno. Tente novamente."
      : invalidJson
        ? "O corpo da requisição contém JSON inválido."
        : oversizedBody
          ? "A requisição excede o limite permitido."
          : error.message;
    response.status(status).json({
      error: {
        code: status === 500
          ? "INTERNAL_ERROR"
          : invalidJson
            ? "INVALID_JSON"
            : oversizedBody
              ? "BODY_TOO_LARGE"
              : error.code || "INVALID_REQUEST",
        message
      }
    });
  });

  return app;
}
