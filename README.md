
# ProfitPilot – Smart Business Expense & Profit Tracker

ProfitPilot is a web-based financial tracking application developed as a hackathon MVP. It helps small businesses monitor income, manage expenses, calculate profitability, and understand their monthly financial performance through a simple dashboard.

The goal is to make basic financial tracking easier and help users identify unusual spending patterns through transparent, rule-based insights.

## 1. Problem Statement

Small businesses often need a simple way to track their daily income and expenses and understand whether their business is profitable.

Managing transactions manually can make it difficult to identify spending trends, compare monthly performance, and recognize situations where expenses are increasing.

ProfitPilot addresses this problem by providing a centralized dashboard for financial tracking and basic decision support.

## 2. Proposed Solution

ProfitPilot provides an easy-to-use application where users can record financial transactions, monitor business performance, and review spending patterns.

It calculates important financial metrics and generates rule-based insights to highlight expense increases and negative profitability.

## 3. Key Features

### Financial Dashboard
- Total revenue
- Total expenses
- Net profit
- Profit margin

### Transaction Management
- Add income and expense transactions
- Edit existing transactions
- Delete transactions
- Categorize financial records

### Monthly Analytics
- Review monthly financial performance
- Analyze category-wise expenses
- Compare financial trends

### Smart Insights
- Detect unusual expense increases
- Highlight negative profit
- Identify important spending patterns
- Generate transparent, rule-based observations

### Data Export
- Export transaction records in CSV format

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Charts | Recharts |
| Backend | Node.js |
| API Framework | Express.js |
| Database | SQLite (verify against implementation) |
| Database Driver | better-sqlite3 (verify against implementation) |
| Version Control | Git and GitHub |

## 5. Application Architecture

The application follows a frontend-backend architecture.

1. The React frontend provides the dashboard and transaction management interface.
2. The frontend communicates with the backend through REST APIs.
3. The Express backend processes requests and performs financial calculations.
4. The database stores transaction records.
5. The backend provides summaries and rule-based insights to the frontend.

```text
              User
                |
                v
        React + Vite Frontend
                |
                | REST API
                v
         Node.js + Express
                |
                v
          SQLite Database
                |
                v
       Financial Calculations
                |
                v
        Dashboard & Insights
```

## 6. Project Structure

```text
ProfitPilot/
│
├── client/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .env.example
│
├── server/
│   ├── src/
│   ├── data/
│   └── package.json
│
├── vercel.json
└── README.md
```

Note: The actual folders and files may vary slightly depending on the current implementation. Do not commit database files, node_modules, or environment secrets.

## 7. Requirements

- Node.js 20 or later
- npm
- Git
- GitHub account

## 8. Run the Project Locally

### Step 1: Clone the repository

```bash
git clone https://github.com/diyaaa645/ProfitPilot.git
cd ProfitPilot
```

### Step 2: Start the backend

Open a terminal:

```bash
cd server
npm install
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### Step 3: Start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the application:

```text
http://localhost:5173
```

### Step 4: Configure the API URL

Create a `.env` file inside the client directory if the backend is hosted at a different address.

```env
VITE_API_URL=http://localhost:5000/api
```

Never commit actual secrets or private credentials.

## 9. Smart Insights – Decision Logic

ProfitPilot currently uses rule-based logic rather than an external AI model.

Examples:

- Expense Spike Detection: Compares current spending with the previous month and highlights significant increases.
- Negative Profit Detection: Identifies situations where total expenses exceed total income.
- Profitability Analysis: Calculates net profit and profit margin to help users understand financial performance.

These rules make the application's decisions transparent and understandable.

## 10. Assumptions and Limitations

- This is an educational and hackathon MVP, not professional accounting or tax software.
- All transaction amounts are entered in Indian Rupees (INR).
- Net Profit = Total Income - Total Expenses.
- Profit Margin = (Net Profit / Total Income) × 100, when total income is greater than zero.
- The application does not calculate taxes, depreciation, inventory valuation, or cash-flow timing.
- Smart insights are based on predefined rules, not AI-generated financial advice.
- Sample transaction data is fictional.
- Authentication and multi-user access are not included in this MVP.
- Do not enter confidential business or customer financial information into a public demo.

## 11. Deployment

### Frontend – Vercel

- Import the GitHub repository into Vercel.
- Configure the frontend service using the `client` directory.
- Set the environment variable:

```env
VITE_API_URL=https://YOUR-BACKEND-URL/api
```

### Backend – Render

- Create a Node.js web service using the `server` directory.
- Build command:

```bash
npm install
```

- Start command:

```bash
npm start
```

Configure the backend's environment variables according to the actual server implementation.

If using SQLite, configure persistent disk storage and ensure the database directory is writable and persists across deployments.

Do not assume the deployment configuration is complete until the backend and frontend have been tested together.

## 12. Future Improvements

- Context-aware financial assistant
- Personalized expense reduction recommendations
- Advanced financial analytics
- User authentication and secure access
- Automated testing and validation
- Improved accessibility and mobile experience

## 13. Hackathon Submission

**Project Name:** ProfitPilot – Smart Business Expense & Profit Tracker

**GitHub Repository:**  
https://github.com/diyaaa645/ProfitPilot

**Project Type:** Full-Stack Web Application

**Purpose:** Simplify financial tracking and provide useful spending and profitability insights for small businesses.

## 14. Acknowledgement

Built as part of a hackathon to explore practical problem-solving through web development, financial analytics, and rule-based decision-making.

---
**ProfitPilot – Track Smarter. Understand Better. Grow Confidently.**
