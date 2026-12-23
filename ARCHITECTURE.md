# Architecture — Phase 1 Shoe E-Commerce Platform

## 1. Purpose

This document describes the application architecture, module boundaries, runtime flow, and engineering rules for Phase 1 of the shoe e-commerce platform.

It is a **single Next.js modular monolith**, not a microservices system. Keep the architecture practical, testable, secure, and suitable for incremental development.

## 2. Architecture Overview

### Stack

- Next.js App Router
- TypeScript
- Tailwind CSS + shadcn/ui
- TanStack Query for client-side server-state caching and mutations where useful
- Zustand for cart/UI state only
- React Hook Form + Zod for forms and input validation
- Supabase Auth
- Supabase PostgreSQL
- Prisma ORM
- ImageKit for product image storage, CDN, and transformations
- Razorpay for online payments
- Cash on Delivery (COD)
- Shiprocket integration where configured; manual shipment entry in Phase 1
- Vercel deployment

### High-level flow

```text
Browser
  |
  | Next.js pages / layouts / React components
  |
  +--> Server Components and server-side page data
  |
  +--> Client Components
  |      |
  |      +--> TanStack Query (server state)
  |      +--> Zustand (cart/client state)
  |      +--> React Hook Form + Zod (forms)
  |
  v
Next.js Route Handlers (/api/v1)
  |
  +--> Authentication & authorization
  +--> Request validation (Zod)
  +--> Application services (business rules)
  +--> Provider adapters (Razorpay, ImageKit, Shiprocket)
  |
  v
Prisma (server-only)
  |
  v
Supabase PostgreSQL

External services:
- Supabase Auth
- ImageKit
- Razorpay
- Shiprocket
- Vercel hosting/runtime
```

## 3. Architectural Principles

1. **One deployable application:** UI, API, and business logic live in one Next.js repository.
2. **Clear separation of concerns:** UI components do not directly access Prisma or provider secrets.
3. **Server is authoritative:** prices, totals, inventory, payment status, order status, and roles are verified server-side.
4. **Thin route handlers:** handlers authenticate, validate, call a service, and format a response.
5. **Business logic belongs in services:** order creation, stock changes, payment confirmation, and status transitions should not be scattered across pages or route handlers.
6. **Provider integrations are isolated:** external SDK calls live in provider/adapter modules.
7. **Database transactions protect invariants:** use transactions for order creation, stock reservation/release, payment transitions, and cancellation.
8. **Historical data is preserved:** catalog changes must not rewrite old order item or address snapshots.
9. **Incremental delivery:** implement and test one vertical slice at a time.
10. **No premature microservices:** split deployment only if real scale, team, or operational requirements justify it.

## 4. Request Lifecycle

### API request

```text
HTTP request
  -> Route Handler
  -> Parse path/query/body
  -> Zod validation
  -> Resolve Supabase session (if protected)
  -> Check role and resource ownership
  -> Call application service
  -> Service applies business rules
  -> Prisma reads/writes database
  -> Provider adapter if required
  -> Map result/error to API response
```

Route handlers must not contain large business workflows. They should be readable and predictable.

### Server-rendered page

```text
Browser navigation
  -> Next.js route/layout
  -> Server Component
  -> Server-side session check if needed
  -> Service/query layer
  -> Prisma or Supabase server client
  -> Render page
```

Prefer Server Components for initial page data and public catalog pages when appropriate. Use Client Components only when browser interaction, local state, or client-side library behavior is needed.

## 5. Suggested Repository Structure

Adapt this structure to the existing repository instead of replacing working code blindly.

```text
shoe-store/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── public/
│   └── assets/
├── src/
│   ├── app/
│   │   ├── (store)/
│   │   │   ├── page.tsx
│   │   │   ├── products/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── categories/[slug]/page.tsx
│   │   │   ├── cart/page.tsx
│   │   │   ├── checkout/page.tsx
│   │   │   └── orders/
│   │   │       ├── page.tsx
│   │   │       └── [orderId]/page.tsx
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── admin/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── products/
│   │   │   ├── orders/
│   │   │   └── inventory/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── products/
│   │   │       ├── cart/
│   │   │       ├── checkout/
│   │   │       ├── orders/
│   │   │       ├── payments/
│   │   │       ├── webhooks/
│   │   │       └── admin/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── not-found.tsx
│   ├── components/
│   │   ├── ui/                 # shadcn components
│   │   ├── layout/
│   │   ├── products/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   └── admin/
│   ├── features/
│   │   ├── auth/
│   │   ├── catalog/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── inventory/
│   │   ├── admin/
│   │   └── shipments/
│   ├── server/
│   │   ├── services/
│   │   ├── repositories/       # optional; add only if it clarifies persistence
│   │   ├── providers/
│   │   │   ├── razorpay/
│   │   │   ├── imagekit/
│   │   │   └── shiprocket/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── security/
│   │   └── jobs/                # reservation expiry/cleanup if required
│   ├── lib/
│   │   ├── supabase/
│   │   ├── query-client.ts
│   │   ├── utils.ts
│   │   └── constants.ts
│   ├── schemas/                 # shared Zod schemas where appropriate
│   ├── types/
│   └── middleware.ts             # only where needed; not a substitute for API auth
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── AGENTS.md
├── README.md
└── package.json
```

This is a reference layout, not a requirement to create every directory immediately. Avoid empty folders and unnecessary layers.

## 6. Module Responsibilities

### `app/`

- Next.js routes, layouts, loading/error boundaries, and page composition
- Route Handlers for HTTP API
- Keep pages focused on rendering and orchestration
- Do not place complex stock/payment/order logic directly in page files

### `components/`

- Reusable presentational UI
- Product cards, gallery, variant selector, cart rows, order status display, admin tables
- shadcn/ui components and application-level compositions
- No direct Prisma imports

### `features/`

Feature-oriented UI logic and client-facing functionality:

- Catalog/search/filter
- Cart interactions
- Checkout forms
- Customer order views
- Admin product/order forms
- Feature-specific hooks and client components

### `server/services/`

Application business logic:

- `product.service.ts`
- `cart.service.ts`
- `checkout.service.ts`
- `order.service.ts`
- `inventory.service.ts`
- `payment.service.ts`
- `shipment.service.ts`
- `admin-product.service.ts`

Service functions should enforce business rules and coordinate transactions/provider calls.

### `server/providers/`

Isolate external integrations:

- Razorpay SDK/client and signature verification
- ImageKit upload authentication, asset upload/delete, URL helpers
- Shiprocket API client and manual shipment support

Provider modules should not decide application order policy by themselves. They return provider results for application services to interpret.

### `server/auth/`

- Resolve current authenticated user
- Load trusted role/profile data
- Require authentication or admin role
- Enforce ownership checks for private resources

### `server/db/`

- Server-only Prisma client initialization
- Database connection/configuration helpers
- Transaction utilities only when genuinely useful

### `schemas/`

- Zod schemas for product, variant, cart, checkout, address, order, and admin payloads
- Reuse schemas where client and server need matching field validation
- Server validation remains authoritative

## 7. Data Access Rules

- Prisma may only be imported into server-only code.
- Client Components must not import Prisma, server services, or private provider SDKs.
- Prefer direct Prisma access through application services for Phase 1.
- Add repository abstractions only if they improve testability or prevent meaningful duplication.
- Keep Supabase Auth separate from application data persistence; Prisma manages the application's relational data.
- Never use service-role credentials in browser code.
- Add indexes based on catalog filtering, order lookup, foreign keys, and observed query patterns.
- Use database constraints for uniqueness and basic invariants where possible.

## 8. State Management

### Server state

Use TanStack Query where client-side fetching, cache updates, background refetching, or mutations improve the experience.

Examples:

- Admin product/order tables
- Cart API synchronization
- User order lists
- Interactive filter/search results if not server-rendered

Do not add TanStack Query to every page automatically. Server Components can fetch initial data directly when appropriate.

### Client state

Use Zustand for client-only state such as:

- Cart drawer visibility
- Optimistic cart UI state
- Temporary selections or UI preferences

Do not treat Zustand state as trusted order/cart pricing or inventory. Persisted cart data must be validated by the server.

### Forms

Use React Hook Form + Zod for:

- Login/register
- Checkout address
- Product creation/edit
- Variant and stock management
- Admin order/shipment forms

## 9. Authentication & Authorization Boundaries

- Supabase Auth identifies the user.
- Application profile/role data determines whether the user is `USER` or `ADMIN`.
- Server-side checks protect APIs and private data.
- Middleware or layout redirects may improve UX but cannot replace checks in Route Handlers/services.
- Every order lookup must enforce ownership for customer access.
- Admin role must not be accepted from a public registration or profile-update payload.
- Keep role assignment as a trusted operational action.

## 10. Core Domain Flows

### Catalog

```text
Catalog page
  -> query/filter validation
  -> product service
  -> Prisma query for active products/variants
  -> ImageKit URLs
  -> render product grid
```

### Checkout and order

```text
Customer submits checkout
  -> authenticate
  -> validate request
  -> re-read prices/variants/stock
  -> calculate total on server
  -> transaction: create order + item/address snapshots + stock reservation
  -> if Razorpay: create provider order and return checkout data
  -> if COD: apply COD confirmation policy
```

### Payment confirmation

```text
Razorpay Checkout result or webhook
  -> verify signature
  -> verify provider order/payment mapping, amount, currency
  -> idempotency check
  -> transaction: update payment/order state
  -> reconcile stock reservation
```

### Fulfillment

```text
Admin opens order
  -> check ADMIN role
  -> validate allowed status transition
  -> save shipment/courier/AWB/tracking details
  -> update order status and audit history
  -> customer order page displays tracking data
```

## 11. External Service Boundaries

### Supabase Auth

Used for identity, authentication, and session management. The application database stores its own profile/role and commerce data as defined in the database design.

### Supabase PostgreSQL + Prisma

Stores:

- User profile/role references
- Categories
- Products and product images
- Variants and inventory
- Cart data if persisted
- Orders and immutable order snapshots
- Payment records/provider references
- Shipment records
- Status history/audit records as required

### ImageKit

Stores and serves product images. The database stores URL, file ID, alt text, ordering, and minimal metadata. Private keys remain server-side.

### Razorpay

Handles online payment processing. The application owns order state and verifies payment evidence. Razorpay callbacks/webhooks must not bypass server-side verification or idempotency.

### Shiprocket

Used for shipment creation/tracking where integrated. Phase 1 must retain a manual courier/AWB fallback so order fulfillment is not blocked by provider availability.

## 12. Error Handling & Observability

- Use a consistent API error format.
- Convert known validation, auth, not-found, conflict, and provider errors into safe responses.
- Log unexpected errors server-side with request ID and useful context.
- Do not log secrets, tokens, full payment payloads, or unnecessary PII.
- Track failures in checkout, payment verification, webhook processing, stock updates, and shipment creation.
- Add retry/reconciliation mechanisms only where required; retries must be idempotent.

## 13. Testing Boundaries

### Unit tests

Test pure business rules:

- Price/total calculation
- Variant and quantity validation
- Order status transition rules
- Cancellation eligibility
- Role/permission helpers
- Payment state mapping

### Integration tests

Test:

- Prisma services and transaction behavior
- Stock reservation/release
- Order creation
- Payment verification and webhook idempotency
- User ownership and admin authorization

### End-to-end tests

Test critical customer/admin journeys:

- Browse product and select variant
- Register/login
- Cart and checkout
- Razorpay success/failure path where testable
- COD order
- Customer order history
- Admin product and stock management
- Admin shipment entry and customer tracking display

## 14. Deployment Architecture

- Deploy the Next.js application to Vercel.
- Use Supabase managed PostgreSQL and Auth.
- Configure production environment variables in Vercel, not in source control.
- Use Prisma migrations as the controlled schema-change mechanism.
- Run migrations through a deliberate deployment process; avoid unreviewed production schema changes at runtime.
- Configure ImageKit, Razorpay, and Shiprocket credentials separately for development and production.
- Validate webhook URLs and provider secrets after deployment.
- Include health/error monitoring appropriate to the project's stage.

## 15. Scale Considerations

For Phase 1, a modular monolith is appropriate because it reduces deployment, debugging, and operational overhead.

If traffic grows:

- Add database indexes and inspect slow queries first.
- Cache public catalog data where safe.
- Optimize images and pagination.
- Move long-running reservation cleanup or provider reconciliation into scheduled/background jobs.
- Add a queue only when asynchronous workload volume or reliability requirements justify it.
- Consider service extraction only when team ownership, scaling profile, or deployment constraints demand it.

Do not introduce Redis, queues, microservices, or complex event infrastructure solely for hypothetical future scale.

## 16. Coding Agent Rules

- Read `AGENTS.md`, `PRD.md`, `DATABASE_DESIGN.md`, and relevant design documents before implementation.
- Inspect existing source files and schema before creating or replacing architecture.
- Preserve working conventions unless there is a clear reason to change them.
- Implement one feature slice at a time: UI, validation, API/service, database, and tests.
- Keep secrets and server-only code out of client bundles.
- Do not duplicate business rules between pages, Route Handlers, and services.
- Never trust client-submitted role, price, stock, order total, or payment status.
- Use transactions and idempotency for inventory/order/payment operations.
- Run lint, TypeScript checks, relevant tests, and production build after changes.
- Do not implement Phase 1 non-goals without explicit approval.
- If this document conflicts with the existing code or another approved spec, report the conflict and resolve it deliberately before making broad changes.

## 17. Related Documents

- `AGENTS.md` — coding agent workflow and project-wide implementation rules
- `PRD.md` — product scope, user roles, features, and acceptance criteria
- `DATABASE_DESIGN.md` — relational schema, constraints, indexes, and snapshots
- `API_DESIGN.md` — endpoint contracts and request/response behavior
- `AUTH_DESIGN.md` — authentication, sessions, roles, and access control
- `PAYMENT_DESIGN.md` — Razorpay and COD payment flow
- `ORDER_LIFECYCLE.md` — order states, stock reservation, cancellation, and transitions
- `IMAGE_UPLOAD_DESIGN.md` — secure ImageKit upload and asset lifecycle
- `TESTING_STRATEGY.md` — test coverage and critical scenarios
- `DEPLOYMENT.md` — environment configuration, migrations, and production release
