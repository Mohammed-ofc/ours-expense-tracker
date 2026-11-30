# OURS — Couple's Expense Tracker

> *"Every little expense, one shared journey."*

**OURS** is a lightweight, aesthetically designed couple's expense tracking web application crafted for **Mohammed & Dharshini**. It offers a warm, private financial sanctuary without relying on traditional databases like Supabase, Firebase, PostgreSQL, or MongoDB. All persistent state is synchronized to a dedicated **Private GitHub Gist** through a secure **Cloudflare Worker** gateway.

---

## Highlights & Features

- **Couple's Shared Sanctuary**: Built with warmth and intimacy. Displays personalized greetings, spending distributions for Mohammed, Dharshini, and Shared household expenses.
- **Warm Minimalist Aesthetic**: Warm cream palette (`#F8F7F3`), crisp white cards (`#FFFFFF`), sage green accents (`#84977B`), soft earth tones, and clean typography with Inter and Lucide icons.
- **Zero Database Overhead**: Persistent JSON data storage powered by a dedicated Private GitHub Gist API.
- **Enterprise-Grade Privacy & Security**:
  - GitHub Personal Access Tokens and passwords **never** enter browser bundles, network responses, or `VITE_` variables.
  - Server-side authentication and constant-time password verification via Cloudflare Workers.
  - Signed HMAC-SHA256 HttpOnly session cookies.
  - Login IP rate limiting to prevent brute force attacks.
- **Concurrency & Live Sync**:
  - Automatic background synchronization every 60 seconds.
  - Focus-triggered refresh when switching between devices.
  - Optimistic concurrency control detecting conflicting updates with non-destructive merge reconciliation.
- **Comprehensive Expense & Income Tracking**:
  - Full support for 16 expense categories, 6 income streams, and 6 payment methods (UPI, Cards, Cash, Bank Transfer).
  - Indian Rupee (INR) formatting (`₹1,23,456`).
- **Budgets & Analytics**:
  - Monthly household budget with 80% warning and budget overrun alerts.
  - Individual target tracking for Mohammed and Dharshini.
  - Past 7 days trend bar chart, top category utilization, and income vs. expense progress.
- **Shared Savings Goals**:
  - Goal tracking for vacations, emergency reserves, and home purchases with deposits from either partner.
- **Mobile First & PWA Ready**:
  - Elegant bottom navigation bar (`Home`, `History`, `+ Add`, `Analytics`, `Settings`).
  - Mobile Safari and Android Chrome viewport optimizations.

---

## Architecture Overview

```
┌─────────────────────────────────┐
│     Client (React + Vite)       │
│  Hosted on GitHub Pages (PWA)   │
└───────────────┬─────────────────┘
                │ Credentials: include
                │ (HttpOnly Session Cookie)
                ▼
┌─────────────────────────────────┐
│   Cloudflare Worker (Backend)   │
│ - Rate Limiting                 │
│ - Constant-time Auth            │
│ - Concurrency ETag Check        │
│ - Holds GITHUB_TOKEN & GIST_ID  │
└───────────────┬─────────────────┘
                │ Authorization: Bearer <GITHUB_TOKEN>
                ▼
┌─────────────────────────────────┐
│   Private GitHub Gist Storage   │
│     (ours-data.json store)      │
└─────────────────────────────────┘
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 18+
- npm or pnpm
- GitHub Account with a private Gist
- Cloudflare Account

### 2. Install Dependencies
```bash
# Frontend
npm install

# Cloudflare Worker
cd worker
npm install
cd ..
```

### 3. Run Locally
Start the worker dev server:
```bash
cd worker
npx wrangler dev
```

In a second terminal, start the frontend:
```bash
npm run dev
```

Visit `http://localhost:3000` in your browser.

---

## Deployment Guide

### Step 1: Deploy the Cloudflare Worker
1. Follow the instructions in [`worker/README.md`](file:///Users/mohammedsalman/Desktop/ours-expense-tracker/worker/README.md) to set up your secrets:
   - `LOGIN_USERNAME`: `Salludharsha`
   - `LOGIN_PASSWORD_HASH`: SHA-256 hex hash of your password
   - `GITHUB_TOKEN`: GitHub fine-grained token with `gists` read/write permission
   - `GIST_ID`: The ID of your private GitHub Gist
   - `SESSION_SECRET`: 32+ character random string
2. Run `npm run deploy` inside the `worker` directory.
3. Note your worker URL (e.g., `https://ours-worker.<subdomain>.workers.dev`).

### Step 2: Deploy Frontend to GitHub Pages
1. Push this repository to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of OURS"
   git remote add origin https://github.com/<your-username>/ours-expense-tracker.git
   git push -u origin main
   ```
2. Enable GitHub Pages:
   - Go to **Settings** > **Pages** in your GitHub repository.
   - Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. The included GitHub Action workflow (`.github/workflows/deploy.yml`) will automatically build and publish the site.
4. Open the deployed application, log in with `Salludharsha` and your password, and go to **Settings** to point the Cloudflare Worker URL to your worker domain.

---

## Testing

Run unit and integration tests across the project:
```bash
npm test
```
