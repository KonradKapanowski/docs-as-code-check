---
title: [Technical Design] Signup
---

# [Technical Design] Signup

| Field | Value |
|-------|-------|
| Status | Draft for review |
| Date | 2026-12-02 |
| Scope | `fl-web-app` `/signup` + inline Stripe + `/register/success` / `/register/cancel`; `fl-backend-app` public signup, email-available, subscription offer/intent, activation |
| Related logical design | [[Logical Design] Signup](logical) |
| Related decision plan | [[Decision Plan] Signup](decision) |
| Backend verified | yes — `SignupController`, `CheckEmailAvailabilityController`, `SignupService` / validators / `SignupErrorCode`; `CreateCheckoutSessionController` offer + intent; `SubscriptionActivationService`; `VerificationTokenType` |

## Introduction

As-is **pay-first** member signup: guest fills the form on `/signup`, pays annual **ESSENTIAL** via Stripe Elements on the same page, then `/register/success` creates the user (`POST /public/signup`) and signs in (`POST /public/signin`).

Product journey (screens, copy, CTA rules) lives in the Logical Design. This document is server/FE contracts, lifecycle, failure modes, and design pressure.

**Out of scope / cut for now:** admin registration; gift/redemption as a live capability; access-code / SaaSquatch query consumption on signup (referral demos elsewhere do not drive this API).

## Module / service placement

| Option | Pros | Cons |
|--------|------|------|
| A — SPA orchestration + public Spring APIs (as-is) | Matches current apps; no new service | Browser must hold pending form across pay; activation race with login |
| B — BFF that registers (or pending-user) atomically with pay | Stronger recoverability | New surface + ops |
| C — Create user before pay | Resume without sessionStorage | Inactive users / abandoned carts |

**Decision (as-is):** A. React owns UI + `sessionStorage`; `SignupService` creates the user only after payment navigation. Drawback: paid-without-account and INACTIVE-login races are inherent until product changes ordering (see Design challenges).

## Baseline / data model

**Browser**

- `sessionStorage.checkoutPendingRegistration` — `{ signupData }` written in `PaymentForm` before create-subscription-intent; read/cleared on `RegisterSuccessPage`
- `localStorage.signupFormData` — helpers exist; **not written** on the live path
- After finalize: `localStorage.auth_token` + slim `user` via normal login

**Backend**

- User row: created **`INACTIVE`**, `USER` role, hashed password, profile + address from `SignUpRequestDto`
- Optional flip to **`ACTIVE`** via `SubscriptionActivationService.activateSubscriptionIfPurchased` when Stripe already shows a paid membership for that email (errors swallowed so signup HTTP still succeeds)
- Stripe: incomplete subscription / payment intent from create-subscription-intent (metadata: `payment_flow=membership`, product/SKU/order ids)
- No domain `ApplicationEvent` on signup; side effects = default email notification preference + optional account-activated notification if activation ran

## Related module changes (as-is touchpoints)

### fl-web-app

| Area | Path | Role |
|------|------|------|
| Routes | `App.tsx` | `/signup`, `/register/success`, `/register/cancel` (`/payment` legacy mock, not this funnel) |
| Pages | `SignupPage.tsx`, `RegisterSuccessPage.tsx`, `RegisterCancelPage.tsx` | Form ↔ payment step; finalize; cancel |
| UI | `components/signup/*`, `PaymentForm.tsx`, `InlineStripePayment.tsx` | Form + Stripe Elements |
| Hook / schema | `useSignupForm.ts`, `signupSchema.ts` | RHF + Zod + email check |
| Services | `authService.ts`, `paymentsService.ts` | email-available, register, login; offer + intent |
| Types | `types/signup.ts` | `SignupFormData`, pending storage helpers, `buildSignupPayload` |

### fl-backend-app

| Area | Symbol | Role |
|------|--------|------|
| Signup | `SignupController`, `SignupService`, validators | `POST /public/signup` |
| Email check | `CheckEmailAvailabilityController` | `GET /public/signup/email-available` |
| Contract | `SignUpRequestDto`, `SignupErrorCode`, `SignUpResponseDto` | Validation + errors |
| Payments | `CreateCheckoutSessionController` | `GET …/subscription-offer`, `POST …/create-subscription-intent` |
| Activation | `SubscriptionActivationService`, `UserAccountActivationService` | Post-create activate if purchased |
| Unused here | `VerificationTokenType.EMAIL_VERIFY` | Exists; not issued by signup |

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> GuestForm: open signup
  GuestForm --> EmailChecked: Get Started + email available
  EmailChecked --> FormValid: Continue
  FormValid --> Paying: intent + Stripe
  Paying --> PaidPendingRegister: payment OK
  Paying --> GuestForm: cancel or back
  PaidPendingRegister --> ActiveSession: signup 201 + login 200
  PaidPendingRegister --> PaidStuck: missing session or login blocked
```

User entity: **`INACTIVE` on create** → may become **`ACTIVE`** inside signup if Stripe membership is found. Member sign-in still rejects inactive (`403` / `USER_ACCOUNT_INACTIVE`) when activation did not complete.

## Email availability

### Objective

Before payment, guest learns whether the email can be registered (availability only — not ownership proof).

### Solution

```http
GET /public/signup/email-available?email=
```

Success `200`:

```json
{ "available": true }
```

Errors `400`: `EMAIL_REQUIRED`, `EMAIL_INVALID` (`CheckEmailAvailabilityErrorDto`).

**FE:** `authService.checkEmailAvailable` from `useSignupForm` after credentials Zod passes; taken email blocks advance to payment.

**BE sources:** `CheckEmailAvailabilityController`, `CheckEmailAvailabilityService`

## Signup (register user)

### Objective

After payment, create the member from the pending form payload in one `POST`, then establish a session with existing sign-in.

### Solution

**FE:** `RegisterSuccessPage` → `buildSignupPayload` → `authService.registerUser` → `AuthContext.login`.

```http
POST /public/signup
```

```json
{
  "email": "user@example.com",
  "password": "secret123",
  "firstName": "Ada",
  "lastName": "Lovelace",
  "preferredName": null,
  "phoneNumber": "+12025550123",
  "dateOfBirth": "1990-05-01",
  "sex": "FEMALE",
  "preferredLanguage": "EN",
  "address": {
    "street": "1 Market St",
    "city": "San Francisco",
    "zipCode": "94105",
    "countryCode": "US",
    "regionCode": "CA"
  }
}
```

`SignupService`: validate → convert user **`INACTIVE`** → hash → save → default notification preference → `activateSubscriptionIfPurchased`.

| Condition | errorCode | HTTP |
|-----------|-----------|------|
| Email taken | `EMAIL_ALREADY_EXISTS` | 409 |
| Field / address / region failures | `EMAIL_*`, `PASSWORD_*`, `*_REQUIRED`, `COUNTRY_REGION_*`, `VALIDATION_FAILED`, … | 400 |

Success `201`:

```json
{ "id": 1, "email": "user@example.com", "message": "User registered successfully" }
```

**FE notes:**

- On success page, `EMAIL_ALREADY_EXISTS` is **soft-continued** (treat as OK) then login — supports retry after a paid intent when the user row already exists
- Pregnancy + three agreements are **FE-only** (Zod / UI); not in DTO
- Phone required in FE schema; **optional** on BE (`phoneNumber` max 50). Names max **100** on BE; FE does not mirror that max

**BE sources:** `SignupController#signup`, `SignUpRequestDto`, `SignupValidator` / `SignupRequestValidator` / `CountryRegionPairValidator`, `SignupService`  
**FE sources:** `RegisterSuccessPage.tsx`, `authService.ts`, `types/signup.ts`

## Payments (offer + intent)

### Objective

Charge ESSENTIAL membership for the signup email/country before account create.

### Solution

```http
GET /public/payments/subscription-offer?countryCode=&productCode=
```

→ `SubscriptionOfferDto` (price, currency, SKU ids, …). Blank country normalizes toward US on BE.

```http
POST /public/payments/create-subscription-intent
```

Body: `{ email, name?, countryCode, productCode }` → `{ clientSecret }`.

**FE:** `MEMBERSHIP_PRODUCT_CODE = "ESSENTIAL"`. Writes `checkoutPendingRegistration` immediately before intent. `confirmPayment({ redirect: "if_required" })` then `window.location.assign("/register/success")`.

Gift/redemption: **product cut for now**. Residual toggle/Apply UI may still exist in `PaymentForm` but Apply does not call an API — do not treat as a live feature.

**BE sources:** `CreateCheckoutSessionController`, `SubscriptionCatalogService` (`DEFAULT_PRODUCT_CODE = "ESSENTIAL"`)  
**FE sources:** `PaymentForm.tsx`, `InlineStripePayment.tsx`, `paymentsService.ts`

## Key decisions (contested)

| Decision | Choice (as-is) | Alternatives rejected (for now) | Rationale |
|----------|----------------|----------------------------------|-----------|
| Funnel order | Pay then register | Register/verify then pay; BFF atomic | Matches shipped SPA; recoverability cost accepted until D1/D5 |
| Product | ESSENTIAL only | Multi-SKU on this path | Hardcoded FE + catalog default |
| Pending payload | `sessionStorage` | Server pending token | No BE pending-registration API today |
| Email gate | Availability check only | `EMAIL_VERIFY` before pay | Token type exists but unused on signup |
| Gift / access-code | Cut for now | Wire Apply / SaaSquatch | Product scope |

## Failure modes

| What if | As-is behavior | Gap? |
|---------|----------------|------|
| Pay OK, `checkoutPendingRegistration` missing | `RegisterSuccessPage` missing-data error → `/signup` / login | **Paid without account** — P0 support risk |
| Pay OK, signup 409 not `EMAIL_ALREADY_EXISTS` | Error UI; pending may remain | Guest stuck after pay |
| Signup 201, activation miss, login 403 | Error with inactive/suspended-style message | **Paid + user exists, cannot enter** |
| Signup 201 + soft EMAIL_ALREADY_EXISTS, wrong password in pending | Login fails | Edge after retry |
| Double Pay / back after intent | Stripe / browser dependent; pending overwritten on new intent | Weak idempotency story |
| Pregnant = Yes / agreements unchecked | FE blocks; API would accept if called directly | Compliance bypass |
| Gift Apply clicked | No-op | Residual UI if not removed |
| Signed-in user opens `/signup` | No bounce documented in code path | Product Q |

## Findings

| Severity | Finding |
|----------|---------|
| **High** | Pay-then-register depends on `sessionStorage`; loss after pay blocks finalize while Stripe may have charged |
| **High** | Create `INACTIVE` + immediate login can 403 if `SubscriptionActivationService` does not activate |
| **High** | Pregnancy + agreements not enforced on BE |
| **Medium** | Phone required FE vs optional BE; name max 100 BE-only |
| **Medium** | No email ownership proof before charge (`EMAIL_VERIFY` unused) |
| **Low** | Unused `signupFormData` helpers; legacy `/payment` mock; residual gift UI without API |

## Design challenges

Agent grill — not current product behavior unless decided.

### C1 — No email verification before payment

**As-is:** Only `GET /public/signup/email-available`. Pay can proceed without proving inbox ownership. BE has `VerificationTokenType.EMAIL_VERIFY` + `VerificationTokenService`, unused by signup.

**Why challenge:** First complaint = “I paid but typo’d my email / never got access.” Support/refund; weak vs disposable inboxes.

**Better ways:** (A) Keep availability-only. (B) ★ Verify link/code before Pay (reuse `EMAIL_VERIFY`). (C) Verify after pay (still paid-unreachable risk).

**Needs:** product / security (Decision D5).

### C2 — Pay-first with only browser pending data

**As-is:** User created only after pay; pending form in `sessionStorage.checkoutPendingRegistration`.

**Why challenge:** Charge without durable registration record → paid-stuck guests.

**Better ways:** (A) Support-only playbook. (B) ★ Server-side pending / resume token. (C) Pending/INACTIVE user (after verify) → pay → activate.

**Needs:** product (Decision D1).

### C3 — Immediate login vs INACTIVE create

**As-is:** Always save `INACTIVE`, best-effort Stripe activate, then immediate `login`.

**Why challenge:** Paid guest sees failure though payment and user row exist.

**Better ways:** (A) Keep race. (B) ★ Wait/poll until `ACTIVE`. (C) Create `ACTIVE` when paid intent is known at signup time.

**Needs:** eng timing on test stack + product (Decision D2).

### C4 — Pregnancy / agreements FE-only

**As-is:** Zod/UI only; `SignUpRequestDto` ignores flags.

**Why challenge:** Direct API bypass; no audit trail if legal needs one.

**Better ways:** (A) Explicitly accept FE-only. (B) ★ BE enforce + persist.

**Needs:** legal / product (Decision D3).

### C5 — Residual gift Apply UI

**As-is:** Product cut gift/redemption; `PaymentForm` may still show toggle/Apply with no API.

**Why challenge:** Looks live; confuses guests and docs (“broken Apply” vs “cut”).

**Better ways:** (A) ★ Remove UI until roadmap. (B) Wire redemption API later.

**Needs:** eng cleanup (aligned with Decision D4 cut).

## Backward compatibility

| Scenario | Description | Comment |
|----------|-------------|---------|
| Existing ACTIVE members | Use login, not signup | no issue |
| Duplicate email after paid intent | 409 soft-handled then login | intentional retry path |
| Lost sessionStorage after pay | missingData UI | paid-but-unregistered risk |
| INACTIVE after create | login may 403 until activation | race / Stripe lookup |
| Access-code / SaaSquatch URLs | cut for now | not part of this path |
| PL locale | signup/payment/register i18n | API messages often still EN |

## Open questions

### Q0 — Require email verification before payment? (Decision D5 / C1)

**Today:** Availability check only; `EMAIL_VERIFY` unused on signup; pay can bind money to an unverified address.

**Why it matters:** Typos and abuse become paid support incidents.

**Need from product / security:** Availability-only (A), verify-before-pay (B — recommended), verify-after-pay (C — weaker).

### Q1 — Recovery when payment succeeded but pending signup data is gone? (Decision D1 / C2)

**Today:** Success page missing-data copy → back to signup; Stripe may already have charged.

**Why it matters:** Pay-first without durable pending = stuck paid guest.

**Need from product:** Support-only (A), durable resume (B — recommended if volume), register/pending before pay (C).

### Q2 — Accept INACTIVE login race, or wait for ACTIVE? (Decision D2 / C3)

**Today:** Immediate login after create; activation is best-effort from Stripe.

**Why it matters:** Looks like broken signup after a successful card charge.

**Need from product / eng:** Keep immediate login (A), wait/poll ACTIVE (B — recommended), create ACTIVE when paid known (C).

### Q3 — Must pregnancy and agreements be enforced on the API? (Decision D3 / C4)

**Today:** FE-only; API accepts payloads without those flags.

**Why it matters:** Bypassable; compliance may need a durable rule.

**Need from product / legal:** FE-only explicit (A), BE enforce + persist (B — if legal requires).

### Assumption — gift / access-code / SaaSquatch

Cut for now on this path (Decision D4). Residual gift UI should be removed or clearly non-interactive until roadmap.

### Assumption — product code

This path sells **ESSENTIAL** only (`PaymentForm` + catalog default).

Recommended defaults and delivery order: [[Decision Plan] Signup](decision).

---

[Pack hub](design/signup) · [Logical](logical) · [Technical](technical) · [Decision](decision) · [Home](Home)
