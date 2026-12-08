# ProfitPilot – Smart Business Expense & Profit Tracker

A hackathon MVP for small businesses to record income and expenses, calculate profit and margin, review monthly performance, and spot unusual spending.

## Features
- Dashboard KPIs: revenue, expenses, net profit, profit margin
- Create, edit, and delete income/expense transactions
- Categorize transactions
- Monthly analytics and category breakdown
- Rule-based smart insights for expense spikes and negative profit
- CSV export
- SQLite persistence through an Express API

## Stack
React + Vite, Recharts, Node.js + Express, SQLite (`better-sqlite3`).

## Requirements
- Node.js 20+
- npm

## Run locally

### 1. Start backend
```bash
cd server
npm install
npm run dev
```
API runs at `http://localhost:5000`.

### 2. Start frontend (new terminal)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

The backend creates `server/data/profitpilot.db` automatically and seeds sample data on first run.

## Environment
Create `client/.env` only if your API is hosted elsewhere:
```env
VITE_API_URL=http://localhost:5000/api
```
Never commit secrets. This app does not require API keys.

## Deploy
- Deploy `server` as a Node web service on Render. Build command: `npm install`; start command: `npm start`.
- Attach a Render persistent disk mounted at `/opt/render/project/src/data` and set `DB_DIR=/opt/render/project/src/data`.
- Deploy `client` as a Vercel project. Set `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`.
- In `server` environment variables set `CLIENT_ORIGIN=https://YOUR-VERCEL-APP.vercel.app` and `PORT=5000`.
- Redeploy both after setting environment variables.

## Important assumptions
- This is an educational/demo MVP, not accounting or tax software.
- Amounts are entered in INR.
- Profit = total income - total expenses. This simple model does not calculate tax, depreciation, inventory valuation, or cash-flow timing.
- Smart insights are transparent rule-based comparisons, not AI-generated financial advice.
- Demo seed data is fictional. Replace it with your own test data for presentation.
- No authentication is included in this MVP. Do not enter confidential or real customer financial data in a public demo.

## GitHub submission checklist
- Create one public repository and keep exactly one branch (`main`).
- Commit source code only; do not commit `node_modules`, database files, build output, or `.env`.
- Keep repository below 10 MB.
