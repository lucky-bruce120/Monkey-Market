# MONKEY MARKET

> **Shop Smart. Trade Global.** A full-stack, multi-vendor marketplace with customer storefronts, seller tooling and marketplace administration.

Monkey Market is a production-oriented monorepo: a React 19 + TypeScript storefront, an Express 5 + TypeScript API, PostgreSQL/Prisma persistence, Redis-ready infrastructure, real payment-provider integrations, role-based access control and an auditable admin back office.

---

## 1. What is included

### Customer experience
- Responsive orange/black/white storefront with a custom monkey mascot, light/dark mode and mobile navigation.
- Product search with debounced autocomplete, filters (category, brand, price, rating, availability, discount, country), sorting and pagination.
- Public catalogue and product pages: anyone can browse and view products and prices without an account.
- Product detail pages with galleries, variants, specifications, reviews, related products, flash-deal countdowns and stock feedback.
- Product-linked customer–seller chat: guests are prompted to sign in as a customer before messaging a seller about a product.
- Guest and authenticated carts with server-side pricing, coupons, shipping and tax; wishlist; addresses; notifications; recently viewed products.
- Multi-step checkout with address validation, delivery methods, live FX-based currency display and provider-specific payment flows.
- Three-language selector (English, Français and Ikinyarwanda) with a persisted locale and translated interface phrases.
- Order history, order details, tracking timelines, cancellation and refund requests.
- CMS-backed pages: About, Help, Contact, Returns & Refunds, Privacy, Terms.

### Seller experience
- Seller registration with store slug validation and admin approval workflow.
- Seller dashboard with revenue, orders, commission, payout balance, sales chart, top products and recent orders.
- Simple individual product entry: name, image upload, description, price and available quantity; unique SKUs are generated automatically and every product shows its own price.
- Full product CRUD, image upload, inventory updates, order fulfilment, shipment tracking, payouts, promotions, review responses, customer list, transaction ledger and store settings.
- Product-linked chat inbox for replying to customer questions about the seller’s own products.
- Store-level permissions: sellers can only modify their own products, orders and shipments.

### Admin experience
- Marketplace dashboard with revenue, order pipeline, customers, sellers, catalogue, coupons and pending approvals.
- User role/status management, seller verification and commission configuration, product moderation.
- Category, brand, coupon and promotion management; refund queue; reports by country and seller; inventory health; immutable audit log; marketplace settings.

### Platform
- JWT access tokens (15 min) + rotating, hashed refresh tokens in httpOnly cookies.
- RBAC across `CUSTOMER`, `SELLER`, `ADMIN`, `SUPER_ADMIN`.
- Zod validation on every mutating endpoint; consistent error envelopes; rate limiting; helmet; CORS allow-list; CSRF double-submit cookie for cookie-authenticated mutations.
- Stripe/PayPal/MTN MoMo/Airtel Money provider adapters with webhook signature verification. No successful payment can be forced in production.
- Live FX rates (Frankfurter) with graceful USD fallback; English, French and Kinyarwanda translation catalogs; country/currency preferences.
- Local, Cloudinary and S3 upload drivers; presigned upload signatures.
- Prisma schema with indexes, enums and relations; Swagger/OpenAPI docs; Vitest + Supertest suite; Docker Compose stack.

---

## 2. Quick start (local demo, no database required)

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env   # if you do not already have one
# set USE_MEMORY_STORE=true in .env for the local demo
npm run dev
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:4000/api>
- Swagger UI: <http://localhost:4000/api-docs>

The local demo uses an in-memory, Prisma-compatible store persisted to `backend/.data/memory-db.json`. It is **never** used in production. Demo accounts (password `Passw0rd!`):

| Role | Email |
| --- | --- |
| Super admin | `admin@monkeymarket.test` |
| Seller | `seller@monkeymarket.test` |
| Seller (second store) | `store@monkeymarket.test` |
| Customer | `customer@monkeymarket.test` |

The login page has one-click demo buttons. Emails are logged to the API console in development, and verification/reset tokens are returned in development-only response fields.

---

## 3. Repository layout

```text
monkey-market/
├── backend/
│   ├── src/
│   │   ├── app.ts                 Express app, security, Swagger, route mounting
│   │   ├── server.ts              Production-safe bootstrap and graceful shutdown
│   │   ├── config/env.ts          Typed environment configuration
│   │   ├── db/                    Prisma/memory store, relations, fixtures, seeding helpers
│   │   ├── middleware/            Auth, RBAC, Zod validation, rate limit, CSRF, errors
│   │   ├── routes/                Auth, catalog, cart, orders, seller, admin, payments, user, misc
│   │   ├── services/              Business logic (catalog, cart, orders, payments, seller, admin, …)
│   │   ├── swagger/               OpenAPI document
│   │   └── validators/            Shared Zod schemas
│   ├── test/api.test.ts           Vitest + Supertest integration suite
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/            Design system, header/footer, product cards, filters
│   │   ├── hooks/                 TanStack Query hooks, FX-aware money formatting
│   │   ├── pages/                 Storefront, checkout, auth, customer, seller, admin, CMS pages
│   │   ├── services/api.ts        Fetch client, token refresh, guest ID, error normalization
│   │   ├── store/                 Zustand auth/UI/preferences stores
│   │   └── types/                 Shared domain types
│   ├── nginx.conf
│   └── Dockerfile
├── prisma/
│   ├── schema.prisma              Full PostgreSQL data model
│   └── seed.ts                    Repeatable demo seed for PostgreSQL
├── scripts/smoke.mjs              End-to-end API smoke test against a running server
├── docker-compose.yml             Postgres + Redis + API + web
└── eslint.config.mjs              Flat ESLint configuration for both workspaces
```

---

## 4. Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run API and Vite dev server together with hot reload |
| `npm run build` | Typecheck and build backend, then frontend |
| `npm run typecheck` | TypeScript check for both workspaces |
| `npm test` | Run the Vitest integration suite (in-memory store) |
| `npm run lint` | ESLint for both workspaces |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:migrate` | Create/apply a development migration |
| `npm run db:seed` | Seed PostgreSQL with the demo catalogue |
| `node scripts/smoke.mjs` | Smoke test a running local API (32 requests) |

---

## 5. Environment configuration

Copy `.env.example` to `.env` and replace all secrets. Key variables:

| Variable | Notes |
| --- | --- |
| `NODE_ENV` | `development` locally, `production` in deployments |
| `DATABASE_URL` | Required in production. PostgreSQL connection string. |
| `USE_MEMORY_STORE` | `true` only for local demo/tests; production startup refuses it. |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Long random values; must not contain `change-me` in production. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API. |
| `STORAGE_DRIVER` | `local`, `cloudinary` or `s3`, with matching credentials. |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Stripe secret key and webhook signing secret. |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID` | PayPal credentials and webhook ID. |
| `MTN_MOMO_*`, `AIRTEL_MONEY_*` | Mobile money credentials and callback secrets. |
| `SMTP_URL`, `MAIL_FROM` | SMTP transport; without it, development emails are logged. |
| `FX_API_URL` | Live FX provider endpoint; USD fallback if unavailable. |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Enables the Stripe Elements card form when configured. |

The browser always calls the same-origin `/api` path. Vite proxies it to the API in development and nginx proxies it in the Docker image, so cookies stay first-party and no browser-facing API origin needs to be configured.

Generate secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 6. Production with Docker Compose

```bash
# 1. Configure real secrets and provider credentials in .env
# 2. Ensure USE_MEMORY_STORE=false and DATABASE_URL points at Postgres
docker compose up -d --build

# 3. Apply schema and seed demo data (only for a fresh demo environment)
docker compose exec backend npx prisma migrate deploy --schema prisma/schema.prisma
docker compose exec backend npm run db:seed
```

The stack starts PostgreSQL 16, Redis 7, the API on port `4000` and the built SPA on port `5173`. The SPA's nginx proxies `/api` and `/uploads` to the API container, so browser sessions and the `mm_csrf` cookie remain same-origin. Uploads persist in the `uploads` volume. The API container runs a health check and refuses to start with insecure JWT secrets or the memory store.

For a non-Docker deployment, build with `npm run build`, run migrations with `npx prisma migrate deploy --schema prisma/schema.prisma`, then start with `NODE_ENV=production npm run start -w backend` behind a TLS reverse proxy. Serve `frontend/dist` as a static site with SPA fallback.

---

## 7. API notes

- All endpoints are under `/api`. Public health: `GET /api/health`. Full docs: `/api-docs`, OpenAPI JSON: `/openapi.json`.
- Responses use `{ success: true, data, meta? }`; errors use `{ success: false, error: { message, code, details? } }`.
- Authenticated mutations send `Authorization: Bearer <accessToken>`. Cookie-based browser sessions additionally require the `x-csrf-token` header obtained from `GET /api/auth/csrf`; the frontend bootstraps this token in memory on startup and refreshes it on a stale-token `403`.
- Guest carts send `x-guest-id`; registration and login merge the guest cart into the user cart.
- Catalogue endpoints (`/api/catalog/products`, product detail, categories and stores) are public; chat endpoints under `/api/user/chat` require authentication and are scoped to product-linked customer/seller threads.
- `GET /api/i18n/:locale` returns the available languages and merged interface strings; the browser stores the selection in `mm_locale`.
- Payment status changes are driven by verified provider webhooks. `POST /api/payments/dev/confirm` exists solely for local sandbox testing and returns `403` in production.
- Stripe webhooks require `stripe-signature`; PayPal requires provider signature verification; MTN/Airtel require the configured shared secret. Unsigned webhooks are rejected.

---

## 8. Testing and verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run dev
node scripts/smoke.mjs
```

The automated suite covers health, catalog filtering/search/validation, auth and RBAC boundaries, cart/coupon behaviour, checkout/payment confirmation/order ownership, seller product lifecycle, admin moderation and webhook signature enforcement. The smoke script exercises the running API end-to-end and currently reports `27 requests, 0 failures`.

---

## 9. Security and production checklist

- Replace every `change-me` secret and remove development fixtures from production data.
- Set a restrictive `CORS_ORIGINS`, force HTTPS at the edge and keep cookies `secure` (automatic when `NODE_ENV=production`).
- Configure at least one real payment provider and its webhook endpoint before accepting payments.
- Use `cloudinary` or `s3` storage rather than `local` for multi-instance deployments.
- Run `prisma migrate deploy`, not `prisma db push`, in production.
- Monitor `/api/health`, audit logs (`/api/admin/logs`) and webhook delivery logs.
- Keep rate limits enabled; place the API behind a WAF/CDN for public traffic.
- Never commit `.env`. The repository includes `.env.example` only.

---

## 10. Implementation phases

1. Repository, tooling, environment and Prisma schema.
2. Backend foundation: store abstraction, middleware, validation, errors, Swagger.
3. Domain services and routes: auth, catalog, cart, orders, payments, seller, admin, user, CMS.
4. Frontend foundation: design system, API client, stores, hooks and layout.
5. Storefront: home, catalog, filters, product detail, cart, checkout.
6. Customer account: auth flows, profile, addresses, orders, tracking, wishlist, notifications, messages.
7. Seller and admin dashboards with working mutations and moderation.
8. Automated tests, linting, Docker, seeding and documentation.
9. Final verification: typecheck, lint, tests, production build and smoke test.
