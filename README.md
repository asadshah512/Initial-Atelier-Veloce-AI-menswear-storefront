# Atelier Veloce — AI-Powered Men's Apparel Storefront & Dynamic Pricing Engine

A full-stack, production-ready AI e-commerce web application for a modern luxury menswear house, architected for zero-config serverless deployment on **Vercel** using **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM (PostgreSQL)**, and the **Google Gemini API (`@google/genai`)**.

---

## Key Features

### 1. Editorial Menswear Storefront & Product Detail Experience
- **Catalog Filtering & Live Search:** Filter by `All`, `Jackets`, `Shirts`, `Trousers`, and `Accessories`, toggle active `Price Drops`, and sort by price.
- **Live Market Badges:** Automatically displays `Price Dropped` (when dynamic pricing lowers an item below `basePrice`), `Best Market Price` (when beating tracked competitors), and `Only X Left` scarcity indicators.
- **Product Detail Page (`/products/[slug]`):** Size selector (`S`, `M`, `L`, `XL`), live stock count, persistent Wardrobe Bag (`CartContext` + `localStorage`), and live competitor price transparency.
- **"Complete the Look" AI Recommendations (`/api/recommendations`):** Combines deterministic tailoring rules (`Shirts` → `Ties`, `Belts`, `Trousers`; `Jackets` → `Shirts`, `Trousers`, `Belts`) and color/formality harmony with a Gemini-powered **Head Stylist Note** explaining why the selected pieces pair together. Out-of-stock items are never recommended.

### 2. Floating AI Store Concierge (`/api/chat`)
- Context-aware floating chat widget available across every page (automatically detects the currently viewed product slug).
- Powered by **`gemini-2.5-flash`** with NDJSON streaming and **Gemini Function Calling** (`search_catalog`, `compare_competitor_prices`, `recommend_outfit`).
- Renders clickable product cards directly inside the chat stream and persists conversation analytics in `ChatSession` / `ChatMessage`.

### 3. Competitor-Aware Dynamic Pricing Engine & Admin Dashboard (`/admin`)
- Protected by `ADMIN_PASSCODE` (defaults to `1234` in local demo mode if unset).
- **Market Simulator & Smart Repricing (`/api/pricing/simulate`, `/api/pricing/reprice`):**
  1. **Margin Floor Guardrail:** Never prices below `costPrice * (1 + minMarginPercent / 100)`.
  2. **Competitive Undercut:** When a competitor is cheaper and safe above the margin floor, undercuts by \$1 or 2%.
  3. **Low-Stock Protection (`stock <= 3`):** Holds or steps prices upward toward `maxPriceCap` to protect scarce inventory.
  4. **Profit Capture:** Gradually raises prices (+4%) when all competitors are >5% more expensive, staying at least 3% below the lowest competitor.
- **Price History Chart & Audit Log:** Every adjustment is recorded in `PriceLog` with `oldPrice`, `newPrice`, `competitorPrice`, `triggerType`, and `reason`.
- **Vercel Cron Job (`vercel.json`):** Scheduled automated repricing at `/api/cron/reprice` secured via `Authorization: Bearer <CRON_SECRET>`.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
   - `DATABASE_URL` & `DIRECT_URL`: PostgreSQL connection strings (Neon, Supabase, Vercel Postgres, or local Postgres).
   - `GEMINI_API_KEY`: Your Google AI Studio Gemini API key.
   - `ADMIN_PASSCODE`: PIN/passcode for `/admin` (defaults to `1234` if omitted).
   - `CRON_SECRET`: Secret bearer token for `/api/cron/reprice`.

3. **Push Prisma schema & seed the 23 menswear products:**
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) for the storefront and [http://localhost:3000/admin](http://localhost:3000/admin) for the Dynamic Pricing Control Center.

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it into **Vercel**.
2. Attach a **Vercel Postgres** (or **Neon**) database in the Vercel Storage tab—this automatically populates `DATABASE_URL` and `DIRECT_URL`.
3. Add the remaining environment variables in **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY`
   - `ADMIN_PASSCODE`
   - `CRON_SECRET`
4. Deploy! The `build` script automatically runs `prisma generate && next build`, and `vercel.json` configures the automated `/api/cron/reprice` schedule (`0 */6 * * *`).
5. After first deployment, seed your production database once from your terminal using your production `DATABASE_URL`:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```
