# API Design — Shoe E-Commerce Platform

## 1. Purpose

This document defines the HTTP API contract for the shoe e-commerce application. It is a reference for implementation agents and developers.

## 2. Architecture & Conventions

- **Application:** Next.js App Router, TypeScript, modular monolith.
- **API style:** REST-like JSON endpoints implemented with Next.js Route Handlers.
- **Database:** Supabase PostgreSQL accessed through Prisma.
- **Authentication:** Supabase Auth with server-side session validation.
- **Authorization:** `USER` and `ADMIN` roles; enforced on the server for every protected operation.
- **Base path:** `/api/v1`
- **Content type:** `application/json`, except upload/signing flows where documented.
- **Currency:** INR. Store monetary values as integer paise.
- **IDs:** UUIDs unless the Prisma schema establishes another consistent ID format.
- **Pagination:** `page` (1-based) and `limit` (default 20, max 100).
- **Sorting:** Explicit allow-listed sort keys only.
- **Dates:** ISO 8601 UTC strings in API responses.
- **Validation:** Validate request params, query strings, and bodies with Zod.
- **Pricing and stock:** Never trust client-submitted prices, discounts, totals, roles, or stock values.

## 3. Standard Response Shapes

### Success

```json
{
  "data": {},
  "meta": {}
}
```

`meta` is optional and used for pagination or other response metadata.

### Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "email",
        "message": "Invalid email address."
      }
    ],
    "requestId": "optional-request-id"
  }
}
```

Do not expose stack traces, SQL details, secrets, provider credentials, or internal implementation messages.

## 4. Authentication & Authorization

Authentication is handled by Supabase Auth. The server reads and validates the current session using the approved Supabase SSR/server client pattern.

- Public endpoints require no session.
- User endpoints require an authenticated `USER` or `ADMIN`.
- Admin endpoints require an authenticated user whose trusted server-side profile/role is `ADMIN`.
- Never accept a role from registration, login, or client profile update payloads.
- Return `401 UNAUTHENTICATED` when no valid session exists.
- Return `403 FORBIDDEN` when the session exists but lacks permission.
- Users may only read and manage their own cart/order/address data unless an endpoint is explicitly admin-only.

## 5. Endpoint Summary

| Method | Endpoint                                     | Access   | Purpose                                                                          |
| ------ | -------------------------------------------- | -------- | -------------------------------------------------------------------------------- |
| GET    | `/products`                                  | Public   | Browse, search, filter, sort, paginate active products                           |
| GET    | `/products/:productId`                       | Public   | Product detail and available variants                                            |
| GET    | `/categories`                                | Public   | List product categories                                                          |
| GET    | `/cart`                                      | USER     | Get current user's cart                                                          |
| PUT    | `/cart/items/:variantId`                     | USER     | Add/update quantity for a product variant                                        |
| DELETE | `/cart/items/:variantId`                     | USER     | Remove cart item                                                                 |
| DELETE | `/cart`                                      | USER     | Clear cart                                                                       |
| POST   | `/checkout/validate`                         | USER     | Validate cart, address, stock, and server-calculated totals                      |
| POST   | `/orders`                                    | USER     | Create order and reserve/decrement stock according to checkout transaction rules |
| GET    | `/orders`                                    | USER     | List current user's orders                                                       |
| GET    | `/orders/:orderId`                           | USER     | Get own order details; admin may access any order                                |
| POST   | `/orders/:orderId/cancel`                    | USER     | Cancel an eligible unpaid/unshipped order                                        |
| POST   | `/payments/razorpay/create`                  | USER     | Create Razorpay order for an application order                                   |
| POST   | `/payments/razorpay/verify`                  | USER     | Verify payment result server-side and update order/payment state                 |
| POST   | `/webhooks/razorpay`                         | Provider | Process signed Razorpay webhook idempotently                                     |
| GET    | `/admin/products`                            | ADMIN    | Admin product listing                                                            |
| POST   | `/admin/products`                            | ADMIN    | Create product                                                                   |
| GET    | `/admin/products/:productId`                 | ADMIN    | Get product for editing                                                          |
| PATCH  | `/admin/products/:productId`                 | ADMIN    | Update product details                                                           |
| DELETE | `/admin/products/:productId`                 | ADMIN    | Deactivate/soft-delete product                                                   |
| POST   | `/admin/products/:productId/images`          | ADMIN    | Register/upload product image using approved ImageKit flow                       |
| DELETE | `/admin/products/:productId/images/:imageId` | ADMIN    | Remove product image and safely clean up ImageKit asset                          |
| POST   | `/admin/products/:productId/variants`        | ADMIN    | Create size/color variant and stock                                              |
| PATCH  | `/admin/variants/:variantId`                 | ADMIN    | Update variant attributes or stock                                               |
| DELETE | `/admin/variants/:variantId`                 | ADMIN    | Deactivate/remove variant if safe                                                |
| GET    | `/admin/orders`                              | ADMIN    | Search and list all orders                                                       |
| PATCH  | `/admin/orders/:orderId/status`              | ADMIN    | Update allowed order status                                                      |
| POST   | `/admin/orders/:orderId/shipment`            | ADMIN    | Create shipment through Shiprocket/manual process                                |
| PATCH  | `/admin/orders/:orderId/shipment`            | ADMIN    | Save courier, AWB, tracking URL, or shipment status                              |

## 6. Product Browsing

### `GET /products`

Supported query parameters:

- `q`: search product name, description, or brand.
- `category`: category slug or ID.
- `brand`: exact brand filter.
- `size`: available size filter.
- `color`: available color filter.
- `minPrice` / `maxPrice`: INR values or paise; choose one representation and document it consistently. Prefer paise internally.
- `sort`: allow-listed values such as `newest`, `price_asc`, `price_desc`.
- `page`, `limit`.

Only active products and active variants should be returned. Filter by variant availability when a size/color filter is supplied.

Example response:

```json
{
  "data": [
    {
      "id": "product-uuid",
      "name": "Everyday Running Shoe",
      "slug": "everyday-running-shoe",
      "brand": "Campus",
      "category": {
        "id": "category-uuid",
        "name": "Running",
        "slug": "running"
      },
      "pricePaise": 249900,
      "images": [
        {
          "id": "image-uuid",
          "url": "https://ik.imagekit.io/example/shoe.jpg",
          "alt": "Everyday Running Shoe"
        }
      ],
      "availableSizes": ["7", "8", "9"],
      "inStock": true
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3
  }
}
```

### `GET /products/:productId`

Return product information, image gallery, active size/color variants, availability, and price. Do not expose internal ImageKit file metadata beyond what the storefront needs.

## 7. Cart

The cart is user-owned. Zustand may maintain the client-side UI state, but the server must validate variant IDs, product activity, current price, and stock before checkout.

### `PUT /cart/items/:variantId`

Request:

```json
{
  "quantity": 2
}
```

Semantics: create the cart line if absent, otherwise update its quantity. Reject invalid or excessive quantities. Do not store a client-provided unit price.

### `GET /cart`

Return cart items with product and variant display data, current unit prices, and an indicative subtotal. The cart subtotal is not a final order total until checkout validation.

## 8. Checkout & Order Creation

### `POST /checkout/validate`

Request:

```json
{
  "items": [
    {
      "variantId": "variant-uuid",
      "quantity": 1
    }
  ],
  "shippingAddress": {
    "fullName": "Customer Name",
    "phone": "9876543210",
    "addressLine1": "House / Street",
    "addressLine2": "Optional",
    "city": "Pratapgarh",
    "state": "Uttar Pradesh",
    "postalCode": "230001",
    "country": "IN"
  },
  "paymentMethod": "RAZORPAY"
}
```

The server validates product/variant activity, quantities, stock, address fields, and computes prices/totals from the database. Return a quote/validation result; do not treat it as a stock guarantee unless stock is actually reserved.

### `POST /orders`

Request should include selected cart item IDs or variant IDs/quantities, shipping address, and payment method (`RAZORPAY` or `COD`). Do not accept authoritative prices or totals.

Order creation must:

1. Re-read current product and variant data.
2. Validate product and variant are active.
3. Validate stock and quantity limits.
4. Calculate subtotal, shipping, and final amount on the server.
5. Persist order items with immutable product-name, brand, SKU/variant, price, and quantity snapshots.
6. Persist a shipping-address snapshot.
7. Apply stock reservation/decrement atomically with the order transaction.
8. Use a clear reservation expiry/release policy for unpaid online orders.
9. Prevent duplicate order creation where a client retry/idempotency key is supported.

Example response:

```json
{
  "data": {
    "id": "order-uuid",
    "orderNumber": "ORD-2026-000123",
    "status": "PENDING_PAYMENT",
    "paymentMethod": "RAZORPAY",
    "amountPaise": 499800,
    "currency": "INR"
  }
}
```

For COD, the order may move to the confirmed state according to the documented COD policy. Do not pretend a COD order has a successful online payment.

## 9. Razorpay Payment Flow

1. Client requests order creation.
2. Server validates checkout and creates an internal order.
3. Server creates a Razorpay order using secret credentials; client never receives the secret.
4. API returns the Razorpay order ID, public key ID, amount, and currency required by the checkout UI.
5. Client completes Razorpay Checkout.
6. Client submits payment IDs and signature to `/payments/razorpay/verify`.
7. Server verifies the signature using the Razorpay secret and checks the payment/order amount and currency against the internal order.
8. A valid result updates payment and order state transactionally.
9. Razorpay webhook is independently signature-verified using the **raw request body** and processed idempotently.
10. Webhook and client verification may arrive in either order; repeated events must not duplicate state changes or stock movements.

Never mark an order paid based only on a client callback or a client-provided status string.

## 10. Order Status & Cancellation

Recommended order lifecycle:

- `PENDING_PAYMENT`
- `CONFIRMED`
- `SHIPPED`
- `DELIVERED`
- `CANCELLED`
- `PAYMENT_FAILED` (or represent payment state separately; choose one consistent model)

Keep payment status separate where possible, for example:

- `PENDING`
- `PAID`
- `FAILED`
- `REFUNDED`

Rules:

- Only valid server-verified online payment can set payment status to `PAID`.
- COD orders are confirmed according to the COD policy and remain unpaid until collection/reconciliation.
- Users can cancel only eligible orders, typically before shipment.
- Cancellation must be transactional and release reserved stock exactly once.
- Admin status changes must follow an explicit transition allow-list.
- Store status history/audit information for admin changes and payment events.

## 11. User Orders

### `GET /orders`

Return only the authenticated user's orders, newest first. Support pagination and optional status filter.

### `GET /orders/:orderId`

Return order items, item snapshots, totals, shipping-address snapshot, payment method/status, current order status, and shipment tracking details. A user must not access another user's order by changing the ID.

## 12. Admin Product APIs

Admin product payloads may include:

- `name`, `slug`, `description`
- `brand` as a string (Phase 1; no separate Brand table)
- `categoryId`
- `pricePaise`
- `isActive`
- images
- variants with size, color, SKU, and stock

Use `POST` for creation and `PATCH` for partial updates. Validate unique slug/SKU rules in the service and database. Deletion should deactivate products/variants rather than destroy records referenced by historical orders.

ImageKit integration must use a secure server-authorized upload flow. Persist only the image URL, ImageKit file ID, and minimal display metadata. When removing an image, update the database safely and delete the external asset; handle external deletion failures without losing the ability to retry cleanup.

## 13. Admin Order & Shipment APIs

### `GET /admin/orders`

Allow pagination and controlled filters such as order number, customer email/phone, status, payment method, and date range. Avoid returning unnecessary personal data.

### `PATCH /admin/orders/:orderId/status`

Request:

```json
{
  "status": "CONFIRMED",
  "note": "Payment verified"
}
```

Only allow documented transitions. Record actor, timestamp, previous status, new status, and note.

### `POST /admin/orders/:orderId/shipment`

Phase 1 supports manual shipment creation/admin entry. Shiprocket integration may be used where configured.

Request example:

```json
{
  "provider": "MANUAL",
  "courierName": "Courier Partner",
  "awbNumber": "AWB123456789",
  "trackingUrl": "https://courier.example/track/AWB123456789"
}
```

Validate the order is eligible for shipment. Persist provider, courier, AWB, tracking URL, shipment status, and timestamps. Do not mark an order shipped until shipment details are recorded.

## 14. Image Upload Flow

Use ImageKit's secure upload approach:

1. Admin requests upload authentication/signature from a protected server endpoint or uses a server-mediated upload.
2. Server creates the required ImageKit authentication values using private credentials.
3. Client uploads the image to ImageKit.
4. Client submits returned file metadata to the product image endpoint.
5. Server validates the metadata and associates the image with the product.
6. Private ImageKit credentials must never be sent to the browser.

The exact signing endpoint may be added as `POST /admin/imagekit/auth` if direct client upload is implemented. Limit file type/size and validate image content where practical.

## 15. Validation & Business Rules

- Validate all request data with Zod.
- Normalize email, phone, slug, and search inputs where appropriate.
- Quantity must be a positive integer within configured limits.
- Price and totals must be non-negative integer paise.
- Stock must be a non-negative integer.
- Verify product and variant ownership/relationship on every write.
- Reject inactive products/variants at checkout.
- Recalculate all monetary values on the server.
- Never trust user-supplied `userId`, `role`, `isAdmin`, payment status, order status, stock, or total.
- Use database transactions for order creation, payment state changes, cancellation, and stock updates.
- Use idempotency for payment webhooks and retry-prone order/payment operations.

## 16. HTTP Status Codes

| Status                      | Usage                                                        |
| --------------------------- | ------------------------------------------------------------ |
| `200 OK`                    | Successful read/update/verification                          |
| `201 CREATED`               | Resource created                                             |
| `204 NO CONTENT`            | Successful delete with no response body                      |
| `400 BAD REQUEST`           | Malformed request or invalid business operation              |
| `401 UNAUTHENTICATED`       | Missing/invalid session                                      |
| `403 FORBIDDEN`             | Authenticated but not authorized                             |
| `404 NOT FOUND`             | Resource not found or not visible to caller                  |
| `409 CONFLICT`              | Stock conflict, duplicate slug/SKU, invalid state transition |
| `422 UNPROCESSABLE ENTITY`  | Valid JSON but field/business validation failed              |
| `429 TOO MANY REQUESTS`     | Rate limit exceeded                                          |
| `500 INTERNAL SERVER ERROR` | Unexpected server error                                      |
| `502/503`                   | External provider unavailable or temporarily failing         |

## 17. Security Requirements

- Protect admin endpoints with server-side role checks.
- Use Supabase SSR session/cookie handling correctly; do not trust client-only route guards.
- Apply rate limits to login-sensitive, checkout, payment, and webhook-adjacent endpoints as appropriate.
- Verify Razorpay webhook signatures against the raw body.
- Keep Razorpay, ImageKit, Shiprocket, and database secrets in server environment variables.
- Validate webhook event IDs and process events idempotently.
- Avoid logging passwords, auth tokens, full payment credentials, or unnecessary customer PII.
- Use safe error messages and request IDs for debugging.
- Configure CORS only if cross-origin API access is required; same-origin Next.js endpoints generally do not need permissive CORS.

## 18. Implementation Guidance for Coding Agents

- Inspect the existing repository and Prisma schema before changing files.
- Keep route handlers thin: parse/validate input, authenticate/authorize, call a service, and format the response.
- Put business logic in server-only service modules.
- Keep Prisma access server-only; never import database code into client components.
- Share Zod schemas where practical, but keep server validation authoritative.
- Add tests for authorization, validation, stock races, order totals, payment verification, webhook idempotency, cancellation, and status transitions.
- Implement in small steps; run lint, type-check, and tests after each meaningful change.
- Do not add wishlist, coupons, reviews, multi-vendor features, or microservices in Phase 1.
- If an endpoint or field conflicts with the existing schema, document the mismatch and update this contract deliberately rather than silently inventing a second source of truth.
