# AUTH DESIGN

## 1. Overview

This document defines the authentication and authorization architecture for the Shoe E-commerce Application.

The application uses Supabase Authentication for identity management and PostgreSQL for user profile and role management.

### Technology Stack

| Technology          | Responsibility                                       |
| ------------------- | ---------------------------------------------------- |
| Next.js App Router  | Frontend and server-side authentication              |
| Supabase Auth       | Registration, login, logout, session management      |
| Supabase PostgreSQL | User profiles and role management                    |
| Supabase SSR        | Server-side authentication and cookie-based sessions |
| TanStack Query      | Client-side server-state management                  |
| Zod                 | Input validation                                     |
| React Hook Form     | Authentication forms                                 |
| shadcn/ui           | Authentication UI components                         |

---

## 2. Authentication Strategy

The application uses Supabase Auth with email and password authentication.

### Supported Authentication Methods

| Method                          | Status             |
| ------------------------------- | ------------------ |
| Email and Password Registration | Supported          |
| Email and Password Login        | Supported          |
| Logout                          | Supported          |
| Forgot Password                 | Supported          |
| Reset Password                  | Supported          |
| Google OAuth                    | Future Enhancement |
| Phone OTP                       | Not Supported      |
| Email Verification              | Disabled           |
| Guest Checkout                  | Future Enhancement |

### Authentication Provider

Supabase Auth handles:

- User identity creation.
- Password hashing and verification.
- Access token generation.
- Refresh token management.
- Session management.
- Password recovery.

The application must never store plaintext passwords or implement its own password hashing system.

### Supabase Configuration

Disable email confirmation:

1. Open Supabase Dashboard.
2. Navigate to Authentication.
3. Open Sign In / Providers.
4. Select Email.
5. Disable Confirm email.
6. Save configuration.

**Expected behavior:** New users can authenticate immediately after successful registration without clicking an email verification link.

---

## 3. User Roles and Permissions

The application supports two primary roles.

| Role     | Description                                                     |
| -------- | --------------------------------------------------------------- |
| CUSTOMER | Can browse products, manage their profile, and place orders.    |
| ADMIN    | Can manage products, brands, categories, orders, and inventory. |

### Customer Permissions

- Browse products and categories.
- View product details.
- Manage personal profile.
- Add products to cart.
- Manage shipping addresses.
- Place orders.
- View order history.
- Cancel eligible orders.
- Submit product reviews (if enabled).

### Admin Permissions

- Access admin dashboard.
- Create, update, and delete products.
- Manage brands and categories.
- Upload product images.
- Manage inventory.
- View and manage customer orders.
- Update order statuses.
- View customer information required for order management.

### Role Assignment Rules

1. Every newly registered user receives the CUSTOMER role.
2. Users cannot select their role during registration.
3. Users cannot change their own role.
4. Only an authorized administrative process can promote a user to ADMIN.
5. Admin authorization must be checked on the server.

Never trust a role sent from the frontend.

---

## 4. Authentication Architecture

### High-Level Flow

```text
              CUSTOMER
                  |
                  v
            Next.js Frontend
                  |
                  v
             Supabase Auth
                  |
                  v
           Validate Credentials
                  |
                  v
           Create User Account
                  |
                  v
          Create Profile Record
                  |
                  v
           Generate Session
                  |
                  v
          Secure HTTP Cookies
                  |
                  v
            Next.js Server
                  |
                  v
          Verify User Session
                  |
                  v
          Check User Permissions
                  |
             +----+----+
             |         |
             v         v
          CUSTOMER   ADMIN
             |         |
             v         v
         Storefront  Dashboard
```

### Authentication Components

The application uses two Supabase clients.

**1. Browser Client**

Responsible for authentication interactions initiated by the browser.

- Registration.
- Login.
- Logout.
- Password recovery.

**2. Server Client**

Responsible for server-side operations.

- Reading the current user.
- Validating authenticated requests.
- Fetching the current user's profile.
- Checking user permissions.
- Protecting server-rendered pages.

Use `@supabase/ssr` to configure Supabase clients for Next.js.

Never expose the Supabase service-role key to the browser.

---

## 5. Database Design

Authentication identity is maintained by Supabase Auth.

Application-specific user information is maintained in the `profiles` table.

### Profiles Table

| Column     | Type         | Constraints                            |
| ---------- | ------------ | -------------------------------------- |
| id         | UUID         | Primary Key, References auth.users(id) |
| full_name  | VARCHAR(100) | NOT NULL                               |
| email      | VARCHAR(255) | NOT NULL                               |
| phone      | VARCHAR(20)  | NULL                                   |
| avatar_url | TEXT         | NULL                                   |
| role       | ENUM         | CUSTOMER / ADMIN                       |
| created_at | TIMESTAMPTZ  | DEFAULT NOW()                          |
| updated_at | TIMESTAMPTZ  | DEFAULT NOW()                          |

### SQL Schema

```sql
CREATE TYPE public.user_role AS ENUM (
  'CUSTOMER',
  'ADMIN'
);

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id)
    ON DELETE CASCADE,

  full_name VARCHAR(100) NOT NULL,

  email VARCHAR(255) NOT NULL,

  phone VARCHAR(20),

  avatar_url TEXT,

  role public.user_role NOT NULL DEFAULT 'CUSTOMER',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_role
ON public.profiles(role);
```

### Profile Creation

A database trigger creates the profile when a new Supabase Auth user is registered.

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    role
  )
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
      'Customer'
    ),
    NEW.email,
    'CUSTOMER'
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();
```

**Security rules:**

- Always assign CUSTOMER in the database trigger.
- Never read the role from user-controlled metadata.
- Avoid duplicate profile creation from application code.
- Handle profile creation failures appropriately.

---

## 6. Row Level Security (RLS)

Enable Row Level Security on the profiles table.

```sql
ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;
```

### Read Own Profile

```sql
CREATE POLICY "Users can read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) = id
);
```

### Update Own Profile

```sql
CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (
  (SELECT auth.uid()) = id
)
WITH CHECK (
  (SELECT auth.uid()) = id
);
```

The UPDATE policy alone does not prevent customers from changing their role.

Use restricted column-level UPDATE grants or a secure database function so customers can update only permitted fields:

- full_name
- phone
- avatar_url

Never allow customers to modify:

- id
- role

Do not grant anonymous users access to profiles.

---

## 7. Registration Flow

### Endpoint

```http
POST /api/auth/register
```

### Request Body

```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "StrongPassword123!"
}
```

### Registration Process

```text
User
 |
 v
Registration Form
 |
 v
Client-side Zod Validation
 |
 v
POST /api/auth/register
 |
 v
Server-side Zod Validation
 |
 v
Supabase Auth signUp()
 |
 v
Create auth.users Record
 |
 v
Database Trigger
 |
 v
Create profiles Record
 |
 v
Generate Authentication Session
 |
 v
Set Session Cookies
 |
 v
Return Success Response
 |
 v
Redirect to Storefront
```

### Registration Business Rules

- Full name is required.
- Email must be valid.
- Password must meet the configured password policy.
- Duplicate registrations must be handled.
- Role is always CUSTOMER.
- Email verification is disabled.
- User can access the application immediately after registration.
- No verification email is sent.

### Supabase Registration Example

```typescript
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: {
      full_name: fullName,
    },
  },
});

if (error) {
  throw error;
}

if (!data.session || !data.user) {
  throw new Error("Registration session was not created");
}
```

The registration handler must use a cookie-aware Supabase client so the returned session is persisted correctly.

---

## 8. Login Flow

### Endpoint

```http
POST /api/auth/login
```

### Request Body

```json
{
  "email": "john@example.com",
  "password": "StrongPassword123!"
}
```

### Login Process

```text
User
 |
 v
Login Form
 |
 v
Client-side Validation
 |
 v
POST /api/auth/login
 |
 v
Server-side Validation
 |
 v
Supabase Auth signInWithPassword()
 |
 v
Verify Authentication Result
 |
 v
Create / Update Session Cookies
 |
 v
Redirect to Storefront
```

### Business Rules

- Invalid credentials return a generic authentication error.
- No email verification check is required.
- Session cookies must be configured securely.
- Admin users must pass server-side role verification.
- Never return passwords or tokens in API response bodies.

### Supabase Login Example

```typescript
const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password,
});

if (error) {
  throw error;
}

if (!data.user || !data.session) {
  throw new Error("Authentication failed");
}
```

---

## 9. Logout Flow

### Endpoint

```http
POST /api/auth/logout
```

### Process

1. User clicks Logout.
2. Application calls Supabase `signOut()`.
3. Supabase session is invalidated.
4. Session cookies are cleared or updated.
5. User is redirected to the storefront or login page.

Logout must use the configured Supabase SSR authentication flow.

---

## 10. Session Management

Supabase Auth manages authentication sessions.

### Session Strategy

- Use cookie-based sessions through `@supabase/ssr`.
- Use HTTP-only cookies where supported by the SSR integration.
- Set Secure in production.
- Use an appropriate SameSite policy.
- Refresh sessions using the supported Supabase SSR Proxy pattern.
- Never manually store access tokens in localStorage.
- Never expose refresh tokens to application JavaScript.

### Session Validation

Every protected server-side request must validate the current user.

```typescript
const {
  data: { user },
  error,
} = await supabase.auth.getUser();

if (error || !user) {
  throw new Error("UNAUTHORIZED");
}
```

Use verified user identity for authorization decisions.

---

## 11. Protected Routes

### Customer Routes

| Route              | Access           |
| ------------------ | ---------------- |
| /account           | CUSTOMER         |
| /account/profile   | CUSTOMER         |
| /account/orders    | CUSTOMER         |
| /account/addresses | CUSTOMER         |
| /checkout          | CUSTOMER         |
| /login             | Public           |
| /register          | Public           |
| /forgot-password   | Public           |
| /reset-password    | Recovery session |

### Admin Routes

| Route               | Access |
| ------------------- | ------ |
| /admin              | ADMIN  |
| /admin/products     | ADMIN  |
| /admin/products/new | ADMIN  |
| /admin/categories   | ADMIN  |
| /admin/brands       | ADMIN  |
| /admin/orders       | ADMIN  |
| /admin/inventory    | ADMIN  |

### Route Protection Rules

1. Public routes are accessible without authentication.
2. Customer routes require a valid authenticated session.
3. Admin routes require ADMIN authorization.
4. Unauthenticated users are redirected to login.
5. Customers accessing admin routes receive a 403 response or are redirected to an unauthorized page.
6. Authenticated users visiting login or registration pages can be redirected to the storefront.

Proxy checks are for navigation convenience, not the security boundary.

Every sensitive Server Action, Route Handler, and database operation must independently verify authentication and authorization.

---

## 12. Authorization Architecture

Authentication answers:

"Who is the user?"

Authorization answers:

"What is this user allowed to do?"

### Admin Authorization

```typescript
async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("UNAUTHORIZED");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }

  return { user, profile };
}
```

Example:

```typescript
export async function createProduct(input: CreateProductInput) {
  await requireAdmin();

  // Validate input.
  // Create product in database.
}
```

Do not rely on hiding admin navigation links in the frontend.

---

## 13. Password Recovery Flow

Email verification is disabled, but password recovery remains enabled.

### Request Password Reset

```http
POST /api/auth/forgot-password
```

Request:

```json
{
  "email": "john@example.com"
}
```

Process:

1. User enters their registered email.
2. Application calls Supabase `resetPasswordForEmail()`.
3. Supabase sends a password recovery email.
4. User opens the recovery link.
5. Application exchanges and validates the recovery session.
6. User enters a new password.
7. Application calls Supabase `updateUser()`.

### Reset Password

```http
POST /api/auth/reset-password
```

Request:

```json
{
  "password": "NewStrongPassword123!"
}
```

Password changes require a valid recovery session.

Never allow password changes using only an email address.

---

## 14. Frontend Authentication Structure

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   ├── forgot-password/
│   │   │   └── page.tsx
│   │   └── reset-password/
│   │       └── page.tsx
│   │
│   ├── auth/
│   │   └── callback/
│   │       └── route.ts
│   │
│   └── api/
│       └── auth/
│           ├── register/
│           │   └── route.ts
│           ├── login/
│           │   └── route.ts
│           ├── logout/
│           │   └── route.ts
│           └── me/
│               └── route.ts
│
├── components/
│   └── auth/
│       ├── login-form.tsx
│       ├── register-form.tsx
│       ├── forgot-password-form.tsx
│       └── reset-password-form.tsx
│
├── lib/
│   └── supabase/
│       ├── client.ts
│       ├── server.ts
│       └── proxy.ts
│
├── features/
│   └── auth/
│       ├── api/
│       ├── hooks/
│       ├── schemas/
│       └── types/
│
└── proxy.ts
```

The callback route is used for password recovery and future OAuth flows, not email verification.

---

## 15. Security Requirements

### Password Security

- Passwords are managed by Supabase Auth.
- Never store plaintext passwords.
- Never log passwords.
- Enforce a suitable password policy.
- Enable breached-password protection if available on the selected Supabase plan.

### Session Security

- Use secure cookie-based sessions.
- Enable HTTPS in production.
- Protect sensitive operations against CSRF where applicable.
- Never expose refresh tokens.
- Validate sessions server-side.

### Authorization Security

- Never trust frontend role values.
- Never accept role assignments during registration.
- Check ADMIN permissions on the server.
- Protect sensitive database operations with RLS.
- Keep service-role keys server-only.

### API Security

- Validate incoming requests with Zod.
- Apply rate limiting to authentication endpoints.
- Use generic authentication errors.
- Avoid logging credentials or tokens.
- Apply appropriate CORS and origin restrictions where applicable.

### Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

SUPABASE_SERVICE_ROLE_KEY=
```

The service-role key must never use the `NEXT_PUBLIC_` prefix.

Use the service-role key only for trusted server-side administrative operations when necessary. Prefer authenticated clients and RLS for normal application operations.

---

## 16. Authentication Testing Strategy

### Registration Tests

- Register with valid information.
- Reject invalid email.
- Reject weak passwords.
- Reject missing required fields.
- Verify every new profile gets CUSTOMER role.
- Verify duplicate email handling.
- Verify profile creation trigger.
- Verify immediate session creation.
- Verify no verification email is required.

### Login Tests

- Login with valid credentials.
- Reject invalid credentials.
- Handle missing credentials.
- Verify session cookie behavior.

### Logout Tests

- Successfully log out.
- Verify old sessions cannot access protected routes.
- Verify logout works when the session has expired.

### Authorization Tests

- Unauthenticated users cannot access customer routes.
- Unauthenticated users cannot access admin routes.
- Customers cannot access admin functionality.
- Customers cannot promote themselves to ADMIN.
- Admins can access admin functionality.
- Direct API requests cannot bypass authorization.

### Password Recovery Tests

- Request password reset.
- Verify recovery email delivery.
- Reject invalid recovery sessions.
- Successfully update password.
- Verify the old password no longer works.

### RLS Tests

- User A cannot read User B's profile.
- User A cannot update User B's profile.
- Customers cannot change their own role.
- Anonymous users cannot access profiles.
- Client metadata cannot grant ADMIN privileges.

---

## 17. Future Enhancements

Not included in the initial implementation:

- Google OAuth.
- Two-factor authentication.
- Phone OTP authentication.
- Guest checkout.
- Account deletion workflow.
- Login activity tracking.
- Device and session management.
- Advanced fraud detection.

---

## 18. Final Architecture Decisions

| Decision                | Selected Approach       |
| ----------------------- | ----------------------- |
| Authentication Provider | Supabase Auth           |
| Authentication Method   | Email + Password        |
| Email Verification      | Disabled                |
| Session Management      | Supabase SSR + Cookies  |
| User Profile Storage    | PostgreSQL              |
| Role Management         | Database ENUM           |
| Default Role            | CUSTOMER                |
| Admin Role              | ADMIN                   |
| Authorization           | Server-side role checks |
| Database Security       | PostgreSQL RLS          |
| Input Validation        | Zod                     |
| Password Recovery       | Supabase Auth           |
| OAuth                   | Future Enhancement      |

### Core Security Principle

**Authentication must be verified on the server, authorization must be enforced on the server, and database access must be protected by Row Level Security.**

Email verification is intentionally disabled for the initial release. Account access is granted immediately after successful registration.
