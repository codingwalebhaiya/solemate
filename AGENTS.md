# Shoe E-Commerce App — Agent Guide

## Project Overview
Build a simple, real-world shoe e-commerce web application. Keep the code clean, maintainable, secure, and suitable for a small production launch. Implement incrementally; do not generate the entire application in one step.

## Tech Stack
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Query for server state, fetching, caching, and mutations
- Zustand for client-side cart state
- React Hook Form + Zod for form handling and validation
- Supabase PostgreSQL for the database
- Supabase Auth for authentication
- Prisma ORM for database access and migrations
- ImageKit for product image storage, CDN delivery, and optimization
- Razorpay for online payments (UPI/Card)
- Shiprocket for shipping; Phase 1 shipment creation is manual
- Vercel for deployment

## Roles
Only two roles:
- `USER`
- `ADMIN`

Users must not be able to grant themselves admin privileges. Check authentication and role on the server for every protected operation.

## Main Features

### Storefront (USER)
- Browse and search shoes
- Filter by category, size, color, brand and price 
- View product details and optimized images
- Select size/color variant
- Add, update, and remove cart items
- Checkout with delivery address
- Pay using Razorpay (UPI/Card) or choose COD
- View own orders and shipment tracking details

### Admin
- Create, update, deactivate, and delete/manage products
- Manage product prices, categories, images, size/color variants, SKUs, and stock
- View and manage orders
- Update order status
- Manually create shipments in Shiprocket, then enter courier name and AWB number
- Provide shipment tracking information to customers

## Core Business Rules
- Product price and order total must always be calculated on the server.
- Never trust price, stock, role, or payment status supplied by the browser.
- Inventory belongs to a product variant (size/color), not just the product.
- Use database transactions or atomic updates for stock reservation and deduction.
- Store order-item snapshots (product name, SKU, size, color, unit price, quantity) so historical orders remain accurate.
- Store delivery address as an order snapshot.
- Use integer paise for INR monetary amounts.
- Users can only view their own orders; admins can manage all orders.
- Prefer deactivation/soft deletion for products referenced by existing orders.
- Validate API request bodies with Zod and enforce authorization separately.
- Handle payment callbacks and webhooks idempotently.

## Order / Payment Flow
Expected order lifecycle:
`PENDING_PAYMENT -> PAID -> CONFIRMED -> SHIPPED -> DELIVERED`

- Online payment must be verified server-side using Razorpay signature verification.
- Verify Razorpay webhook signatures using the raw request body and webhook secret.
- Webhook events may be repeated or arrive before browser callbacks; processing must be idempotent.
- COD orders can be confirmed without an online payment.
- Define stock reservation, payment failure, expiry, cancellation, and stock-release behavior carefully.

## ImageKit Rules
- Upload product images to ImageKit.
- Store only the ImageKit image URL and `fileId` in the database, plus necessary product-image metadata.
- Use ImageKit transformations for thumbnail, product-card, and detail-page image sizes.
- Generate upload authorization on the server; do not expose ImageKit private credentials.
- When an image is removed, delete it from ImageKit using its `fileId`.
- Handle external image deletion failures safely; avoid leaving inconsistent database records.

## Architecture Guidelines
- Use a modular monolith in one Next.js repository; no separate backend or microservices in Phase 1.
- Keep route handlers thin: validate input, authenticate/authorize, call business logic, and return consistent responses.
- Put business rules in server-side service modules.
- Use Prisma for database access.
- Use TanStack Query for server data; do not duplicate server state in Zustand.
- Use Zustand for cart state only; persisted cart data is not authoritative for prices or stock.
- Use React Hook Form + Zod for forms and Zod validation for API inputs.
- Keep secrets in server-only environment variables.
- Use clear loading, empty, success, and error states in the UI.
- Prefer simple, readable code over unnecessary abstractions.

## Phase 1 Exclusions
Do not implement:
- Wishlist
- Coupons or discount campaigns
- Product reviews/ratings
- Automated Shiprocket API shipment creation
- Microservices or unnecessary infrastructure

## Development Workflow
- Inspect the existing project before making changes.
- Implement one feature/module at a time.
- Explain the plan briefly before substantial changes.
- Follow existing conventions and avoid unrelated refactors.
- Add or update Prisma schema and migrations when database changes are needed.
- Run relevant linting, type checks, and tests after changes.
- Do not claim a feature is complete unless it has been implemented and verified.
- Ask before making major architectural changes or adding out-of-scope features.

## Environment Variables
Use `.env.example` to document required variables. Never commit real secrets.

Expected integrations include:
- Supabase URL and public key
- Supabase server-only service role key, only if required
- Prisma database connection URLs
- ImageKit public key, private key, and URL endpoint
- Razorpay key ID, key secret, and webhook secret
- Application base URL

## Agent Instructions
Treat this file as project guidance, not a complete specification. Check the codebase and existing decisions before implementing. If a detail is unspecified, choose the simplest safe approach and document the decision. Keep Phase 1 focused on a working, secure shoe store.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
