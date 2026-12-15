---
title: Decision plan: Login
---

# Decision plan: Login

| Field | Value |
|-------|-------|
| Status | Draft for business review |
| Date | 2026-12-01 |
| Feature | Login (+ forgot password + set new password) |
| Based on | [[Logical Design] Login / Forgot / Reset](logical), [[Technical Design] Login / Forgot / Reset](technical) |

## 1. Current flow (as-is)

Guest opens `/login` → validates email/password client-side → `POST /public/signin` → on success stores JWT + slim user and goes to `/`. Failures show toasts (often English API text). **Reset password** opens a modal → `POST /public/forgot-password` → generic anti-enumeration success (or 429 / send-failed). Email link hits `/reset-password?token=` → `POST /public/reset-password` → back to login (missing/invalid token collapses to generic error).

```mermaid
graph TD
  A[Entry login page] --> B{Client validation}
  B -->|fail| V[Inline field errors]
  B -->|ok| C[POST public signin]
  C -->|200| H[Store JWT then home]
  C -->|4xx| T[Toast error]
  A --> R[Reset password modal]
  R --> F[POST forgot-password]
  F -->|200| S[Anti-enumeration success]
  F -->|429| W[Wait or retry]
  E[Email link] --> P[Reset password page with token]
  P -->|missing token| X[Error then back to login]
  P -->|valid form| RP[POST reset-password]
  RP -->|200| L[Back to login]
```

## 2. Gaps and risks

| ID | Severity | Gap | Evidence | Proposed solution | Needs business input? |
|----|----------|-----|----------|-------------------|------------------------|
| G1 | High | FAQs under form → `#` | LoginForm `TextAnchor href="#"` | Point to real FAQ URL (same as header) | Yes (which URL) |
| G2 | High | 404 vs 401 reveals email existence | BE SigninValidator + FE mapping | Single “invalid credentials” for unknown/wrong | Yes (security vs support) |
| G3 | High | Inactive/suspended = toast, no path | BE 403 + FE fallback | Dedicated copy + activation/support CTA | Yes |
| G4 | High | PL UI + EN API/fallback errors | authService fallbacks | `errorCode` → i18n map (signin/forgot/reset) | Soft yes for copy |
| G5 | Medium | Reset modal off design system | raw inputs / `red-*` | TextField / Button / semantic-error | No |
| G6 | Medium | Token errors collapsed | ResetPasswordPage | Distinct expired / used / invalid messages | Soft yes for copy |
| G7 | Low | No post-login return URL | always `/` | Safe allowlisted `redirect` | Yes |
| G8 | Low | Login Zod missing max 50; show/hide aria EN-only | loginSchema + LoginForm | Align FE max + i18n aria | No |

## 3. Options (business choices)

### Effort scale

Rough relative cost for eng (not calendar commitments):

| Code | Meaning | Typical size |
|------|---------|--------------|
| **—** | No build work / keep as-is | 0 |
| **S** | Small | ~0.5–2 days (copy, href, thin FE change) |
| **M** | Medium | ~3–5 days (FE+BE or several touchpoints) |
| **L** | Large | ~1–2+ weeks (new product path, BE+FE+process) |
| **S–M** | Small-to-medium | Depends on copy/process readiness |

### Decision D1 — Login failure messaging (unknown email vs bad password)

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — keep 404 vs 401 | Clearer for support (“user missing”) | Enumeration risk | — | |
| B — unify to one message (FE+BE) | Better security UX | Slightly harder support debug | M | ★ default |
| C — unify in UI only (still 404/401 on wire) | Fast FE change | Enumeration still via status | S | interim only |

**Default recommendation:** B (FE+BE).  
**Blocked until:** security/product sign-off on D1.

### Decision D2 — Inactive / suspended accounts

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — toast only (as-is) | No work | User stuck | — | |
| B — distinct copy + mailto/support | Clear next step | Needs support process | S | ★ if no self-serve |
| C — resend activation from login | Best UX | Needs product/BE | L | if activation exists |

**Default recommendation:** B now; evaluate C if activation email already exists.  
**Blocked until:** confirm whether activation product exists.

### Decision D3 — FAQ link under login

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — remove line | No dead link | Less help | S | |
| B — same target as header FAQ | Consistent | — | S | ★ |
| C — deep-link help article | Better | Needs URL | S | if content ready |

**Default recommendation:** B.  
**Blocked until:** not blocked (header FAQ URL already known in app).

### Decision D4 — Post-login redirect

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — always home (as-is) | Simple/safe | Deep links lose context | — | ★ until needed |
| B — allowlisted `?redirect=` | Better return UX | Must prevent open redirect | M | when deep links demanded |

**Default recommendation:** A for now; revisit when protected deep links matter.  
**Blocked until:** not blocked for A.

## 4. Proposed target flow (to-be if defaults accepted)

Same happy path for sign-in, forgot, and set-new-password. Differences if ★ defaults are accepted:

- Unknown email and wrong password → **one** localized credentials error (D1=B).
- Inactive / suspended → dedicated localized panel with support/activation next step (D2=B or C).
- FAQ under the form works (D3=B).
- Forgot modal and reset page use shared form kit; reset-token failures explain expired vs used vs invalid when BE exposes codes (G5/G6).
- All user-facing signin/forgot/reset outcomes use PL/EN i18n via `errorCode` (G4).
- Post-login stays on `/` unless product later chooses D4=B.

```mermaid
graph TD
  A[Login] --> B{Valid client}
  B -->|no| V[Localized field errors]
  B -->|yes| C[Signin]
  C -->|ok| H[Home or safe redirect]
  C -->|bad credentials unified| T[Localized credentials error]
  C -->|inactive or suspended| N[Localized next-step panel]
  A --> R[Forgot modal]
  R --> F[Forgot API]
  F -->|ok or unknown email| S[Anti-enumeration success]
  E[Email link] --> P[Set new password]
  P -->|token problem| X[Distinct expired or used or invalid]
  P -->|ok| L[Back to login]
```

## 5. Delivery plan (modifiable)

| Order | Work package | Depends on decisions | Effort | Outcome |
|-------|--------------|----------------------|--------|---------|
| 1 | Fix FAQs href (+ optional remove if no URL) | D3 | S | No dead end |
| 2 | i18n map for signin/forgot/reset `errorCode`s | D1/D2 copy | M | PL-safe errors |
| 3 | Unify auth failure BE+FE | D1=B | M | No enumeration via status/message |
| 4 | Inactive/suspended UX | D2 | S–M | Clear next step |
| 5 | Reset modal/page → shared UI + semantic-error | — | S | Consistency |
| 6 | Per-token-error copy on reset page | — | S | Better recovery |
| 7 | Login Zod max password 50 + fix max i18n key + show/hide aria i18n | — | S | Align FE/BE + a11y |
| 8 | Optional safe redirect | D4=B | M | Deep-link return |

### Out of scope for now

- SSO / social login  
- Admin sign-in UX  
- Remember-me product  
- Signup process (separate pack)

## 6. Success criteria

- [ ] User-facing: every login / forgot / reset outcome in the logical process has localized copy and a recovery action where needed  
- [ ] Technical: FE maps every signin / forgot / reset `errorCode` (or documents an intentional collapse)  
- [ ] QA: logical variants + technical cases 1–9 executable as a checklist  
- [ ] Security: no trivial email enumeration on login (if D1=B)  

## 7. Open questions for business

1. **D1 — Unify unknown-email and wrong-password for members?**  
   Today login returns `404` for unknown email and `401` for bad password (different toasts). Do we accept enumeration risk for support clarity, or unify to one credentials error on FE+BE (recommended default B)?

2. **D2 — INACTIVE / SUSPENDED next step?**  
   Today members get a toast and stop. Is the intended path support-only (mailto / process), or self-serve resend activation from the login screen if activation email already exists?

3. **D3 — Canonical FAQ URL under login?**  
   Confirm the login footer FAQ should use the same target as the marketing header FAQ (recommended default B).

4. **D4 — Return-to-URL after login this quarter?**  
   Today success always lands on `/`. Do we need allowlisted `?redirect=` for deep links soon, or keep always-home until product asks?

## 8. Change log (decisions)

| Date | Decision | Chosen option | Notes |
|------|----------|---------------|-------|
| 2026-12-01 | — | — | Draft opened; ★ defaults proposed, not yet signed off |

---

[Pack hub](design/login) · [Logical](logical) · [Technical](technical) · [Decision](decision) · [Home](Home)
