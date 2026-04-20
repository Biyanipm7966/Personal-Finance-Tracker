# Personal Finance Tracker

A full-stack web app to track income, expenses, and budgets — with charts, JWT auth, and per-category budget progress.

![Stack](https://img.shields.io/badge/React-18-blue) ![Node](https://img.shields.io/badge/Node.js-Express-green) ![Postgres](https://img.shields.io/badge/PostgreSQL-15-blue) ![Auth](https://img.shields.io/badge/Auth-JWT-orange)

---

## Features

- **Authentication** — Register/login with JWT. New accounts get 10 default categories seeded automatically.
- **Dashboard** — Monthly income/expense stat cards, bar chart (year overview), donut chart (expenses by category), and recent transactions.
- **Transactions** — Add, filter, and delete income/expense transactions with category, description, and date.
- **Budgets** — Set monthly budgets per expense category. Live progress bars show spent vs. budgeted with over-budget warnings.

---

## Tech Stack

| Layer     | Tech                              |
|-----------|-----------------------------------|
| Frontend  | React 18, Vite, Tailwind CSS, Recharts |
| Backend   | Node.js, Express                  |
| Database  | PostgreSQL 15                     |
| Auth      | bcryptjs, JSON Web Tokens (7-day) |

---

## Project Structure

```
Personal-Finance-Tracker/
├── backend/
│   ├── src/
│   │   ├── controllers/    # authController, transactionController, budgetController, categoryController
│   │   ├── db/             # pg pool + schema.sql
│   │   ├── middleware/     # JWT auth middleware
│   │   └── routes/         # auth, transactions, budgets, categories
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, ProtectedRoute
│   │   ├── context/        # AuthContext (user, login, logout)
│   │   └── pages/          # Dashboard, Transactions, Budgets, Login, Register
│   └── package.json
└── docker-compose.yml      # PostgreSQL container
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Docker (for PostgreSQL)

### 1. Start the database

```bash
docker compose up -d postgres
```

This starts PostgreSQL on **port 5433** and auto-runs `schema.sql` to create all tables.

### 2. Start the backend

```bash
cd backend
cp .env.example .env   # edit if needed
npm install
npm run dev            # runs on http://localhost:3002
```

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev            # runs on http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173), register an account, and start tracking.

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env`:

```env
DATABASE_URL=postgres://financeuser:financepass@localhost:5433/financedb
JWT_SECRET=your-super-secret-jwt-key-change-in-production
PORT=3002
CLIENT_URL=http://localhost:5173
```

---

## API Endpoints

All routes except `/api/auth/register` and `/api/auth/login` require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account + seed categories |
| POST | `/api/auth/login` | Login, returns JWT |
| GET  | `/api/auth/me` | Get current user |
| GET  | `/api/transactions` | List transactions (filterable by month/year/type) |
| POST | `/api/transactions` | Create transaction |
| DELETE | `/api/transactions/:id` | Delete transaction |
| GET  | `/api/transactions/summary` | Income/expense totals + category breakdown + monthly trend |
| GET  | `/api/budgets` | List budgets with live `spent` amount |
| POST | `/api/budgets` | Create or update budget (upsert) |
| DELETE | `/api/budgets/:id` | Delete budget |
| GET  | `/api/categories` | List user's categories |
| POST | `/api/categories` | Create custom category |

---

## Database Schema

```
users         — id, name, email, password_hash
categories    — id, name, type (income/expense), color, user_id
transactions  — id, user_id, category_id, amount, type, description, date
budgets       — id, user_id, category_id, amount, month, year  [unique per user+category+month+year]
```

---

## Docker (full stack)

To run everything in containers:

```bash
docker compose up --build
```

The compose file starts PostgreSQL, the backend, and the frontend. Note: update `docker-compose.yml` with a strong `JWT_SECRET` before any non-local deployment.
