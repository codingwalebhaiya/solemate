# Shoe E-Commerce — Frontend Design System

> Theme: **Clean Sporty Minimal** (Nike / Shopify style)
> Rule: 90% white + black, 10% one accent color. More white space, big images, less text.

---

## 1. Colors

| Token                 | Hex       | Use                                                |
| --------------------- | --------- | -------------------------------------------------- |
| `--background`        | `#FFFFFF` | Page background                                    |
| `--surface`           | `#F6F6F6` | Product card image background, sections            |
| `--foreground`        | `#111111` | Headings, primary text, buttons                    |
| `--muted-foreground`  | `#707072` | Category, secondary text                           |
| `--border`            | `#E5E5E5` | Divider, input border, size button border          |
| `--accent`            | `#D4FF3F` | Offer badge, highlight only. Never for large areas |
| `--accent-foreground` | `#111111` | Text on accent                                     |
| `--destructive`       | `#D92D20` | Error, sold out, delete                            |
| `--success`           | `#067647` | Order placed, in stock                             |

**Never:** multiple bright colors, gradients, heavy shadows, dark theme in Phase 1.

Tailwind / shadcn CSS variables (`app/globals.css`):

```css
:root {
  --background: 0 0% 100%;
  --foreground: 0 0% 7%;
  --muted: 0 0% 96%;
  --muted-foreground: 240 2% 45%;
  --border: 0 0% 90%;
  --primary: 0 0% 7%;
  --primary-foreground: 0 0% 100%;
  --accent: 74 100% 62%;
  --accent-foreground: 0 0% 7%;
  --radius: 0.75rem;
}
```

---

## 2. Typography

- Headings: **Inter Tight**, weight 700-800, tight letter-spacing `-0.02em`
- Body: **Inter**, weight 400-500
- Load with `next/font/google`, `display: swap`

| Style   | Size / Line-height       | Weight  | Use                          |
| ------- | ------------------------ | ------- | ---------------------------- |
| Display | 48px / 1.05, mobile 36px | 800     | Hero title, uppercase        |
| H1      | 32px / 1.15              | 700     | Page title                   |
| H2      | 24px / 1.2               | 700     | Section title                |
| H3      | 18px / 1.3               | 600     | Card / form title            |
| Body    | 16px / 1.5               | 400     | Normal text                  |
| Small   | 14px / 1.45              | 400-500 | Product name, price, nav     |
| Caption | 12px / 1.4               | 500     | Category, badge, helper text |

Price: 16px, weight 600, color `#111111`. MRP strikethrough: 14px, `#707072`.

---

## 3. Spacing — 8px System Only

Allowed spacing: `4, 8, 12, 16, 24, 32, 48, 64, 96`
Never use random values like 13px, 27px, 35px.

- Page max width: `1280px`, centered
- Page side padding: `16px` mobile, `24px` tablet, `40px` desktop
- Section gap: `48px` mobile, `64px` desktop
- Card gap: `16px` mobile, `24px` desktop

Container class:

```tsx
<div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10">
```

---

## 4. Radius, Border, Shadow

- Product card / image: `rounded-xl` (12px)
- Input / select: `rounded-lg` (8px)
- Button / size selector / badge: `rounded-full`
- Border: `1px solid #E5E5E5` only where needed
- Shadow: none by default. Only dropdown, dialog, cart drawer: `shadow-lg`

---

## 5. Images — ImageKit

- Upload original: minimum `2000 x 2000px`, light grey / white background
- Every product image: **1:1 square**, same angle style, same background
- Store in DB only: `imageUrl` + `fileId`
- Transformations:
  - Thumbnail: `?tr=w-200,h-200,fo-auto`
  - Product card: `?tr=w-800,h-800,fo-auto`
  - Detail page: `?tr=w-1600,h-1600,fo-auto`
  - Hero banner: `?tr=w-1920,h-900,fo-auto`
- Format: auto WebP, quality `q-80`
- Always use `next/image` with `sizes` and fixed aspect ratio to avoid layout shift
- Card image container: `aspect-square bg-[#F6F6F6] rounded-xl overflow-hidden`

---

## 6. Layout

### Navbar (sticky)

- Top strip: black bg, white 12px text: "Free delivery on orders above Rs. 999"
- Height: `64px`, white bg, bottom border
- Left: Logo. Center (desktop): Men, Women, Running, Sneakers, Sale. Right: Search, User, Cart with count badge
- Mobile: hamburger left, logo center, search + cart right

### Homepage order

1. Hero: full-width image, big uppercase title, one black pill button
2. Category: 3 cards (Running / Sneakers / Sports), image + label below
3. Best Sellers: section title + product grid
4. Offer banner: accent or black background, one line + button
5. New Arrivals: product grid
6. Footer: light grey bg, 4 columns max, small text

### Product Grid

- Mobile: 2 columns, Tablet: 3 columns, Desktop: 4 columns

```tsx
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
```

### Product Card (only 4 things)

1. Square image on `#F6F6F6`, offer badge top-left if discount
2. Product name, 14px medium, max 2 lines
3. Category, 12px grey (e.g. Men's Running Shoes)
4. Price + MRP strikethrough

No rating, no long description, no multiple buttons on card.

### Product Detail Page

- Desktop: left 55% image gallery, right 45% details. Mobile: image top, details below
- Right side order: category, name (28px bold), price, size label + "Size guide", size pills, Add to Cart, Buy Now, delivery info
- Size pill: `48px` height, min-width `56px`, rounded-full, border. Selected: black bg, white text. Sold out: grey text, line-through, disabled
- Add to Cart: black pill, height `56px`, full width
- Buy Now: white pill, black border, height `56px`, full width
- Mobile: sticky bottom bar with price + Add to Cart

### Cart

- Drawer from right (shadcn Sheet), width `400px` desktop, full width mobile
- Item: 80x80 image, name, size, quantity +/- , price, remove
- Footer: subtotal, delivery note, Checkout black pill button

### Checkout

- Desktop: left form (contact, address), right order summary on `#F6F6F6`
- Mobile: summary collapsible on top, form below
- Payment options: Razorpay (UPI/Card) and COD as selectable cards
- All forms: React Hook Form + Zod, error text 12px red below field

### Admin

- Left sidebar `240px` desktop, top bar on mobile. White bg, border right
- Menu: Dashboard, Products, Orders, Homepage Settings
- Tables: shadcn Table, row height `56px`, small text, status badge pill
- Forms: max width `720px`, label 14px medium, input height `44px`
- Primary action button always top-right: "Add Product"

---

## 7. Components (shadcn/ui only)

Use: Button, Input, Label, Select, Sheet, Dialog, Table, Badge, Skeleton, Sonner (toast), Separator, RadioGroup, Textarea, DropdownMenu

- Icons: **Lucide React** only, size `20px` nav, `16px` inline, strokeWidth `1.8`
- Loading: Skeleton with same size as final card/image. Never spinner on full page
- Toast: Sonner, bottom-center mobile, bottom-right desktop
- Empty state: icon + one line text + one button. No big illustration

Button sizes:

- Primary large: `h-14 px-8 rounded-full text-base font-semibold`
- Primary normal: `h-11 px-6 rounded-full text-sm font-semibold`
- Secondary: white bg, black border, same size

---

## 8. Responsive Rules

- Mobile-first always. Design 375px first, then scale up
- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`
- Touch target minimum `44px` height
- No horizontal scroll anywhere
- Text never smaller than `12px`

---

## 9. Do / Don't

**Do:** white space, one accent color, square images, pill buttons, 8px spacing, skeleton loading

**Don't:** gradients, heavy shadows, 4-5 colors, random spacing, long text on card, different image ratios, dark theme, extra libraries for UI

---

## 10. Stack Reminder

Next.js + TypeScript + Tailwind CSS + shadcn/ui + TanStack Query (server data) + Zustand (cart) + React Hook Form + Zod (forms) + Supabase (Postgres, Auth) + Prisma + ImageKit (images) + Razorpay (payment) + Shiprocket (delivery, manual in Phase 1)

No monorepo, no Sanity, no tRPC, no wishlist/coupon/reviews.
