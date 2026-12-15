---
title: [Technical Design] Login
---

# [Technical Design] Login

| Field | Value |
|-------|-------|
| Status | Draft for review |
| Date | 2026-12-01 |
| Scope | `fl-web-app` login + password reset; `fl-backend-app` public signin / forgot / reset |
| Related logical design | [[Logical Design] Login / Forgot / Reset](logical) |
| Related decision plan | [[Decision Plan] Login / Forgot / Reset](decision) |
| Backend verified | yes — `SigninController`, validators/DTOs/errors; `ForgotPasswordController`; `ResetPasswordController`; `PasswordResetService` |

## Introduction

We document the as-is member authentication entry for the Function & Longevity web app: email/password sign-in, forgot-password, and set-new-password. Admin sign-in (`POST /public/admin/signin`) is out of scope.

The module is responsible for issuing a JWT to the SPA, persisting a slim session user in `localStorage`, applying `preferredLanguage`, and recovering access via password-reset tokens. Product behavior is described in the Logical Design.

In this technical design, “member sign-in” means `POST /public/signin` for non-admin users.

## Module / service placement

Options considered:

- keep auth orchestration in the SPA (`AuthContext` + `authService`) talking to public user endpoints in `fl-backend-app`,
- introduce a dedicated auth BFF / microservice.

We stay with the existing placement: React owns UI/session storage; Spring `user` module owns credential validation, JWT issuance (`JwtTokenUtil` inside `SigninService`), and password-reset lifecycle (`PasswordResetService`). No new microservice is required for this surface. The drawback is that FE must map a rich BE error model; today several codes collapse into English status-based fallbacks.

## Baseline / data model

Session (browser):

- `localStorage.auth_token` — JWT string,
- `localStorage.user` — slim JSON `{ id, email, name }` only (full `UserProfileDto` is returned but not fully persisted).

Backend (existing):

- user account (email, password hash, status ACTIVE / INACTIVE / SUSPENDED / …, preferred language, profile fields),
- password-reset token lifecycle owned by `PasswordResetService` (issue on forgot, consume on reset).

Currency / profile address fields are irrelevant to login success path beyond language application.

There is no separate “session” table documented for this SPA flow — authenticity is the JWT on subsequent API calls via `apiClient` Bearer header. `Accept-Language` is sent on API calls including sign-in.

## Related module changes (as-is touchpoints)

### fl-web-app

| Area | Path | Role |
|------|------|------|
| Routes | `App.tsx` `/login`, `/reset-password` | Public pages + marketing `Header` |
| Page | `LoginPage.tsx`, `ResetPasswordPage.tsx` | Shell, modal, toasts |
| UI | `LoginForm.tsx`, `ResetPasswordModal.tsx` | Controls |
| Hook / schema | `useLoginForm.ts`, `loginSchema.ts` | RHF + Zod |
| Session | `AuthContext.tsx`, `authService.ts` | login/logout, storage, HTTP |
| Types | `src/types/api.ts` | Signin DTOs |

### fl-backend-app

| Area | Symbol | Role |
|------|---------|------|
| Sign-in | `SigninController`, `SigninService`, `SigninValidator`, `SigninRequestValidator` | `POST /public/signin` |
| DTOs / errors | `SignInRequestDto`, `SignInResponseDto`, `UserProfileDto`, `SigninErrorCode`, `SigninErrorDto` | Contract |
| Forgot | `ForgotPasswordController` | `POST /public/forgot-password` |
| Reset | `ResetPasswordController`, `PasswordResetService` | `POST /public/reset-password` |

Protected app routes use `ProtectedRoute`; API 401 elsewhere dispatches `auth:unauthorized`, which clears session and forces `/login`.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Guest: no token or cleared
  Guest --> Authenticating: submit sign-in
  Authenticating --> Authenticated: 200 token+user
  Authenticating --> Guest: 4xx or network
  Authenticated --> Guest: logout or unauthorized
  Guest --> ResetRequested: forgot-password 200
  ResetRequested --> PasswordSet: reset-password 200
  PasswordSet --> Guest: back to login
```

Account statuses that block sign-in (BE): inactive and suspended return `403` with distinct error codes. Unknown user returns `404`; bad password returns `401`.

## Sign-in

### Objective

A guest must obtain a JWT and enough profile data to enter the authenticated app in one request. A second frontend round-trip must not be required to establish the session. Already-authenticated visits to `/login` must bounce to `/` without calling sign-in again.

### Solution

Frontend initializes from `LoginPage` → `useLoginForm` → `AuthContext.login` → `authService.login`.

Client validation (Zod) before HTTP:

- email required + email format,
- password required + min length 8,
- **gap:** login schema does not enforce max 50 (BE `@Size(8..50)`).

Request:

```http
POST /public/signin
```

```json
{
  "email": "user@example.com",
  "password": "secret123"
}
```

**BE sources:** `SigninController#signin`, `SignInRequestDto` (`@NotBlank` / `@Email` / `@Size(8..50)`), `SigninRequestValidator`, `SigninValidator`, `SigninService`, `SigninErrorDto`.

Validations and HTTP errors (member path):

| Condition | errorCode | HTTP |
|-----------|-----------|------|
| Email blank | `EMAIL_REQUIRED` | 400 |
| Email format | `EMAIL_INVALID` | 400 |
| Password blank | `PASSWORD_REQUIRED` | 400 |
| Password length | `PASSWORD_INVALID_LENGTH` | 400 |
| Generic validation | `VALIDATION_FAILED` | 400 |
| Wrong password | `INVALID_CREDENTIALS` | 401 |
| Unknown email | `USER_NOT_FOUND` | 404 |
| Inactive | `USER_ACCOUNT_INACTIVE` | 403 |
| Suspended | `USER_ACCOUNT_SUSPENDED` | 403 |
| Insufficient role | `INSUFFICIENT_ROLE` | 403 (emitted on admin sign-in; not by member SigninValidator) |

Success `200`:

```json
{
  "token": "<jwt>",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "preferredName": "…",
    "firstName": "…",
    "lastName": "…",
    "preferredLanguage": "EN",
    "phoneNumber": "…",
    "dateOfBirth": "…",
    "sex": "…",
    "status": "ACTIVE",
    "userRole": "…",
    "address": {}
  }
}
```

Frontend persists `token` → `auth_token`, and only `id` / `email` / derived `name` into `user`. It applies `preferredLanguage` when present, then `navigate("/", { replace: true })`. Extra profile fields are typed but not stored in the slim session object.

FE error mapping today prefers BE `message` (English) or status-based English fallbacks (“Invalid email or password”, “User not found”, “Account is inactive or suspended”, “Network error…”, “Invalid response from server”), then toasts via `useLoginForm`. PL UI therefore often shows EN strings. Post-login navigation is always `/` (no allowlisted `?redirect=`).

```mermaid
sequenceDiagram
  participant U as User
  participant LF as FE useLoginForm
  participant AC as FE AuthContext
  participant AS as FE authService
  participant API as BE SigninController
  U->>LF: submit
  LF->>AC: login(credentials)
  AC->>AS: login()
  AS->>API: POST /public/signin
  alt 4xx
    API-->>AS: SigninErrorDto
    AS-->>LF: success false
    LF-->>U: toast
  else 200
    API-->>AS: token + user
    AS-->>AC: store session
    LF-->>U: navigate /
  end
```

## Password reset — request email

### Objective

A guest can request a reset email without revealing whether the address is registered (success path). Abuse is limited by resend throttling.

### Solution

```http
POST /public/forgot-password
```

```json
{
  "email": "user@example.com"
}
```

**BE:** `ForgotPasswordController#forgotPassword` + `PasswordResetService`.  
**FE:** `ResetPasswordModal` → `authService.forgotPassword`.

- Success: **200 empty body** (anti-enumeration for unknown emails at service layer) → modal shows `resetPassword.success`.
- `400` email validation → modal `sendFailed` (or related) path.
- `429` `RESEND_BLOCKED` → `resetPassword.errors.resendBlocked`.
- Network / other → send-failed UX.

## Password reset — set new password

### Objective

Email link holders with a valid token replace the password and return to login. Missing token must fail closed on the client without calling the API.

### Solution

```http
POST /public/reset-password
```

```json
{
  "token": "<from query>",
  "password": "newSecret1"
}
```

**BE:** `ResetPasswordController#resetPassword`, `ResetPasswordRequestDto` (`password` size 8..50). Errors mapped to **400** with `TOKEN_*`, `PASSWORD_*`, `USER_NOT_FOUND`, `VALIDATION_FAILED`.

**FE:** `ResetPasswordPage` reads `token` from query; if absent → `setNewPassword.errors.missingToken` + back to login. On API failure, almost all codes collapse to `setNewPassword.errors.resetFailed` (loses expired vs used vs invalid). Success → success copy + CTA to `/login`.

Client Zod on this page includes max 50, but the max-length message currently reuses the min-length i18n key (wrong copy if triggered).

## Backward compatibility

| Scenario | Description | Comment |
|----------|-------------|---------|
| Existing ACTIVE members | email/password sign-in | no issue |
| Clients sending password length &gt; 50 | BE 400 `PASSWORD_INVALID_LENGTH` | FE login form does not pre-block |
| PL locale UI | form/copy from `login` namespace | API/fallback errors still EN |
| Deep link after auth | always land on `/` | no issue until product asks for return URL |
| Admin clients | separate endpoint | must not use member login page |
| Forgot unknown email | 200 empty | intentional anti-enumeration |
| Reset token codes | FE single message | older behavior; copy gap only |

## Findings

| Severity | Finding |
|----------|---------|
| **High** | Keep or remove 404 vs 401 split: security vs support clarity (decision D1). |
| **High** | Map `errorCode` → `login` i18n; do not prefer raw English BE `message` in PL UI. |
| **Medium** | Align login Zod max 50 with BE; fix max-length i18n key on set-password. |
| **Medium** | Surface distinct `TOKEN_EXPIRED` / `TOKEN_USED` / invalid copy on reset page. |
| **Medium** | Move reset modal/page onto shared TextField/Button + `semantic-error`. |
| **Low** | i18n for show/hide password aria names. |

Recommended engineering defaults and delivery order: [[Decision Plan] Login / Forgot / Reset](decision).

## Open questions

### Q1 — Unify unknown-email vs wrong-password for members? (Decision D1)

**Today:** Unknown email returns HTTP `404` / `USER_NOT_FOUND`. Wrong password returns HTTP `401` / `INVALID_CREDENTIALS`. The SPA surfaces different toasts, so a guest can tell whether an address is registered.

**Why it matters:** The split helps support (“no such user” vs “bad password”) but enables email enumeration. Forgot-password already hides existence with a generic `200`.

**Need from product / security:** Keep the split (A), unify copy and status on FE+BE (B — recommended default), or unify UI only while the wire still returns 404/401 (C — interim only).

### Q2 — What should INACTIVE / SUSPENDED members do next? (Decision D2)

**Today:** `USER_ACCOUNT_INACTIVE` and `USER_ACCOUNT_SUSPENDED` return `403` with distinct codes. The FE often collapses them into one English “inactive or suspended” toast. There is no in-product next step (support contact, resend activation).

**Why it matters:** A blocked account with toast-only leaves the member stuck; product must define the recovery path.

**Need from product:** Distinct localized copy + support contact (B — default if no self-serve), or resend-activation from login if that flow already exists (C).

### Assumption — `INSUFFICIENT_ROLE` on member sign-in

`INSUFFICIENT_ROLE` sits on the shared `SigninErrorCode` enum and appears in the member `SigninController` HTTP mapping, but member `SigninValidator` does not emit it. It is produced on admin sign-in (`AdminSigninService` / `POST /public/admin/signin`) when the account is not `ADMIN`, and `fl-admin-panel` maps it to `errors.notAdmin`. For this member-login pack we treat it as admin-path behavior, not a member FE concern.

---

[Pack hub](design/login) · [Logical](logical) · [Technical](technical) · [Decision](decision) · [Home](Home)
