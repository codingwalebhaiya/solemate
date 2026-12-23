# Shoe E-Commerce — Database Design

## 1. Overview

This database supports a simple shoe e-commerce application with:

- Two roles: `USER` and `ADMIN`
- Product catalog with brands, categories, images, and size/color variants
- Variant-level inventory
- Customer addresses and orders
- Razorpay online payments and Cash on Delivery (COD)
- Manual Shiprocket shipment creation and AWB tracking

**Database:** PostgreSQL (Supabase)  
**ORM:** Prisma  
**Money:** Store INR amounts as integer paise  
**Scope:** Phase 1 only. No wishlist, coupons, or reviews.

---

## 2. Entity Relationship Overview

```mermaid
erDiagram
    PROFILE ||--o{ ADDRESS : owns
    PROFILE ||--o{ ORDER : places
    CATEGORY ||--o{ PRODUCT : contains
    PRODUCT ||--o{ PRODUCT_IMAGE : has
    PRODUCT ||--o{ PRODUCT_VARIANT : offers
    ORDER ||--|{ ORDER_ITEM : contains
    ORDER ||--o{ PAYMENT : has
    ORDER ||--o| SHIPMENT : has
    ORDER ||--o{ WEBHOOK_EVENT : processes

    PROFILE {
        uuid id PK
        string fullName
        string role
        string phone
    }

    CATEGORY {
        uuid id PK
        string name UK
        string slug UK
    }

    PRODUCT {
        uuid id PK
        string name
        string slug UK
        string brand
        string description
        int price
        uuid categoryId FK
        boolean isActive
    }

    PRODUCT_IMAGE {
        uuid id PK
        uuid productId FK
        string url
        string fileId
        string alt
        int position
    }

    PRODUCT_VARIANT {
        uuid id PK
        uuid productId FK
        string size
        string color
        string sku UK
        int stock
        boolean isActive
    }

    ADDRESS {
        uuid id PK
        uuid userId FK
        string fullName
        string phone
        string addressLine1
        string addressLine2
        string city
        string state
        string postalCode
        string country
    }

    ORDER {
        uuid id PK
        uuid userId FK
        string status
        string paymentMethod
        int subtotal
        int shippingFee
        int total
        json addressSnapshot
    }

    ORDER_ITEM {
        uuid id PK
        uuid orderId FK
        uuid productId
        uuid variantId
        string productName
        string brand
        string sku
        string size
        string color
        int unitPrice
        int quantity
        int lineTotal
    }

    PAYMENT {
        uuid id PK
        uuid orderId FK
        string provider
        string status
        string razorpayOrderId UK
        string razorpayPaymentId UK
        int amount
    }

    SHIPMENT {
        uuid id PK
        uuid orderId FK
        string courierName
        string awbNumber
        string trackingUrl
        string status
    }

    WEBHOOK_EVENT {
        uuid id PK
        string providerEventId UK
        string eventType
        string processingStatus
    }
```

---

## 3. Tables

### 3.1 Profile

Stores application-specific user information linked to Supabase Auth.

| Column      | Type     | Rules                             | Description         |
| ----------- | -------- | --------------------------------- | ------------------- |
| `id`        | UUID     | PK; same ID as Supabase Auth user | User identifier     |
| `fullName`  | String   | Required                          | Customer/admin name |
| `role`      | Enum     | `USER` default                    | `USER` or `ADMIN`   |
| `phone`     | String   | Optional                          | Contact number      |
| `createdAt` | DateTime | Default now                       | Creation time       |
| `updatedAt` | DateTime | Auto update                       | Last update         |

Rules:

- New accounts default to `USER`.
- Role changes must be performed through a trusted admin/server process.
- Never allow a user to set their own role through profile update APIs.

### 3.2 Category

| Column      | Type     | Rules       | Description             |
| ----------- | -------- | ----------- | ----------------------- |
| `id`        | UUID     | PK          | Category ID             |
| `name`      | String   | Unique      | Display name            |
| `slug`      | String   | Unique      | URL-friendly identifier |
| `createdAt` | DateTime | Default now | Creation time           |

Example categories: Running, Casual, Sports, Formal, Sneakers.

### 3.3 Product

Product-level details shared across shoe variants.

| Column        | Type     | Rules           | Description         |
| ------------- | -------- | --------------- | ------------------- |
| `id`          | UUID     | PK              | Product ID          |
| `name`        | String   | Required        | Shoe/product name   |
| `slug`        | String   | Unique          | Product URL         |
| `brand`       | String   | Required        | Brand name          |
| `description` | String   | Required        | Product description |
| `price`       | Int      | Positive; paise | Base selling price  |
| `categoryId`  | UUID     | FK to Category  | Category            |
| `isActive`    | Boolean  | Default true    | Store visibility    |
| `createdAt`   | DateTime | Default now     | Creation time       |
| `updatedAt`   | DateTime | Auto update     | Last update         |

Example brands: Adidas, Puma, Nike, Campus, Red Tape, Sparx.

Phase 1 decision:

- Store brand as a `String` directly in Product.
- Do not create a separate Brand table initially.
- Validate/normalize brand names in the admin product form and API.
- Support brand display and filtering in the storefront.

### 3.4 ProductImage

Stores ImageKit metadata only; the image binary is stored by ImageKit.

| Column      | Type     | Rules         | Description              |
| ----------- | -------- | ------------- | ------------------------ |
| `id`        | UUID     | PK            | Image record ID          |
| `productId` | UUID     | FK to Product | Parent product           |
| `url`       | String   | Required      | ImageKit URL             |
| `fileId`    | String   | Required      | ImageKit file identifier |
| `alt`       | String   | Optional      | Accessibility text       |
| `position`  | Int      | Default 0     | Gallery ordering         |
| `createdAt` | DateTime | Default now   | Creation time            |

Rules:

- Store only URL and ImageKit `fileId`, plus required app metadata.
- Use ImageKit URL transformations for thumbnail, product-card, and detail image sizes.
- Delete the ImageKit file by `fileId` when removing an image.
- Handle ImageKit deletion failures safely and make cleanup retryable.

### 3.5 ProductVariant

Stock and SKU are managed per size/color variant.

| Column      | Type     | Rules         | Description          |
| ----------- | -------- | ------------- | -------------------- |
| `id`        | UUID     | PK            | Variant ID           |
| `productId` | UUID     | FK to Product | Parent product       |
| `size`      | String   | Required      | Shoe size            |
| `color`     | String   | Required      | Variant color        |
| `sku`       | String   | Unique        | Stock keeping unit   |
| `stock`     | Int      | Minimum 0     | Available stock      |
| `isActive`  | Boolean  | Default true  | Variant availability |
| `createdAt` | DateTime | Default now   | Creation time        |
| `updatedAt` | DateTime | Auto update   | Last update          |

Constraints:

- Unique combination of `(productId, size, color)`.
- SKU must be unique.
- Stock cannot be negative.
- Check stock atomically during checkout.

### 3.6 Address

Stores saved customer delivery addresses.

| Column         | Type     | Rules         | Description        |
| -------------- | -------- | ------------- | ------------------ |
| `id`           | UUID     | PK            | Address ID         |
| `userId`       | UUID     | FK to Profile | Owner              |
| `fullName`     | String   | Required      | Recipient          |
| `phone`        | String   | Required      | Contact number     |
| `addressLine1` | String   | Required      | Main address       |
| `addressLine2` | String   | Optional      | Additional address |
| `city`         | String   | Required      | City               |
| `state`        | String   | Required      | State              |
| `postalCode`   | String   | Required      | PIN code           |
| `country`      | String   | Required      | Country            |
| `createdAt`    | DateTime | Default now   | Creation time      |
| `updatedAt`    | DateTime | Auto update   | Last update        |

Orders must also keep an address snapshot so later address edits do not change previous orders.

### 3.7 Order

Represents a customer purchase.

| Column            | Type     | Rules           | Description                    |
| ----------------- | -------- | --------------- | ------------------------------ |
| `id`              | UUID     | PK              | Internal order ID              |
| `userId`          | UUID     | FK to Profile   | Customer                       |
| `status`          | Enum     | Default pending | Order lifecycle                |
| `paymentMethod`   | Enum     | Required        | Razorpay or COD                |
| `subtotal`        | Int      | Paise           | Items subtotal                 |
| `shippingFee`     | Int      | Paise           | Delivery charge                |
| `total`           | Int      | Paise           | Final total                    |
| `addressSnapshot` | JSON     | Required        | Delivery details at order time |
| `createdAt`       | DateTime | Default now     | Order creation                 |
| `updatedAt`       | DateTime | Auto update     | Last update                    |

Suggested order states:

- `PENDING_PAYMENT`
- `PAID`
- `CONFIRMED`
- `SHIPPED`
- `DELIVERED`
- `CANCELLED`
- `PAYMENT_FAILED`

Rules:

- The server calculates totals from database data.
- Users can only read their own orders.
- Admins can view and manage all orders.
- Enforce valid state transitions in business logic.

### 3.8 OrderItem

Stores a snapshot of each purchased product variant.

| Column        | Type   | Rules       | Description           |
| ------------- | ------ | ----------- | --------------------- |
| `id`          | UUID   | PK          | Order item ID         |
| `orderId`     | UUID   | FK to Order | Parent order          |
| `productId`   | UUID   | Reference   | Original product      |
| `variantId`   | UUID   | Reference   | Original variant      |
| `productName` | String | Required    | Purchase-time name    |
| `brand`       | String | Required    | Purchase-time brand   |
| `sku`         | String | Required    | Purchase-time SKU     |
| `size`        | String | Required    | Purchased size        |
| `color`       | String | Required    | Purchased color       |
| `unitPrice`   | Int    | Paise       | Price at purchase     |
| `quantity`    | Int    | Positive    | Quantity purchased    |
| `lineTotal`   | Int    | Paise       | Unit price × quantity |

Rules:

- Snapshot fields preserve historical order information.
- Do not rely on the current product price or name to render old orders.
- Product/variant references should not cause historical order items to disappear if a product is deactivated.

### 3.9 Payment

Tracks Razorpay payment attempts and COD payment state.

| Column              | Type        | Rules               | Description                |
| ------------------- | ----------- | ------------------- | -------------------------- |
| `id`                | UUID        | PK                  | Payment record ID          |
| `orderId`           | UUID        | FK to Order         | Related order              |
| `provider`          | String/Enum | Required            | Razorpay or COD            |
| `status`            | Enum        | Required            | Payment state              |
| `amount`            | Int         | Paise               | Expected amount            |
| `razorpayOrderId`   | String      | Unique when present | Razorpay order reference   |
| `razorpayPaymentId` | String      | Unique when present | Razorpay payment reference |
| `createdAt`         | DateTime    | Default now         | Creation                   |
| `updatedAt`         | DateTime    | Auto update         | Last update                |

Suggested payment states:

- `PENDING`
- `AUTHORIZED`
- `CAPTURED`
- `FAILED`
- `REFUNDED`

Rules:

- Verify payment signatures on the server.
- Never trust frontend success alone.
- Record attempts so failures/retries can be handled.
- Use idempotent payment updates.

### 3.10 Shipment

Phase 1 uses manual Shiprocket shipment creation.

| Column        | Type        | Rules                  | Description     |
| ------------- | ----------- | ---------------------- | --------------- |
| `id`          | UUID        | PK                     | Shipment ID     |
| `orderId`     | UUID        | Unique FK to Order     | Related order   |
| `courierName` | String      | Optional until shipped | Courier         |
| `awbNumber`   | String      | Optional until shipped | Tracking number |
| `trackingUrl` | String      | Optional               | Tracking link   |
| `status`      | String/Enum | Default pending        | Shipment state  |
| `shippedAt`   | DateTime    | Optional               | Dispatch time   |
| `deliveredAt` | DateTime    | Optional               | Delivery time   |
| `createdAt`   | DateTime    | Default now            | Creation        |
| `updatedAt`   | DateTime    | Auto update            | Last update     |

Rules:

- Admin manually creates the shipment in Shiprocket.
- Admin enters courier and AWB in the admin panel.
- Mark the order shipped only after shipment information is saved.
- Do not display fake real-time tracking.

### 3.11 WebhookEvent

Stores processed payment webhook events to prevent duplicate processing.

| Column             | Type        | Rules       | Description               |
| ------------------ | ----------- | ----------- | ------------------------- |
| `id`               | UUID        | PK          | Internal event ID         |
| `providerEventId`  | String      | Unique      | Provider event identifier |
| `eventType`        | String      | Required    | Event type                |
| `processingStatus` | String/Enum | Required    | Processing state          |
| `receivedAt`       | DateTime    | Default now | Receipt time              |
| `processedAt`      | DateTime    | Optional    | Completion time           |

Rules:

- Verify webhook signature before processing.
- Store unique provider event IDs.
- Handle duplicate events idempotently.
- Use a transaction when recording the event and updating payment/order state.

---

## 4. Indexes and Constraints

Add indexes for common queries:

- `Product.slug` unique
- `Product.categoryId`
- `Product.brand`
- `Product.isActive`
- `ProductVariant.productId`
- `ProductVariant.sku` unique
- `ProductVariant(productId, size, color)` unique
- `Order.userId`
- `Order.status`
- `Order.createdAt`
- `OrderItem.orderId`
- `Payment.orderId`
- `Payment.razorpayOrderId` unique when present
- `Payment.razorpayPaymentId` unique when present
- `Shipment.orderId` unique
- `Shipment.awbNumber`
- `WebhookEvent.providerEventId` unique

Use database constraints for data integrity wherever possible. Validate business rules in server code as well.

---

## 5. Inventory and Checkout Notes

Checkout must:

1. Authenticate the customer.
2. Validate the cart request with Zod.
3. Fetch product and variant data from PostgreSQL.
4. Confirm products/variants are active.
5. Confirm sufficient stock.
6. Recalculate prices, subtotal, shipping, and total on the server.
7. Reserve or decrement inventory atomically according to the chosen payment flow.
8. Create the order and order items in a database transaction.
9. Initiate Razorpay payment for online orders.
10. Confirm the order only after verified payment, or according to COD rules.

Define pending-payment expiry and stock-release behavior before production launch.

---

## 6. Prisma Implementation Notes

- Use Prisma models and migrations as the source of database schema changes.
- Map table names if using snake_case PostgreSQL tables.
- Keep Supabase Auth user IDs as UUIDs in Profile.
- Configure Prisma for Supabase's connection pooling/serverless environment.
- Do not store ImageKit binaries in PostgreSQL.
- Do not store Razorpay secrets in database rows.
- Keep credentials and secrets in environment variables.
- Add tests for checkout transactions, stock concurrency, payment verification, and order-state transitions.

This document is a Phase 1 database reference, not a finished Prisma schema. Confirm field naming, enum values, delete behavior, and migration strategy against the existing codebase before implementation.
"""
