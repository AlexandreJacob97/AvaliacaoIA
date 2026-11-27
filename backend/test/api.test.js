import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/database.js";

let temporaryDirectory;
let database;
let server;
let baseUrl;

before(async () => {
  temporaryDirectory = mkdtempSync(path.join(os.tmpdir(), "jao-lanches-test-"));
  database = createDatabase(path.join(temporaryDirectory, "test.sqlite"));
  server = createApp(database).listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  database.close();
  rmSync(temporaryDirectory, { recursive: true, force: true });
});

async function request(pathname, options) {
  return fetch(`${baseUrl}${pathname}`, options);
}

async function postOrder(items, additionalFields = {}) {
  return request("/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...additionalFields, items })
  });
}

test("health endpoint responds with status ok", async () => {
  const response = await request("/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("CORS allows the local frontend and rejects other origins", async () => {
  const allowedOrigin = "http://127.0.0.1:5501";
  const preflight = await request("/api/orders", {
    method: "OPTIONS",
    headers: {
      Origin: allowedOrigin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), allowedOrigin);

  const blocked = await request("/api/products", {
    headers: { Origin: "https://untrusted.example" }
  });
  assert.equal(blocked.status, 403);
  assert.equal((await blocked.json()).error.code, "ORIGIN_NOT_ALLOWED");
});

test("products list contains all required fields and the eight seed products", async () => {
  const response = await request("/api/products");
  const products = await response.json();
  assert.equal(response.status, 200);
  assert.equal(products.length, 8);
  for (const product of products) {
    assert.equal(typeof product.id, "number");
    assert.equal(typeof product.name, "string");
    assert.equal(typeof product.description, "string");
    assert.equal(typeof product.price, "number");
    assert.equal(typeof product.category, "string");
    assert.equal(product.available, true);
  }
});

test("categories list returns the catalog categories", async () => {
  const response = await request("/api/categories");
  assert.deepEqual(await response.json(), ["Bebidas", "Lanches", "Porções"]);
});

test("unknown product returns 404", async () => {
  const response = await request("/api/products/999");
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, "PRODUCT_NOT_FOUND");
});

test("available product can be retrieved by id", async () => {
  const response = await request("/api/products/1");
  assert.equal(response.status, 200);
  const product = await response.json();
  assert.equal(product.id, 1);
  assert.equal(product.name, "X-Jão Especial");
  assert.equal(product.price, 24.9);
});

test("valid order is persisted and server calculates the item and total amounts", async () => {
  const response = await postOrder([
    { productId: 1, quantity: 2 },
    { productId: 4, quantity: 1 }
  ]);
  const order = await response.json();
  assert.equal(response.status, 201);
  assert.match(order.id, /^[\da-f-]{36}$/i);
  assert.equal(order.status, "confirmed");
  assert.equal(order.items[0].unitPrice, 24.9);
  assert.equal(order.items[0].subtotal, 49.8);
  assert.equal(order.items[1].subtotal, 14.9);
  assert.equal(order.total, 64.7);
  assert.ok(Number.isNaN(Date.parse(order.createdAt)) === false);

  const storedOrder = database.prepare("SELECT total_cents FROM orders WHERE id = ?").get(order.id);
  const storedItem = { ...database.prepare("SELECT name, unit_price_cents, quantity, subtotal_cents FROM order_items WHERE order_id = ? AND product_id = 1").get(order.id) };
  assert.equal(storedOrder.total_cents, 6470);
  assert.deepEqual(storedItem, {
    name: "X-Jão Especial",
    unit_price_cents: 2490,
    quantity: 2,
    subtotal_cents: 4980
  });
});

test("empty or missing order items are rejected", async () => {
  for (const items of [[], undefined]) {
    const response = await postOrder(items);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "EMPTY_ORDER");
  }
});

test("zero, negative, fractional and non-numeric quantities are rejected", async () => {
  for (const quantity of [0, -1, 1.5, "2", null]) {
    const response = await postOrder([{ productId: 1, quantity }]);
    assert.equal(response.status, 400, `quantity ${JSON.stringify(quantity)} should fail`);
    assert.equal((await response.json()).error.code, "INVALID_QUANTITY");
  }
});

test("unknown product ids are rejected", async () => {
  const response = await postOrder([{ productId: 999, quantity: 1 }]);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, "PRODUCT_NOT_FOUND");
});

test("unavailable products cannot be ordered", async () => {
  database.prepare("UPDATE products SET available = 0 WHERE id = 8").run();
  try {
    const response = await postOrder([{ productId: 8, quantity: 1 }]);
    assert.equal(response.status, 409);
    assert.equal((await response.json()).error.code, "PRODUCT_UNAVAILABLE");
    assert.equal((await (await request("/api/products")).json()).some(product => product.id === 8), false);
  } finally {
    database.prepare("UPDATE products SET available = 1 WHERE id = 8").run();
  }
});

test("client supplied prices and totals are rejected", async () => {
  const itemPrice = await postOrder([{ productId: 1, quantity: 1, unitPrice: 0.01 }]);
  assert.equal(itemPrice.status, 400);
  assert.equal((await itemPrice.json()).error.code, "CLIENT_PRICE_NOT_ALLOWED");

  const orderTotal = await postOrder([{ productId: 1, quantity: 1 }], { total: 0.01 });
  assert.equal(orderTotal.status, 400);
  assert.equal((await orderTotal.json()).error.code, "CLIENT_PRICE_NOT_ALLOWED");
});

test("malformed JSON receives a controlled Portuguese error", async () => {
  const response = await request("/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{"
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: { code: "INVALID_JSON", message: "O corpo da requisição contém JSON inválido." }
  });
});

test("unexpected errors return controlled JSON without internal details", async () => {
  const failingDatabase = createDatabase(":memory:");
  const failingServer = createApp(failingDatabase).listen(0);
  await new Promise(resolve => failingServer.once("listening", resolve));
  const failingUrl = `http://127.0.0.1:${failingServer.address().port}`;
  failingDatabase.close();

  const originalError = console.error;
  console.error = () => {};
  try {
    const response = await fetch(`${failingUrl}/api/products`);
    const body = await response.json();
    assert.equal(response.status, 500);
    assert.deepEqual(body, {
      error: { code: "INTERNAL_ERROR", message: "Ocorreu um erro interno. Tente novamente." }
    });
    assert.equal(JSON.stringify(body).includes("stack"), false);
  } finally {
    console.error = originalError;
    await new Promise((resolve, reject) => failingServer.close(error => error ? reject(error) : resolve()));
  }
});

test("data persists when the SQLite database is reopened", () => {
  const order = database.prepare("SELECT id FROM orders ORDER BY rowid DESC LIMIT 1").get();
  const databaseFile = path.join(temporaryDirectory, "test.sqlite");
  database.close();
  database = createDatabase(databaseFile);
  assert.ok(database.prepare("SELECT id FROM orders WHERE id = ?").get(order.id));
});
