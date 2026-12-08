
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

// Use a separate temporary JSON file so tests never modify your real data.
const tempDir = await fs.mkdtemp(
  path.join(os.tmpdir(), "profitpilot-test-")
);

process.env.DATA_FILE = path.join(tempDir, "transactions.json");

const { default: app } = await import("../src/index.js");

let transactionId;

before(async () => {
  await fs.writeFile(process.env.DATA_FILE, "[]", "utf8");
});

after(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

test("GET /api/health returns API status", async () => {
  const response = await request(app).get("/api/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.ok, true);
});

test("GET /api/transactions initially returns an array", async () => {
  const response = await request(app).get("/api/transactions");

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
});

test("POST /api/transactions creates a valid income transaction", async () => {
  const response = await request(app)
    .post("/api/transactions")
    .send({
      type: "income",
      title: "Client payment",
      category: "Sales",
      amount: 10000,
      date: "2026-12-08",
      notes: "Test transaction"
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.type, "income");
  assert.equal(response.body.amount, 10000);

  transactionId = response.body.id;
});

test("POST /api/transactions rejects invalid data", async () => {
  const response = await request(app)
    .post("/api/transactions")
    .send({
      type: "invalid",
      title: "",
      category: "",
      amount: -100,
      date: "invalid"
    });

  assert.equal(response.status, 400);
  assert.ok(response.body.error);
});

test("POST rejects unexpected fields", async () => {
  const response = await request(app)
    .post("/api/transactions")
    .send({
      type: "income",
      title: "Unexpected field test",
      category: "Sales",
      amount: 500,
      date: "2026-12-08",
      admin: true
    });

  assert.equal(response.status, 400);
});

test("GET /api/transactions returns created transaction", async () => {
  const response = await request(app).get("/api/transactions");

  assert.equal(response.status, 200);
  assert.ok(response.body.some(item => item.id === transactionId));
});

test("PUT /api/transactions/:id updates transaction", async () => {
  const response = await request(app)
    .put(`/api/transactions/${transactionId}`)
    .send({
      type: "income",
      title: "Updated client payment",
      category: "Sales",
      amount: 15000,
      date: "2026-12-08",
      notes: "Updated test"
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.amount, 15000);
  assert.equal(response.body.title, "Updated client payment");
});

test("GET /api/summary calculates correct totals", async () => {
  await request(app)
    .post("/api/transactions")
    .send({
      type: "expense",
      title: "Office supplies",
      category: "Office",
      amount: 5000,
      date: "2026-12-08",
      notes: ""
    });

  const response = await request(app)
    .get("/api/summary?month=2026-12");

  assert.equal(response.status, 200);
  assert.equal(response.body.income, 15000);
  assert.equal(response.body.expenses, 5000);
  assert.equal(response.body.profit, 10000);
});

test("GET /api/insights returns insight data", async () => {
  const response = await request(app)
    .get("/api/insights?month=2026-12");

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body.insights));
});

test("GET /api/export returns CSV", async () => {
  const response = await request(app).get("/api/export");

  assert.equal(response.status, 200);
  assert.match(response.headers["content-type"], /text\/csv/);
  assert.match(response.text, /title/);
});

test("DELETE /api/transactions/:id deletes transaction", async () => {
  const response = await request(app)
    .delete(`/api/transactions/${transactionId}`);

  assert.equal(response.status, 204);

  const list = await request(app).get("/api/transactions");

  assert.equal(
    list.body.some(item => item.id === transactionId),
    false
  );
});

test("DELETE returns 404 for missing transaction", async () => {
  const response = await request(app)
    .delete("/api/transactions/999999");

  assert.equal(response.status, 404);
});

test("Invalid month filter returns 400", async () => {
  const response = await request(app)
    .get("/api/transactions?month=invalid");

  assert.equal(response.status, 400);
});
