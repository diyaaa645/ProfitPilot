
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT || 5000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dataDir = path.join(__dirname, "../data");
const dataFile =
  process.env.DATA_FILE || path.join(dataDir, "transactions.json");

const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    // Permit requests without an Origin header (for example, health checks).
    if (!origin) return callback(null, true);

    // In local development, allow all origins if none are configured.
    if (
      process.env.NODE_ENV !== "production" &&
      allowedOrigins.length === 0
    ) {
      return callback(null, true);
    }

    return callback(null, allowedOrigins.includes(origin));
  }
}));

app.use(express.json({ limit: "100kb" }));

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Too many requests. Please try again later."
  }
}));

const transactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  title: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(60),
  amount: z.coerce.number().finite().positive().max(1_000_000_000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value;
  }, "Date must be a valid calendar date."),
  notes: z.string().max(500).optional().default("")
}).strict();

const monthSchema = z.string().regex(/^\d{4}-\d{2}$/).refine(value => {
  const [year, month] = value.split("-").map(Number);
  return year >= 1900 && year <= 9999 && month >= 1 && month <= 12;
});

function getMonth(value) {
  if (typeof value === "string" && monthSchema.safeParse(value).success) {
    return value;
  }

  return new Date().toISOString().slice(0, 7);
}

function validateTransaction(body) {
  return transactionSchema.safeParse(body);
}

async function readTransactions() {
  try {
    const data = await fs.readFile(dataFile, "utf8");
    const parsed = JSON.parse(data);

    if (!Array.isArray(parsed)) {
      throw new Error("Transaction storage must contain an array.");
    }

    return parsed;
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

// Serialize writes so simultaneous requests cannot overwrite one another.
let writeQueue = Promise.resolve();

function saveTransactions(transactions) {
  const operation = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(dataFile), { recursive: true });

    const temporaryFile = `${dataFile}.tmp`;

    await fs.writeFile(
      temporaryFile,
      JSON.stringify(transactions, null, 2),
      "utf8"
    );

    await fs.rename(temporaryFile, dataFile);
  });

  // Keep the queue usable even if one write fails.
  writeQueue = operation.catch(() => {});
  return operation;
}

function validateRequest(req, res, next) {
  const result = validateTransaction(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: "Invalid transaction data.",
      details: result.error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });
  }

  req.validatedTransaction = result.data;
  next();
}

function calculateTotals(rows) {
  const income = rows
    .filter(row => row.type === "income")
    .reduce((sum, row) => sum + row.amount, 0);

  const expenses = rows
    .filter(row => row.type === "expense")
    .reduce((sum, row) => sum + row.amount, 0);

  return {
    income,
    expenses,
    profit: income - expenses,
    margin: income > 0 ? ((income - expenses) / income) * 100 : 0
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    app: "ProfitPilot API"
  });
});

app.get("/api/transactions", async (req, res, next) => {
  try {
    const { month, type } = req.query;
    let rows = await readTransactions();

    if (month !== undefined) {
      if (typeof month !== "string" || !monthSchema.safeParse(month).success) {
        return res.status(400).json({ error: "Invalid month. Use YYYY-MM." });
      }

      rows = rows.filter(row => row.date.startsWith(month));
    }

    if (type !== undefined) {
      if (!["income", "expense"].includes(type)) {
        return res.status(400).json({
          error: "Type must be income or expense."
        });
      }

      rows = rows.filter(row => row.type === type);
    }

    rows.sort((a, b) =>
      b.date.localeCompare(a.date) || b.id - a.id
    );

    res.json(rows);
  } catch (error) {
    next(error);
  }
});

app.post(
  "/api/transactions",
  validateRequest,
  async (req, res, next) => {
    try {
      const rows = await readTransactions();
      const data = req.validatedTransaction;

      const nextId = rows.reduce(
        (max, row) => Math.max(max, Number(row.id) || 0),
        0
      ) + 1;

      const transaction = {
        id: nextId,
        ...data
      };

      rows.push(transaction);
      await saveTransactions(rows);

      res.status(201).json(transaction);
    } catch (error) {
      next(error);
    }
  }
);

app.put(
  "/api/transactions/:id",
  validateRequest,
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({ error: "Invalid transaction ID." });
      }

      const rows = await readTransactions();
      const index = rows.findIndex(row => row.id === id);

      if (index === -1) {
        return res.status(404).json({
          error: "Transaction not found."
        });
      }

      const updated = {
        id,
        ...req.validatedTransaction
      };

      rows[index] = updated;
      await saveTransactions(rows);

      res.json(updated);
    } catch (error) {
      next(error);
    }
  }
);

app.delete("/api/transactions/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid transaction ID." });
    }

    const rows = await readTransactions();
    const filtered = rows.filter(row => row.id !== id);

    if (filtered.length === rows.length) {
      return res.status(404).json({
        error: "Transaction not found."
      });
    }

    await saveTransactions(filtered);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.get("/api/summary", async (req, res, next) => {
  try {
    if (
      req.query.month !== undefined &&
      (typeof req.query.month !== "string" ||
        !monthSchema.safeParse(req.query.month).success)
    ) {
      return res.status(400).json({
        error: "Invalid month. Use YYYY-MM."
      });
    }

    const month = getMonth(req.query.month);

    const rows = (await readTransactions())
      .filter(row => row.date.startsWith(month));

    const totals = calculateTotals(rows);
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

    const daily = Object.entries(dailyMap)
      .map(([key, total]) => {
        const [date, type] = key.split("_");
        return { date, type, total };
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      month,
      ...totals,
      categories,
      daily
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/insights", async (req, res, next) => {
  try {
    if (
      req.query.month !== undefined &&
      (typeof req.query.month !== "string" ||
        !monthSchema.safeParse(req.query.month).success)
    ) {
      return res.status(400).json({
        error: "Invalid month. Use YYYY-MM."
      });
    }

    const month = getMonth(req.query.month);
    const [year, monthNumber] = month.split("-").map(Number);

    const previousDate = new Date(Date.UTC(year, monthNumber - 2, 1));
    const prevMonth =
      `${previousDate.getUTCFullYear()}-${String(
        previousDate.getUTCMonth() + 1
      ).padStart(2, "0")}`;

    const rows = await readTransactions();

    const current = rows.filter(row =>
      row.type === "expense" && row.date.startsWith(month)
    );

    const prior = rows.filter(row =>
      row.type === "expense" && row.date.startsWith(prevMonth)
    );

    const totalsByCategory = list => {
      const map = {};

      for (const item of list) {
        map[item.category] = (map[item.category] || 0) + item.amount;
      }

      return map;
    };

    const currentMap = totalsByCategory(current);
    const priorMap = totalsByCategory(prior);
    const insights = [];

    for (const [category, total] of Object.entries(currentMap)) {
      const old = priorMap[category] || 0;

      if (old > 0 && total >= old * 1.25) {
        const percentage = Math.round(((total - old) / old) * 100);

        insights.push({
          level: "warning",
          title: `${category} spending increased ${percentage}%`,
          detail: `${category} expenses rose from ₹${old.toLocaleString("en-IN")} in ${prevMonth} to ₹${total.toLocaleString("en-IN")} in ${month}. Review this category.`
        });
      }
    }

    const totals = calculateTotals(
      rows.filter(row => row.date.startsWith(month))
    );

    if (totals.income > 0 && totals.expenses > totals.income) {
      insights.unshift({
        level: "danger",
        title: "Expenses exceed income",
        detail: "Your recorded expenses are higher than income for this month. Review costs and cash flow."
      });
    }

    if (insights.length === 0) {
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

// Protect CSV exports from spreadsheet formula injection.
function safeCsvValue(value) {
  let text = String(value ?? "");

  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replaceAll('"', '""')}"`;
}

app.get("/api/export", async (_req, res, next) => {
  try {
    const rows = await readTransactions();

    rows.sort((a, b) => b.date.localeCompare(a.date));

    const csv = [
      "id,type,title,category,amount,date,notes",
      ...rows.map(row =>
        [
          row.id,
          row.type,
          row.title,
          row.category,
          row.amount,
          row.date,
          row.notes
        ].map(safeCsvValue).join(",")
      )
    ].join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="profitpilot-transactions.csv"'
    );

    res.send(csv);
  } catch (error) {
    next(error);
  }
});

// Not found handler.
app.use((_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

// Centralized error handler.
app.use((error, _req, res, _next) => {
  console.error("ProfitPilot API error:", error);

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON request body."
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      error: "Request body is too large."
    });
  }

  res.status(500).json({
    error: "An unexpected server error occurred."
  });
});

export default app;

// Start the HTTP server only when this file is run directly.
// This allows automated tests to import the Express app.
const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  app.listen(port, () => {
    console.log(`ProfitPilot API running on port ${port}`);
  });
}
