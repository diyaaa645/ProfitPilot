
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell
} from "recharts";

import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Plus,
  Download,
  Trash2,
  Edit3,
  Lightbulb,
  TrendingUp,
  Menu,
  X,
  RefreshCw
} from "lucide-react";

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const thisMonth = () => today().slice(0, 7);

const categories = {
  income: ["Sales", "Services", "Other income"],
  expense: [
    "Inventory",
    "Rent",
    "Utilities",
    "Salary",
    "Marketing",
    "Transport",
    "Supplies",
    "Other"
  ]
};

const colors = [
  "#5b8def",
  "#20b486",
  "#f5a524",
  "#a78bfa",
  "#ef6b73",
  "#46b5c8",
  "#e18c5c"
];

// --------------------------------------------------
// API helper
// --------------------------------------------------

async function api(path, options = {}) {
  const { headers, ...rest } = options;

  const response = await fetch(`${API}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  });

  if (!response.ok) {
    let result = {};

    try {
      result = await response.json();
    } catch {
      // Response did not contain JSON.
    }

    throw new Error(
      result.error || `Request failed (${response.status})`
    );
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// --------------------------------------------------
// Main application
// --------------------------------------------------

function App() {
  const [month, setMonth] = useState(thisMonth());

  const [tx, setTx] = useState([]);

  const [summary, setSummary] = useState({
    income: 0,
    expenses: 0,
    profit: 0,
    margin: 0,
    categories: [],
    daily: []
  });

  const [insights, setInsights] = useState([]);

  const [tab, setTab] = useState("Dashboard");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [mobile, setMobile] = useState(false);

  const [form, setForm] = useState({
    type: "expense",
    title: "",
    category: "Inventory",
    amount: "",
    date: today(),
    notes: ""
  });

  const requestId = useRef(0);
  const modalRef = useRef(null);
  const titleInputRef = useRef(null);
  const previousFocusRef = useRef(null);

  // ------------------------------------------------
  // Load dashboard data
  // ------------------------------------------------

  const load = useCallback(async (signal) => {
    const currentRequest = ++requestId.current;

    setBusy(true);
    setError("");

    try {
      const [transactions, summaryData, insightsData] =
        await Promise.all([
          api(`/transactions?month=${encodeURIComponent(month)}`, {
            signal
          }),
          api(`/summary?month=${encodeURIComponent(month)}`, {
            signal
          }),
          api(`/insights?month=${encodeURIComponent(month)}`, {
            signal
          })
        ]);

      // Ignore responses from outdated requests.
      if (
        signal?.aborted ||
        currentRequest !== requestId.current
      ) {
        return;
      }

      setTx(transactions);
      setSummary(summaryData);
      setInsights(insightsData.insights || []);
    } catch (err) {
      if (
        err.name !== "AbortError" &&
        currentRequest === requestId.current
      ) {
        setError(
          `${err.message} — check that the backend is running.`
        );
      }
    } finally {
      if (
        !signal?.aborted &&
        currentRequest === requestId.current
      ) {
        setBusy(false);
      }
    }
  }, [month]);

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal);

    return () => {
      controller.abort();
    };
  }, [load]);

  // ------------------------------------------------
  // Transaction modal
  // ------------------------------------------------

  const openNew = () => {
    previousFocusRef.current = document.activeElement;

    setEditing(null);

    setForm({
      type: "expense",
      title: "",
      category: "Inventory",
      amount: "",
      date: today(),
      notes: ""
    });

    setModal(true);
  };

  const openEdit = (transaction) => {
    previousFocusRef.current = document.activeElement;

    setEditing(transaction.id);

    setForm({
      type: transaction.type,
      title: transaction.title,
      category: transaction.category,
      amount: String(transaction.amount),
      date: transaction.date,
      notes: transaction.notes || ""
    });

    setModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModal(false);
  };

  // Focus management and Escape-key support.
  useEffect(() => {
    if (!modal) return;

    const focusTimer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeModal();
      }

      if (event.key === "Tab" && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'
        );

        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === last
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);

      previousFocusRef.current?.focus?.();
    };
  }, [modal, saving]);

  const changeType = (type) => {
    setForm((previous) => ({
      ...previous,
      type,
      category: categories[type][0]
    }));
  };

  // ------------------------------------------------
  // Save transaction
  // ------------------------------------------------

  async function save(event) {
    event.preventDefault();

    if (saving) return;

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    const payload = {
      ...form,
      amount
    };

    setSaving(true);
    setError("");

    try {
      if (editing !== null) {
        await api(`/transactions/${editing}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await api("/transactions", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      setModal(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ------------------------------------------------
  // Delete transaction
  // ------------------------------------------------

  async function remove(id) {
    if (!window.confirm("Delete this transaction?")) {
      return;
    }

    setError("");

    try {
      await api(`/transactions/${id}`, {
        method: "DELETE"
      });

      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  // ------------------------------------------------
  // Chart data
  // ------------------------------------------------

  const chartData = useMemo(() => {
    const days = {};

    for (const item of summary.daily || []) {
      const date = item.date.slice(8);

      days[item.date] ??= {
        date,
        income: 0,
        expenses: 0
      };

      days[item.date][
        item.type === "income" ? "income" : "expenses"
      ] = item.total;
    }

    return Object.values(days);
  }, [summary]);

  const nav = ["Dashboard", "Transactions", "Insights"];

  const selectedMonth = new Date(
    `${month}-02T00:00:00`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="app">

      {/* Sidebar */}

      <aside
        className={`sidebar ${mobile ? "show" : ""}`}
        aria-label="Application sidebar"
      >
        <div className="brand">
          <div className="brandIcon" aria-hidden="true">
            P
          </div>

          <span>
            Profit<span className="green">Pilot</span>
          </span>

          <button
            type="button"
            className="closeNav"
            onClick={() => setMobile(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="workspace">
          <span className="avatar" aria-hidden="true">
            SB
          </span>

          <div>
            <b>Sample Business</b>
            <small>Business workspace</small>
          </div>
        </div>

        <small className="navLabel">WORKSPACE</small>

        <nav aria-label="Main navigation">
          {nav.map((name, index) => (
            <button
              type="button"
              key={name}
              className={`navItem ${
                tab === name ? "active" : ""
              }`}
              onClick={() => {
                setTab(name);
                setMobile(false);
              }}
              aria-current={tab === name ? "page" : undefined}
            >
              {index === 0 ? (
                <LayoutDashboard size={18} aria-hidden="true" />
              ) : index === 1 ? (
                <Wallet size={18} aria-hidden="true" />
              ) : (
                <Lightbulb size={18} aria-hidden="true" />
              )}

              {name}
            </button>
          ))}
        </nav>

        <div className="sidebarBottom">
          <div className="tip">
            <Lightbulb size={18} aria-hidden="true" />

            <b>Smart tip</b>

            <p>
              Record every transaction to get more accurate
              business insights.
            </p>
          </div>

          <small>PROFITPILOT · HACKATHON MVP</small>
        </div>
      </aside>

      {/* Main content */}

      <main className="main">

        {/* Header */}

        <header className="topbar">

          <button
            type="button"
            className="menuBtn"
            onClick={() => setMobile(true)}
            aria-label="Open navigation"
            aria-expanded={mobile}
          >
            <Menu />
          </button>

          <div>
            <div className="eyebrow">BUSINESS OVERVIEW</div>
            <h1>{tab}</h1>
          </div>

          <div className="topActions">

            <input
              aria-label="Select month"
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            />

            <button
              type="button"
              className="iconBtn"
              title="Refresh dashboard"
              aria-label="Refresh dashboard"
              onClick={() => load()}
              disabled={busy}
            >
              <RefreshCw
                size={17}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              className="primary"
              onClick={openNew}
            >
              <Plus size={17} aria-hidden="true" />
              Add transaction
            </button>

          </div>
        </header>

        {/* Error message */}

        {error && (
          <div className="error" role="alert">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error message"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Dashboard */}

        {tab === "Dashboard" && (
          <>
            <div className="welcome">
              <div>
                <h2>Good business starts with clarity.</h2>

                <p>
                  Here's how your business is performing in{" "}
                  {selectedMonth}.
                </p>
              </div>

              <span className="live">
                <i aria-hidden="true" />
                LIVE OVERVIEW
              </span>
            </div>

            {/* KPI cards */}

            <section
              className="kpis"
              aria-label="Business financial summary"
            >
              <Kpi
                title="Total revenue"
                value={money(summary.income)}
                change="Income recorded"
                icon={<ArrowDownLeft />}
                tone="green"
              />

              <Kpi
                title="Total expenses"
                value={money(summary.expenses)}
                change="Business spending"
                icon={<ArrowUpRight />}
                tone="orange"
              />

              <Kpi
                title="Net profit"
                value={money(summary.profit)}
                change="Revenue minus expenses"
                icon={<Wallet />}
                tone={summary.profit >= 0 ? "blue" : "red"}
              />

              <Kpi
                title="Profit margin"
                value={`${Number(summary.margin || 0).toFixed(1)}%`}
                change="Profit as % of revenue"
                icon={<TrendingUp />}
                tone="purple"
              />
            </section>

            {/* Charts */}

            <section
              className="charts"
              aria-label="Business analytics"
            >

              {/* Income vs expenses */}

              <div className="panel">
                <div className="panelHead">
                  <div>
                    <h3>Income vs expenses</h3>
                    <p>Daily transaction totals</p>
                  </div>

                  <span className="tag">THIS MONTH</span>
                </div>

                <div
                  className="chart"
                  role="img"
                  aria-label="Area chart comparing daily income and expenses for the selected month. Income is shown in green and expenses in orange."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient
                          id="inc"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#20b486"
                            stopOpacity={0.25}
                          />

                          <stop
                            offset="100%"
                            stopColor="#20b486"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#edf0f4"
                      />

                      <XAxis
                        dataKey="date"
                        tickLine={false}
                        axisLine={false}
                      />

                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) =>
                          `₹${value / 1000}k`
                        }
                      />

                      <Tooltip
                        formatter={(value) => money(value)}
                      />

                      <Legend />

                      <Area
                        type="monotone"
                        dataKey="income"
                        name="Income"
                        stroke="#20b486"
                        fill="url(#inc)"
                        strokeWidth={2}
                      />

                      <Area
                        type="monotone"
                        dataKey="expenses"
                        name="Expenses"
                        stroke="#f5a524"
                        fill="#f5a524"
                        fillOpacity={0.08}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <p className="srOnly">
                  The chart compares daily recorded income and
                  expenses. Refer to the transaction list for
                  individual transaction details.
                </p>
              </div>

              {/* Expense breakdown */}

              <div className="panel">
                <div className="panelHead">
                  <div>
                    <h3>Expense breakdown</h3>
                    <p>By category</p>
                  </div>
                </div>

                {summary.categories?.length ? (
                  <div className="donutWrap">

                    <div
                      role="img"
                      aria-label="Donut chart showing expenses grouped by category."
                    >
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >
                        <PieChart>
                          <Pie
                            data={summary.categories}
                            dataKey="total"
                            nameKey="category"
                            innerRadius={58}
                            outerRadius={88}
                            paddingAngle={3}
                          >
                            {summary.categories.map((item, index) => (
                              <Cell
                                key={item.category}
                                fill={
                                  colors[index % colors.length]
                                }
                              />
                            ))}
                          </Pie>

                          <Tooltip
                            formatter={(value) => money(value)}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="legendList">
                      {summary.categories
                        .slice(0, 5)
                        .map((category, index) => (
                          <div key={category.category}>
                            <i
                              style={{
                                background:
                                  colors[index % colors.length]
                              }}
                              aria-hidden="true"
                            />

                            <span>{category.category}</span>

                            <b>{money(category.total)}</b>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <Empty text="No expenses recorded for this month yet." />
                )}
              </div>
            </section>

            {/* Recent transactions */}

            <section className="panel recent">
              <div className="panelHead">
                <div>
                  <h3>Recent transactions</h3>
                  <p>Your latest recorded business activity</p>
                </div>

                <button
                  type="button"
                  className="textBtn"
                  onClick={() => setTab("Transactions")}
                >
                  View all →
                </button>
              </div>

              <TransactionTable
                rows={tx.slice(0, 5)}
                onEdit={openEdit}
                onDelete={remove}
              />
            </section>

            <Insights insights={insights.slice(0, 2)} />
          </>
        )}

        {/* Transactions page */}

        {tab === "Transactions" && (
          <section className="panel fullPanel">
            <div className="panelHead">
              <div>
                <h3>All transactions</h3>
                <p>
                  Income and expenses for the selected month
                </p>
              </div>

              <a
                className="outline"
                href={`${API}/export`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download size={16} aria-hidden="true" />
                Export CSV
              </a>
            </div>

            <TransactionTable
              rows={tx}
              onEdit={openEdit}
              onDelete={remove}
            />
          </section>
        )}

        {/* Insights page */}

        {tab === "Insights" && (
          <>
            <div className="welcome">
              <div>
                <h2>Make smarter spending decisions.</h2>

                <p>
                  Rule-based observations from your recorded
                  business transactions.
                </p>
              </div>
            </div>

            <Insights insights={insights} />

            <div className="panel">
              <h3>How insights work</h3>

              <p className="muted">
                ProfitPilot compares each expense category with
                the previous month. It flags categories that
                increase by 25% or more and warns when total
                expenses exceed recorded income. These are
                simple decision-support rules, not financial
                advice.
              </p>
            </div>
          </>
        )}

        {/* Loading status */}

        {busy && (
          <div
            className="loading"
            role="status"
            aria-live="polite"
          >
            Updating your business data…
          </div>
        )}

      </main>

      {/* Transaction modal */}

      {modal && (
        <div
          className="overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <form
            ref={modalRef}
            className="modal"
            onSubmit={save}
            role="dialog"
            aria-modal="true"
            aria-labelledby="transaction-modal-title"
            aria-describedby="transaction-modal-description"
          >

            <div className="modalHead">
              <div>
                <h2 id="transaction-modal-title">
                  {editing !== null
                    ? "Edit transaction"
                    : "Add transaction"}
                </h2>

                <p id="transaction-modal-description">
                  Enter your business financial activity.
                </p>
              </div>

              <button
                type="button"
                className="iconBtn"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close transaction form"
              >
                <X aria-hidden="true" />
              </button>
            </div>

            {/* Transaction type */}

            <label>Transaction type</label>

            <div
              className="typeSwitch"
              role="group"
              aria-label="Transaction type"
            >
              <button
                type="button"
                className={
                  form.type === "income"
                    ? "chosen income"
                    : ""
                }
                aria-pressed={form.type === "income"}
                onClick={() => changeType("income")}
              >
                Income
              </button>

              <button
                type="button"
                className={
                  form.type === "expense"
                    ? "chosen expense"
                    : ""
                }
                aria-pressed={form.type === "expense"}
                onClick={() => changeType("expense")}
              >
                Expense
              </button>
            </div>

            {/* Title */}

            <label htmlFor="transaction-title">
              Title
            </label>

            <input
              ref={titleInputRef}
              id="transaction-title"
              required
              maxLength={80}
              placeholder="e.g. Store sales"
              value={form.title}
              onChange={(event) =>
                setForm({
                  ...form,
                  title: event.target.value
                })
              }
            />

            {/* Category and amount */}

            <div className="formGrid">
              <div>
                <label htmlFor="transaction-category">
                  Category
                </label>

                <select
                  id="transaction-category"
                  value={form.category}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value
                    })
                  }
                >
                  {categories[form.type].map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="transaction-amount">
                  Amount (₹)
                </label>

                <input
                  id="transaction-amount"
                  required
                  min="0.01"
                  step="0.01"
                  type="number"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      amount: event.target.value
                    })
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Date */}

            <label htmlFor="transaction-date">
              Date
            </label>

            <input
              id="transaction-date"
              required
              type="date"
              value={form.date}
              onChange={(event) =>
                setForm({
                  ...form,
                  date: event.target.value
                })
              }
            />

            {/* Notes */}

            <label htmlFor="transaction-notes">
              Notes (optional)
            </label>

            <textarea
              id="transaction-notes"
              rows="3"
              maxLength={500}
              value={form.notes}
              onChange={(event) =>
                setForm({
                  ...form,
                  notes: event.target.value
                })
              }
              placeholder="Add a short note…"
            />

            {/* Actions */}

            <div className="modalActions">
              <button
                type="button"
                className="outline"
                onClick={closeModal}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="primary"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editing !== null
                    ? "Save changes"
                    : "Save transaction"}
              </button>
            </div>

          </form>
        </div>
      )}

    </div>
  );
}

// --------------------------------------------------
// KPI component
// --------------------------------------------------

function Kpi({
  title,
  value,
  change,
  icon,
  tone
}) {
  return (
    <div className="kpi">
      <div className="kpiTop">
        <span>{title}</span>

        <span className={`kpiIcon ${tone}`} aria-hidden="true">
          {icon}
        </span>
      </div>

      <strong>{value}</strong>

      <small>{change}</small>
    </div>
  );
}

// --------------------------------------------------
// Empty state
// --------------------------------------------------

function Empty({ text }) {
  return (
    <div className="empty" role="status">
      {text}
    </div>
  );
}

// --------------------------------------------------
// Transactions table
// --------------------------------------------------

function TransactionTable({
  rows,
  onEdit,
  onDelete
}) {
  if (!rows.length) {
    return (
      <Empty text="No transactions found for this month. Add your first transaction to get started." />
    );
  }

  return (
    <div className="tableScroll">
      <table>
        <caption className="srOnly">
          Business transactions with category, date, type,
          amount, and available actions.
        </caption>

        <thead>
          <tr>
            <th scope="col">TRANSACTION</th>
            <th scope="col">CATEGORY</th>
            <th scope="col">DATE</th>
            <th scope="col">TYPE</th>
            <th scope="col" className="right">
              AMOUNT
            </th>
            <th scope="col">
              <span className="srOnly">ACTIONS</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((transaction) => (
            <tr key={transaction.id}>
              <td>
                <b>{transaction.title}</b>

                {transaction.notes && (
                  <small>{transaction.notes}</small>
                )}
              </td>

              <td>{transaction.category}</td>

              <td>
                {new Date(
                  `${transaction.date}T00:00:00`
                ).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric"
                })}
              </td>

              <td>
                <span className={`pill ${transaction.type}`}>
                  {transaction.type}
                </span>
              </td>

              <td
                className={`right amount ${transaction.type}`}
              >
                {transaction.type === "income" ? "+" : "−"}
                {money(transaction.amount)}
              </td>

              <td>
                <div className="rowActions">
                  <button
                    type="button"
                    title="Edit transaction"
                    aria-label={`Edit ${transaction.title}`}
                    onClick={() => onEdit(transaction)}
                  >
                    <Edit3 size={15} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    title="Delete transaction"
                    aria-label={`Delete ${transaction.title}`}
                    onClick={() => onDelete(transaction.id)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --------------------------------------------------
// Insights component
// --------------------------------------------------

function Insights({ insights }) {
  if (!insights.length) {
    return (
      <section
        className="insightGrid"
        aria-label="Business insights"
      >
        <Empty text="No insights available yet. Record more transactions to generate business observations." />
      </section>
    );
  }

  return (
    <section
      className="insightGrid"
      aria-label="Business insights"
    >
      {insights.map((insight, index) => (
        <div
          className={`insight ${insight.level}`}
          key={`${insight.title}-${index}`}
        >
          <span className="insightIcon" aria-hidden="true">
            <Lightbulb size={19} />
          </span>

          <div>
            <b>{insight.title}</b>
            <p>{insight.detail}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export default App;
