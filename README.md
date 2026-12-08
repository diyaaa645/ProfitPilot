
# ProfitPilot – Smart Business Expense & Profit Tracker

**Track Smarter. Understand Better. Grow Confidently.**

ProfitPilot is a web-based financial tracking application developed as a hackathon MVP. It helps small businesses manage income and expenses, calculate profitability, analyze monthly performance, and identify unusual spending patterns through rule-based smart insights.

The goal is to simplify financial tracking and help users make better business decisions using clear financial information.

---

## 1. Problem Statement

Small businesses often struggle to maintain accurate records of daily income and expenses. Tracking transactions manually makes it difficult to understand profitability, monitor spending patterns, and identify unexpected increases in expenses.

ProfitPilot addresses this problem by providing a centralized platform where users can record financial transactions, monitor business performance, and review financial insights through an interactive dashboard.

## 2. Proposed Solution

ProfitPilot provides a simple financial management dashboard that allows users to:

- Record and manage income and expenses.
- Monitor total revenue, expenses, and net profit.
- Analyze monthly financial performance.
- Track category-wise spending.
- Identify unusual increases in expenses.
- Export transaction records for further analysis.

The application uses transparent, rule-based logic to generate useful financial observations.

## 3. Key Features

### Financial Dashboard
- Total revenue overview.
- Total expenses overview.
- Net profit calculation.
- Profit margin calculation.
- Visual representation of financial performance.

### Transaction Management
- Add new income and expense transactions.
- Edit existing transactions.
- Delete transactions.
- Categorize financial records.
- Maintain transaction history.

### Monthly Analytics
- Review monthly financial performance.
- Analyze category-wise expenses.
- Compare spending across months.
- Visualize income and expense trends.

### Smart Insights
- Detect unusual expense increases.
- Identify negative profit situations.
- Highlight important spending patterns.
- Generate rule-based financial observations.

### Data Export
- Export transaction records in CSV format.
- Use exported data for reporting and further analysis.

---

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Charts | Recharts |
| Backend | Node.js |
| API Framework | Express.js |
| Data Storage | JSON File Persistence |
| API Communication | REST API |
| Version Control | Git & GitHub |
| Frontend Deployment | Vercel (planned/configured) |
| Backend Deployment | Render (planned/configured) |

---

## 5. Application Architecture

ProfitPilot follows a frontend-backend architecture.

1. The React frontend provides the dashboard and transaction management interface.
2. The frontend communicates with the backend using REST APIs.
3. The Express backend handles API requests and business logic.
4. Transaction records are stored in a JSON file.
5. The backend calculates financial summaries and generates rule-based insights.
6. The frontend displays the results through dashboard components and charts.

### Architecture Diagram

```text
                  User
                    |
                    v
            React + Vite Frontend
                    |
                    | REST API Requests
                    |
                    v
             Node.js + Express
                    |
                    v
              Business Logic
                    |
          +---------+---------+
          |         |         |
          v         v         v
       Income    Expenses   Insights
          |         |         |
          +---------+---------+
                    |
                    v
          JSON File Persistence
                    |
                    v
             Financial Summary
                    |
                    v
          Dashboard & Analytics
```

---

## 6. Project Structure

```text
ProfitPilot/
│
├── client/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── server/
│   ├── src/
│   │   └── index.js
│   ├── data/
│   │   └── transactions.json
│   └── package.json
│
├── vercel.json
└── README.md
```

Note: The `transactions.json` file may be created automatically by the backend when the application starts. The exact project structure may vary slightly with future updates.

---

## 7. Requirements

Before running ProfitPilot, make sure you have:

- Node.js 20 or later.
- npm.
- Git.
- A code editor such as Visual Studio Code.
- A GitHub account (optional for local execution).

---

## 8. Installation and Local Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/diyaaa645/ProfitPilot.git
```

Navigate into the project directory:

```bash
cd ProfitPilot
```

### Step 2: Start the Backend

Open a terminal and execute:

```bash
cd server
npm install
npm run dev
```

The backend will start at:

```text
http://localhost:5000
```

### Step 3: Start the Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend will start at:

```text
http://localhost:5173
```

Open the application in your browser:

```text
http://localhost:5173
```

---

## 9. Environment Configuration

The frontend uses an environment variable to configure the backend API URL.

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

For deployment, replace the local API URL with the deployed backend URL.

Example:

```env
VITE_API_URL=https://your-backend-service.onrender.com/api
```

Do not commit `.env` files or confidential credentials to GitHub.

---

## 10. Backend API Endpoints

The Express backend provides the following REST API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend health |
| GET | `/api/transactions` | Retrieve transactions |
| POST | `/api/transactions` | Create a transaction |
| PUT | `/api/transactions/:id` | Update a transaction |
| DELETE | `/api/transactions/:id` | Delete a transaction |
| GET | `/api/summary` | Retrieve financial summary |
| GET | `/api/insights` | Retrieve smart insights |
| GET | `/api/export` | Export transaction data |

---

## 11. Data Storage

ProfitPilot currently uses JSON-file-based persistence instead of a relational database.

- Transaction records are stored in `server/data/transactions.json`.
- The Express backend reads and writes transaction data.
- The JSON file is created automatically when required.
- Transaction information is maintained locally through file-based storage.

### Storage Limitation

JSON-file persistence is suitable for a lightweight educational or hackathon MVP.

However, it is not designed for concurrent multi-user production workloads. Hosting environments may also use temporary filesystems.

For reliable production deployment, persistent storage or a managed database such as PostgreSQL or Supabase is recommended.

---

## 12. Smart Insights – Decision-Making Logic

ProfitPilot uses predefined rules to analyze financial information and generate useful observations.

The current implementation includes:

### Expense Spike Detection

Compares current-month expenses with previous-month expenses and highlights significant increases.

### Negative Profit Detection

Identifies situations where total expenses exceed total income.

### Profitability Analysis

Calculates net profit and profit margin to provide an overview of business performance.

These insights are transparent and rule-based. The application does not currently use a machine learning model or an external generative AI service.

---

## 13. Financial Calculations

### Net Profit

Net Profit = Total Income - Total Expenses

### Profit Margin

Profit Margin = (Net Profit / Total Income) × 100

Profit margin is calculated only when total income is greater than zero.

All amounts are entered in Indian Rupees (INR).

---

## 14. Deployment

### Frontend – Vercel

1. Import the GitHub repository into Vercel.
2. Configure the frontend service using the `client` directory.
3. Use Vite as the application framework.
4. Configure the frontend API environment variable:

```env
VITE_API_URL=https://YOUR-BACKEND-URL/api
```

5. Build and deploy the frontend.

### Backend – Render

1. Create a Node.js web service on Render.
2. Configure the root directory as `server`.
3. Set the build command:

```bash
npm install
```

4. Set the start command:

```bash
npm start
```

5. Configure the required environment variables.

### Important Deployment Considerations

- JSON file storage on an ephemeral hosting filesystem may not persist across restarts or redeployments.
- Configure persistent storage if retaining JSON-based data.
- Alternatively, migrate to a managed database for production use.
- Configure CORS using the deployed frontend origin.
- Verify all API endpoints after deployment.

---

## 15. Assumptions and Limitations

- ProfitPilot is an educational and hackathon MVP, not professional accounting or tax software.
- All transaction amounts are entered in INR.
- Net profit is calculated as total income minus total expenses.
- The application does not calculate taxes, depreciation, inventory valuation, or cash-flow timing.
- Smart insights are based on predefined rules rather than AI-generated financial advice.
- Demo seed data is fictional.
- Authentication and multi-user access are not included in the current MVP.
- Users should not enter confidential business or customer financial information into a public demo.
- JSON-based storage is intended for demonstration and lightweight usage.

---

## 16. Future Enhancements

Potential improvements for future versions include:

- Context-aware financial assistant.
- Personalized expense reduction recommendations.
- Advanced financial analytics.
- User authentication and secure access.
- Database integration using PostgreSQL or Supabase.
- Automated backend and frontend testing.
- Improved mobile responsiveness and accessibility.

---

## 17. Hackathon Submission Details

**Project Name:** ProfitPilot – Smart Business Expense & Profit Tracker

**Project Type:** Full-Stack Web Application

**Primary Objective:** Simplify financial tracking and provide useful spending and profitability insights for small businesses.

**GitHub Repository:**

https://github.com/diyaaa645/ProfitPilot

---

## 18. Acknowledgement

ProfitPilot was developed as part of a hackathon to explore practical problem-solving through web development, financial analytics, and rule-based decision-making.

The project provided an opportunity to gain hands-on experience with frontend development, backend APIs, data persistence, and deployment workflows.

---

**ProfitPilot – Track Smarter. Understand Better. Grow Confidently.**
