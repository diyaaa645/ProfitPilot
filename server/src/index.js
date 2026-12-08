
import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT || 5000;

const allowed = process.env.CLIENT_ORIGIN;
app.use(cors({
  origin: allowed ? allowed.split(",").map(x => x.trim()) : true
}));
app.use(express.json({ limit: "1mb" }));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "../data");
const dataFile = path.join(dataDir, "transactions.json");

async function readTransactions() {
  try {
    const data = await fs.readFile(dataFile, "utf8");
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) throw new Error("Invalid transaction data");
    return parsed;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function saveTransactions(transactions) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(transactions, null, 2));
}

const validTypes = ["income", "expense"];

function validate(body = {}) {
  const { type, title, category, amount, date } = body;

  if (!validTypes.includes(type)) return "Type must be income or expense.";
  if (!String(title || "").trim()) return "Title is required.";
  if (!String(category || "").trim()) return "Category is required.";
  if (!Number.isFinite(Number(amount)) || Number(amount) <= 0)
    return "Amount must be greater than zero.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || ""))
    return "Date must be YYYY-MM-DD.";

  return null;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "ProfitPilot API" });
});

app.get("/api/transactions", async (req, res, next) => {
  try {
    const { month, type } = req.query;
    let rows = await readTransactions();

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      rows = rows.filter(x => x.date.startsWith(month));
    }

    if (validTypes.includes(type)) {
      rows = rows.filter(x => x.type === type);
    }

    rows.sort((a, b) =>
      b.date.localeCompare(a.date) || b.id - a.id
    );

    res.json(rows);
  } catch (error) {
    next(error);
  }
});

app.post("/api/transactions", async (req, res, next) => {
  try {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });

    const rows = await readTransactions();
    const { type, title, category, amount, date, notes = "" } = req.body;

    const transaction = {
      id: Date.now(),
      type,
      title: title.trim(),
      category: category.trim(),
      amount: Number(amount),
      date,
      notes: String(notes).slice(0, 500)
    };

    rows.push(transaction);
    await saveTransactions(rows);

    res.status(201).json(transaction);
  } catch (error) {
    next(error);
  }
});

app.put("/api/transactions/:id", async (req, res, next) => {
  try {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });

    const rows = await readTransactions();
    const id = Number(req.params.id);
    const index = rows.findIndex(x => x.id === id);

    if (index === -1)
      return res.status(404).json({ error: "Transaction not found." });

    const { type, title, category, amount, date, notes = "" } = req.body;

    rows[index] = {
      id,
      type,
      title: title.trim(),
      category: category.trim(),
      amount: Number(amount),
      date,
      notes: String(notes).slice(0, 500)
    };

    await saveTransactions(rows);
    res.json(rows[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/transactions/:id", async (req, res, next) => {
  try {
    const rows = await readTransactions();
    const id = Number(req.params.id);
    const filtered = rows.filter(x => x.id !== id);

    if (filtered.length === rows.length)
      return res.status(404).json({ error: "Transaction not found." });

    await saveTransactions(filtered);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.get("/api/summary", async (req, res, next) => {
  try {
    const month = /^\d{4}-\d{2}$/.test(req.query.month || "")
      ? req.query.month
      : new Date().toISOString().slice(0, 7);

    const rows = (await readTransactions())
      .filter(x => x.date.startsWith(month));

    const income = rows
      .filter(x => x.type === "income")
      .reduce((sum, x) => sum + x.amount, 0);

    const expenses = rows
      .filter(x => x.type === "expense")
      .reduce((sum, x) => sum + x.amount, 0);

    const categoryMap = {};
    const dailyMap = {};

    for (const row of rows) {
      if (row.type === "expense") {
        categoryMap[row.category] =
          (categoryMap[row.category] || 0) + row.amount;
      }

      const key = `${row.date}_${row.type}`;
      dailyMap[key] = (dailyMap[key] || 0) + row.amount;
    }

    const categories = Object.entries(categoryMap)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);

    const daily = Object.entries(dailyMap).map(([key, total]) => {
      const [date, type] = key.split("_");
      return { date, type, total };
    }).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      month,
      income,
      expenses,
      profit: income - expenses,
      margin: income ? ((income - expenses) / income) * 100 : 0,
      categories,
      daily
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/insights", async (req, res, next) => {
  try {
    const month = /^\d{4}-\d{2}$/.test(req.query.month || "")
      ? req.query.month
      : new Date().toISOString().slice(0, 7);

    const previous = new Date(`${month}-01T00:00:00`);
    previous.setMonth(previous.getMonth() - 1);

    const prevMonth =
      `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;

    const rows = await readTransactions();

    const current = rows.filter(x =>
      x.type === "expense" && x.date.startsWith(month)
    );

    const prior = rows.filter(x =>
      x.type === "expense" && x.date.startsWith(prevMonth)
    );

    const totals = list => {
      const map = {};
      for (const item of list) {
        map[item.category] = (map[item.category] || 0) + item.amount;
      }
      return map;
    };

    const currentMap = totals(current);
    const priorMap = totals(prior);
    const insights = [];

    for (const [category, total] of Object.entries(currentMap)) {
      const old = priorMap[category] || 0;

      if (old > 0 && total >= old * 1.25) {
        const pct = Math.round(((total - old) / old) * 100);

        insights.push({
          level: "warning",
          title: `${category} spending increased ${pct}%`,
          detail: `${category} expenses rose from ₹${old.toLocaleString("en-IN")} in ${prevMonth} to ₹${total.toLocaleString("en-IN")} in ${month}. Review this category.`
        });
      }
    }

    const income = rows
      .filter(x => x.type === "income" && x.date.startsWith(month))
      .reduce((sum, x) => sum + x.amount, 0);

    const expenses = rows
      .filter(x => x.type === "expense" && x.date.startsWith(month))
      .reduce((sum, x) => sum + x.amount, 0);

    if (income > 0 && expenses > income) {
      insights.unshift({
        level: "danger",
        title: "Expenses exceed income",
        detail: "Your recorded expenses are higher than income for this month. Review costs and cash flow."
      });
    }

    if (!insights.length) {
      insights.push({
        level: "success",
        title: "No major spending spike detected",
        detail: "Keep recording transactions. We compare expense categories with the previous month."
      });
    }

    res.json({ month, insights });
  } catch (error) {
    next(error);
  }
});

app.get("/api/export", async (_req, res, next) => {
  try {
    const rows = await readTransactions();
    rows.sort((a, b) => b.date.localeCompare(a.date));

    const esc = value =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;

    const csv = [
      "id,type,title,category,amount,date,notes",
      ...rows.map(row =>
        [row.id, row.type, row.title, row.category, row.amount, row.date, row.notes]
          .map(esc).join(",")
      )
    ].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="profitpilot-transactions.csv"'
    );

    res.send(csv);
  } catch (error) {
    next(error);
  }
});

app.use((err, req, res, next) => {
  console.error("API ERROR:", err);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
});

app.listen(port, () => {
  console.log(`ProfitPilot API running on http://localhost:${port}`);
});
