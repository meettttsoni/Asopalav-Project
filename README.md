# Asopalav — Full-Stack Ethnic Wear E-Commerce Platform

A full-stack luxury ethnic wear e-commerce platform inspired by **Asopalav**, built with **React**, **Node.js**, and **Express**. Features a 100% API-driven storefront, GST-compliant tax invoicing, live email notifications, an AI Styling Concierge chatbot, a **Role-Based Access Control (RBAC) Admin Panel**, and a **6-step Live Order Tracking Timeline**.

---

## Key Features

### Customer Storefront (`my-app/`)
- **Full-Bleed Editorial UI:** Deep Forest Green (`#07422D`), Warm Ivory (`#FAF8F2`), and Antique Gold (`#9A7643`) theme with Framer Motion animations and subtle cursor-follow zoom galleries.
- **100% API-Driven Catalog:** Hero slides, categories (`Sarees`, `Salwar Suits`, `Lehenga Choli`, `Kurtis`), products, dynamic multi-facet filters (Price, Size, Colour, Fabric, Work), wedding planner edits, FAQs, and store locations all load from the backend.
- **Interactive Wedding Planner:** `For the bride` / `For the guest` toggle across `Mehendi`, `Sangeet`, `Wedding`, and `Reception` with a persistent wedding wardrobe tray.
- **Dedicated Store Locator (`/stores`, `/stores/:id`):** Store listings and individual showroom pages across Ahmedabad, Surat, and Vadodara.
- **Cart, Wishlist, Coupons & Auth:** Persistent backend cart & wishlist, JWT auth (`bcryptjs` hashing), login-gated checkout, server-side validation, and coupon codes (e.g., `WELCOME10`).
- **GST Tax Invoicing & Notifications:** Automatic 12% GST calculation (CGST/SGST for Gujarat, IGST otherwise), printable HTML bill with Asopalav logo, live Gmail SMTP invoice emails (`nodemailer`), and WhatsApp share summary.
- **Live Order Tracking Timeline (`/my-orders`):** Animated 6-step tracker (`Placed → Confirmed → Tailoring & QC → Shipped → Out for Delivery → Delivered`), courier/tracking details, expandable status history log, auto-sync, and filter chips.
- **AI Styling Concierge (`POST /api/chat`):** Smart catalog search, coupon helper, and order lookup with optional live Google Gemini integration.

### Admin Studio & RBAC (`server/` + `/admin`)
- **Strict RBAC Middleware:** `requireAuth` (`401`) + `requireAdmin` (`403`) protect every `/api/admin/*` route. Public signup always hardcodes `role: 'user'`.
- **Dashboard & Pipeline Analytics:** Total revenue, delivered revenue, active/delivered/cancelled counts, fulfillment pipeline breakdown, catalog & lead counts.
- **Order Fulfillment Console:** One-click status progression (`Mark Confirmed →`, `Mark Tailoring & QC →`, `Mark Shipped →`, `Mark Out for Delivery →`, `Mark Delivered`), optional notes & tracking numbers, and automatic customer status update emails.
- **Product CRUD:** Add, edit, and delete garments directly from the UI (synced live to the storefront).
- **Inquiries & Leads:** View contact form submissions, video call bookings, and newsletter subscribers.

---

## Architecture

```mermaid
flowchart LR
    U[Browser / React SPA] -->|REST API + JWT| API[Express API :5001]
    API --> AUTH[JWT + RBAC Middleware]
    AUTH --> CTRL[Controllers]
    CTRL --> DATA[(JSON Store / Catalog)]
    CTRL --> MAIL[Nodemailer SMTP]
    CTRL --> AI[AI Concierge / Gemini]
```

## Folder Structure

```text
Asopalav/
├── my-app/                       # React Frontend (CRA)
│   └── src/
│       ├── components/
│       │   ├── common/           # ChatWidget, InteractiveZoomImage, MotionPrimitives
│       │   ├── home/             # HeroCarousel, CategorySlider, WeddingPlanner
│       │   ├── layout/           # Navbar, Footer
│       │   └── product/          # ProductCard
│       ├── context/              # Auth, Cart, Wishlist, QuickView providers
│       ├── pages/                # Home, CategoryPage, ProductDetail, Checkout,
│       │                         # ThankYou, MyOrders, StoresPage, AdminDashboard, etc.
│       ├── services/api.js       # API client with in-flight GET deduplication
│       ├── styles/               # atelier.css, pages.css, asopalav-in.css, admin.css
│       └── utils/                # catalog.js, orderStatus.js
├── server/                       # Node.js + Express Backend
│   ├── server.js                 # Entry point (:5001)
│   ├── .env.example              # Environment template
│   └── src/
│       ├── config/env.js         # Env config loader
│       ├── middleware/           # authMiddleware (requireAuth, requireAdmin), errorMiddleware
│       ├── controllers/          # auth, product, config, cart, wishlist, order, admin, inquiry, chat
│       ├── routes/               # Express route modules
│       ├── scripts/seedAdmin.js  # Idempotent admin seeder
│       ├── utils/                # jsonStore, catalog, pricing, invoice, notifications
│       └── data/                 # Catalog JSON (runtime user data is gitignored)
├── .gitignore
└── README.md
```

---

## Key API Endpoints

| Group | Method & Path | Auth | Purpose |
| --- | --- | --- | --- |
| Auth | `POST /api/auth/register` | Public | Register customer (`role: 'user'`) |
| Auth | `POST /api/auth/login` | Public | Login & issue JWT |
| Auth | `GET /api/auth/me` | JWT | Current user profile |
| Catalog | `GET /api/site-config`, `/api/categories`, `/api/filters` | Public | Storefront config & facets |
| Catalog | `GET /api/products`, `/api/products/featured`, `/api/products/:id` | Public | Search, filter, sort, PDP |
| Stores | `GET /api/stores`, `/api/stores/:id` | Public | Store locator |
| Bag & Wishlist | `/api/cart/*`, `/api/wishlist/*` | Optional/JWT | Persistent bag & wishlist |
| Orders | `POST /api/orders`, `PATCH /api/orders/:orderNumber/cancel` | JWT | Place order / cancel (early stages) |
| Orders | `GET /api/orders`, `/api/orders/:orderNumber/invoice?format=html` | Optional/JWT | Order history & GST bill |
| Admin | `GET /api/admin/stats` | Admin | KPIs & pipeline summary |
| Admin | `GET /api/admin/orders`, `PATCH /api/admin/orders/:orderNumber/status` | Admin | Manage all orders & email updates |
| Admin | `GET/POST/PATCH/DELETE /api/admin/products` | Admin | Product catalog CRUD |
| Admin | `GET /api/admin/inquiries` | Admin | Contacts, video calls, newsletter |
| AI Chat | `POST /api/chat` | Public | AI Styling Concierge |

---

## Local Setup

### 1. Start the Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env      # Fill JWT_SECRET & optional SMTP / GEMINI_API_KEY
npm run seed:admin        # Creates default admin account
npm run dev               # Runs on http://localhost:5001/api
```

### 2. Start the Frontend (`my-app/`)
```bash
cd my-app
npm install
npm start                 # Runs on http://localhost:3000
```

### Demo Admin Account
After running `npm run seed:admin` (customize via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`):
- **Email:** `admin@asopalav.com`
- **Password:** `Admin@2026`

> Change default credentials and set a strong `JWT_SECRET` before deploying to production.
