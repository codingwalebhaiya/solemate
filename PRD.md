# Product Requirements Document (PRD)

## Shoe E-Commerce Platform

**Document status:** Phase 1 scope reference  
**Product type:** Single-store online shoe shop  
**Primary market:** India  
**Currency:** INR  
**Target implementation:** Next.js App Router + TypeScript modular monolith

---

## 1. Product Overview

Build a responsive, production-minded e-commerce web application where customers can browse shoes, select size/color variants, add products to a cart, place orders, pay online using Razorpay or choose Cash on Delivery (COD), and track their order status.

Store administrators must be able to manage the catalog, images, variant-level inventory, orders, and shipment tracking from a protected admin area.

Phase 1 is intentionally limited to a single seller/store. The application should be maintainable and extensible, but must not introduce microservices or features outside the agreed scope.

## 2. Problem Statement

Customers need a simple and trustworthy way to discover and purchase shoes online, including checking available sizes, colors, prices, and stock before ordering. Store operators need a central interface to manage products and variants, prevent overselling, confirm orders, and update shipment information without manually editing the database.

## 3. Product Goals

1. Provide a smooth mobile-first and desktop shopping experience.
2. Make product discovery easy through search, category, brand, size, color, and price filters.
3. Ensure variant-level inventory is accurate and checkout cannot rely on stale client data.
4. Support Razorpay online payment and COD.
5. Give customers access to their own orders and tracking details.
6. Allow administrators to manage catalog, inventory, orders, and shipment records safely.
7. Keep the architecture simple enough for a single Next.js application while separating UI, API, and business logic cleanly.
8. Build with security, validation, testability, and production reliability in mind.

## 4. Non-Goals — Phase 1

Do not implement these unless the product owner explicitly approves a later phase:

- Wishlist or saved products
- Product reviews, ratings, or Q&A
- Coupon, promo-code, loyalty, or referral systems
- Multi-vendor marketplace or seller accounts
- Separate microservices or a standalone backend deployment
- Advanced recommendation/personalization engine
- Subscription products
- Multi-currency checkout
- International shipping
- Automated returns/exchanges portal
- Advanced warehouse or ERP integration
- Customer chat or AI shopping assistant
- Complex analytics, BI, or marketing automation

## 5. User Roles

### 5.1 Guest

A visitor who is not signed in.

Can:

- Browse active products and categories
- Search and filter products
- View product details and available variants
- Register or sign in

Cannot:

- Access a personal cart persisted to their account
- Place an order
- View private order history
- Access admin functionality

### 5.2 USER

An authenticated customer.

Can:

- Browse the catalog
- Manage their cart
- Select product variants and quantities
- Enter/select checkout shipping details
- Place Razorpay or COD orders
- View their own orders and order details
- View shipment/courier/AWB tracking information
- Cancel an order when its current state and policy allow it
- Manage permitted account/profile information

Cannot:

- View another customer's orders or personal information
- Change their own role
- Manage products, inventory, or all orders
- Set payment/order status directly

### 5.3 ADMIN

An authenticated user whose role is assigned securely by the application owner.

Can:

- Create, edit, activate, and deactivate products
- Manage product categories as supported by the admin interface
- Manage product images
- Create and update size/color variants
- Manage variant-level stock
- View and search customer orders
- Update order status using valid transitions
- Add courier, AWB, tracking URL, and shipment information
- View necessary customer and shipping details for order fulfillment

Admin access must be enforced on the server. Client-side UI hiding is not authorization.

## 6. Functional Requirements

### 6.1 Authentication & Account

- Use Supabase Auth for customer registration and login.
- Support email/password authentication in Phase 1.
- Use secure server-side session handling with the approved Supabase SSR pattern.
- Provide sign-in, sign-up, sign-out, and protected account/order pages.
- A new user must receive the `USER` role by default.
- The client must never be able to assign or elevate its role.
- Admin role assignment must be a trusted server-side/manual operation.

### 6.2 Product Catalog

Each product should support:

- Name
- Slug
- Description
- Brand stored as a string on the Product record
- Category
- Price
- Active/inactive state
- Product image gallery
- Size/color variants
- Variant-specific SKU and stock

Phase 1 brand examples may include Adidas, Puma, Nike, Campus, Red Tape, and Sparx. Brand is a plain string; do not create a separate Brand table in Phase 1 unless explicitly approved.

Requirements:

- Only active products appear in public browsing.
- Product cards show key image, name, brand, price, and availability.
- Product details show description, gallery, variant options, and stock/availability.
- Products with historical orders must be deactivated/soft-deleted rather than destructively removed.
- Product and variant data must be validated on the server.

### 6.3 Search, Filters & Sorting

Customers should be able to:

- Search by product name and relevant text, including brand
- Filter by category
- Filter by brand
- Filter by size and color where available
- Filter by minimum and maximum price
- Sort by newest, price low-to-high, and price high-to-low
- Navigate paginated results

Filters must combine predictably and must not return inactive products or inactive variants.

### 6.4 Product Variants & Inventory

- Each variant represents a purchasable size/color combination.
- Inventory is tracked per variant, not only at product level.
- Variant data should include size, color, SKU, stock quantity, and active state.
- The UI must show available choices and avoid allowing known unavailable combinations.
- Checkout must re-check stock on the server.
- Stock changes associated with order creation, payment, and cancellation must be atomic and protected against concurrent requests.
- The application must define how stock is reserved for pending online payments and when expired/failed reservations are released.
- The system must prevent overselling under concurrent checkout attempts.

### 6.5 Cart

- Signed-in users can add a variant to the cart.
- Users can change item quantity or remove an item.
- The cart shows product, image, selected size/color, quantity, current unit price, and subtotal.
- Cart state may be managed in Zustand for responsive UI behavior.
- Server-side validation remains authoritative.
- The client must not submit trusted prices or final totals.
- The cart must warn or prevent checkout when an item is inactive, unavailable, or has insufficient stock.

### 6.6 Checkout & Address

Checkout collects:

- Full name
- Phone number
- Address line 1
- Optional address line 2
- City
- State
- Postal code
- Country (India by default)

Requirements:

- Validate address fields.
- Show an order summary before placing the order.
- Calculate all prices and totals on the server.
- Revalidate product activity, variant availability, stock, and current price at order creation.
- Save a shipping-address snapshot on the order so later profile/address changes do not alter historical orders.
- Display a clear payment method choice: Razorpay or COD.
- Avoid creating duplicate orders from repeated clicks or network retries where idempotency is supported.

### 6.7 Online Payment — Razorpay

- Integrate Razorpay Checkout for online payment.
- Create Razorpay orders on the server using secret credentials.
- Expose only the public key and required checkout data to the browser.
- Verify payment signatures on the server.
- Confirm payment amount, currency, and provider order mapping against the internal order.
- Process Razorpay webhooks with signature verification using the raw request body.
- Make webhook processing idempotent.
- Support payment pending, success, failure, and relevant recovery paths.
- Never mark an order paid based only on a client callback or client-submitted status.

### 6.8 Cash on Delivery (COD)

- Customers can choose COD at checkout.
- COD orders must be clearly marked as COD and unpaid until payment collection/reconciliation.
- COD order confirmation and stock handling must follow the documented order lifecycle.
- Admins can manage COD orders through the same order fulfillment interface.
- Do not treat COD as a successful Razorpay payment.

### 6.9 Orders & Customer Tracking

Customers can:

- View their own order list
- View order details and item snapshots
- See order number, date, total, payment method, payment state, and order state
- See courier, AWB, and tracking link when available
- Cancel eligible orders according to the cancellation policy

Order records should preserve:

- Product name/brand/variant/SKU snapshot
- Unit price and quantity snapshot
- Shipping address snapshot
- Amount and currency
- Payment method and payment status
- Order status and status history
- Shipment/tracking information

Users must only be able to access their own orders. Admins can access orders needed for fulfillment.

### 6.10 Admin Catalog Management

Admin must be able to:

- Create products
- Edit product details, brand, category, and price
- Activate/deactivate products
- Add, reorder, and remove product images
- Create/update/deactivate variants
- Set stock quantity per variant
- View product and variant data in an organized interface
- Receive validation errors in a useful form

ImageKit is used for product image storage, CDN delivery, and image optimization. The database should store the ImageKit URL, file ID, and minimal display metadata. Private ImageKit credentials must never be exposed to the browser.

### 6.11 Admin Order Management

Admin must be able to:

- View all orders
- Search/filter orders by order number, status, date, and useful customer fields
- View order items, payment state, address, and contact details needed for fulfillment
- Update order status through allowed transitions
- Add shipment/courier/AWB/tracking details
- Review COD and online payment orders distinctly

Admin actions should be validated and auditable. Invalid status transitions must be rejected.

### 6.12 Shipment & Tracking

- Phase 1 supports manual shipment entry by admin.
- Shiprocket integration may be used where configured, but the fulfillment workflow must also support manual courier/AWB details.
- Admin can save courier name, AWB number, tracking URL, shipment state, and timestamps.
- Customer order detail displays tracking information once it exists.
- An order should not be marked shipped before shipment details are recorded.
- External shipment API failures must not corrupt internal order records.

## 7. Order & Payment State Requirements

Keep order lifecycle and payment state conceptually separate.

Suggested order states:

- `PENDING_PAYMENT`
- `CONFIRMED`
- `SHIPPED`
- `DELIVERED`
- `CANCELLED`

Suggested payment states:

- `PENDING`
- `PAID`
- `FAILED`
- `REFUNDED`

Rules:

- Online payment is considered paid only after server-side verification or trusted verified webhook processing.
- COD orders are confirmed according to the COD policy but remain unpaid until collection is reconciled.
- Only eligible orders can be cancelled.
- Stock release on cancellation/payment expiry must happen exactly once.
- Payment and webhook events must be idempotent.
- State transitions must be explicitly defined in `ORDER_LIFECYCLE.md`.

## 8. Non-Functional Requirements

### 8.1 Security

- Server-side authentication and role checks on every protected operation
- Zod validation for request inputs
- Secure environment-variable management
- No secrets in browser bundles or repository
- Safe handling of payment webhooks
- Ownership checks for cart/order/address operations
- No trust in client-supplied role, stock, price, total, or payment status
- Rate limiting for sensitive operations where practical
- Avoid logging credentials, tokens, payment secrets, or unnecessary personal data

### 8.2 Performance

- Responsive product listing and detail pages
- Pagination for catalog and admin order lists
- Optimized ImageKit images
- Avoid unnecessary client-side fetching and duplicate requests
- Use TanStack Query for server-state cache, loading/error states, and mutations where client fetching is appropriate
- Keep Prisma/database work on the server
- Add database indexes based on real query patterns

### 8.3 Reliability & Data Integrity

- Use database transactions for order creation, stock changes, payment state changes, and cancellation
- Prevent overselling under concurrent checkout
- Preserve historical order snapshots when catalog data changes
- Make payment webhooks and retry-prone operations idempotent
- Handle provider timeouts/failures with safe retry or reconciliation behavior
- Do not silently discard failed ImageKit cleanup or shipment operations

### 8.4 Accessibility & Responsive UX

- Mobile-first responsive layout
- Keyboard-operable forms and controls
- Clear focus states and accessible labels
- Semantic page structure
- Readable validation and error messages
- Loading, empty, success, and failure states for major flows

### 8.5 Maintainability

- Modular monolith in one Next.js repository
- Thin Route Handlers
- Business logic in server-only services
- Shared types and Zod schemas where appropriate
- Consistent API response/error shape
- Automated tests for critical business rules
- Avoid unnecessary abstraction and premature microservices

## 9. Technology Constraints

Use the following stack unless the product owner approves a change:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Query for server state
- Zustand for cart/client state only
- React Hook Form + Zod for forms
- Supabase Auth
- Supabase PostgreSQL
- Prisma ORM
- ImageKit for product images
- Razorpay for online payment
- COD option
- Shiprocket integration with manual Phase 1 shipment fallback
- Vercel deployment

## 10. Acceptance Criteria

Phase 1 is considered ready for release when:

### Customer

- [ ] Guest can browse active products and categories.
- [ ] Product search, filters, sorting, and pagination work together.
- [ ] Product details show gallery and size/color variants.
- [ ] Customer can register, sign in, and sign out.
- [ ] Authenticated customer can add/update/remove cart items.
- [ ] Cart and checkout display current server-derived prices.
- [ ] Checkout rejects inactive products, invalid variants, and insufficient stock.
- [ ] Customer can place a Razorpay order and payment is verified server-side.
- [ ] Customer can place a COD order with correct unpaid/payment-method state.
- [ ] Customer can view only their own order history/details.
- [ ] Tracking information is displayed when admin records shipment details.
- [ ] Eligible order cancellation updates state and inventory safely.

### Admin

- [ ] Admin-only pages and APIs reject non-admin users.
- [ ] Admin can create/edit/deactivate products.
- [ ] Admin can manage product images through the secure ImageKit flow.
- [ ] Admin can manage size/color variants and variant stock.
- [ ] Admin can view/search orders and update valid statuses.
- [ ] Admin can record courier/AWB/tracking details.
- [ ] Historical orders remain readable after product deactivation or catalog edits.

### Engineering & Operations

- [ ] API inputs are validated with Zod.
- [ ] Prices and totals are calculated server-side.
- [ ] Stock cannot be oversold under concurrent checkout tests.
- [ ] Razorpay signature verification and webhook idempotency are tested.
- [ ] Critical flows have automated tests.
- [ ] Lint, TypeScript checks, and production build pass.
- [ ] Environment variables and deployment steps are documented.
- [ ] No secrets or service credentials are committed to the repository.

## 11. Dependencies & Risks

| Risk                                            | Mitigation                                                        |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| Stale cart prices or stock                      | Revalidate and calculate on server at checkout                    |
| Concurrent purchases oversell stock             | Transactional stock reservation/decrement and concurrency tests   |
| Duplicate payment webhook                       | Store provider event/payment identifiers and process idempotently |
| Client reports false payment success            | Server-side signature and amount verification                     |
| Pending online payment holds inventory too long | Define reservation expiry and stock-release job/process           |
| ImageKit asset deletion fails                   | Persist cleanup state and retry safely                            |
| Shiprocket API is unavailable                   | Keep manual courier/AWB entry workflow                            |
| Admin role is escalated by client               | Trusted server-side role assignment and authorization             |
| Product deleted but old order references it     | Soft-delete/deactivate and preserve order snapshots               |
| Repeated checkout submission creates duplicates | Idempotency key or duplicate-request protection                   |

## 12. Release Boundary

The release should focus on the complete purchase and fulfillment journey:

**Browse → Product detail → Variant selection → Cart → Checkout → Razorpay/COD → Order confirmation → Admin fulfillment → Shipment tracking**

Any feature that does not directly support this journey should be deferred unless it is required for security, data integrity, accessibility, or reliable production operation. 
