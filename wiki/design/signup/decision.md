---
title: Decision plan: Signup
---

# Decision plan: Signup

| Field | Value |
|-------|-------|
| Status | Draft for business review |
| Date | 2026-12-02 |
| Feature | Member signup (pay-first ESSENTIAL) |
| Based on | [[Logical Design] Signup](logical), [[Technical Design] Signup](technical) |

## 1. Current flow (as-is)

Guest opens `/signup` → credentials + email availability → identity/address/agreements → inline Stripe for ESSENTIAL → `/register/success` reads `sessionStorage` → `POST /public/signup` → `login` → account. Cancel → `/register/cancel` → back to signup. Gift/redemption and access-code/SaaSquatch are cut for now.

```mermaid
flowchart TD
  A[Open signup] --> B[Form + email available]
  B --> C[Pay ESSENTIAL]
  C -->|OK| D[register success]
  C -->|cancel| E[Back to signup]
  D --> F{Pending data?}
  F -->|no| G[Stuck paid]
  F -->|yes| H[POST signup + login]
  H -->|ACTIVE| I[Account]
  H -->|INACTIVE 403| J[Paid but blocked]
```

## 2. Gaps and risks

| ID | Severity | Gap | Evidence | Proposed solution | Needs business input? |
|----|----------|-----|----------|-------------------|------------------------|
| G1 | High | Paid without pending form data | sessionStorage only | Durable resume / support playbook | Yes |
| G2 | High | INACTIVE + immediate login race | SignupService + RegisterSuccessPage | Wait/poll ACTIVE or create ACTIVE when paid | Yes |
| G3 | High | Pregnancy / agreements FE-only | Zod vs SignUpRequestDto | BE enforce or accept client-only | Yes (legal) |
| G4 | — | Gift / redemption cut | Product | Keep out until roadmap; remove residual UI | No (decided) |
| G5 | — | Access-code / SaaSquatch cut | Product | Keep out until roadmap | No (decided) |
| G6 | High | No email verify before pay | email-available only; EMAIL_VERIFY unused | Verify-before-pay or accept risk | Yes |
| G7 | Medium | Phone required FE / optional BE | schemas vs DTO | Align contract | Soft |
| G8 | Low | Legacy `/payment` mock | PaymentPage | Remove or deprecate | No |

## 3. Options

### Effort scale

| Code | Meaning |
|------|---------|
| **—** | No eng change |
| **S** | Small |
| **M** | Medium |
| **L** | Large |

### Decision D1 — Paid-but-unregistered recovery (C2)

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — support-only (as-is messaging) | No eng | Guest stuck | — | |
| B — durable server-side pending / resume | Reliable | Design + BE | L | ★ if volume justifies |
| C — pending/register before pay | Simpler resume | Funnel change | L | revisit |

**Blocked until:** product chooses recovery bar.

### Decision D2 — Post-signup login vs INACTIVE (C3)

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — keep immediate login | Fast when activation works | Flaky 403 | — | |
| B — wait/poll until ACTIVE then login | Fewer false failures | UX wait | M | ★ default |
| C — create ACTIVE when intent already paid | Clearer | BE rules | M | if Stripe guarantee |

**Blocked until:** eng confirms activation timing on test stack.

### Decision D3 — Pregnancy / agreements on BE (C4)

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — FE-only (explicit) | No work | Bypassable | — | |
| B — BE enforce + store | Compliance | DTO + copy | M | ★ if legal requires |

### Decision D4 — Gift / access-code

**Gift / redemption** and **access-code / SaaSquatch:** cut for now.

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — keep cut (+ remove residual gift UI) | Honest UX | — | S | ★ decided |
| B — restore later | Growth | Scope | L | if roadmap |

### Decision D5 — Email verification before payment (C1)

| Option | Pros | Cons | Effort | Recommendation |
|--------|------|------|--------|----------------|
| A — availability only (as-is) | Fast path | Unverified inbox can be charged | — | |
| B — verify before Pay (`EMAIL_VERIFY`) | Trust; fewer paid typos | Extra step | M | ★ default |
| C — verify after pay | Keeps pay-first speed | Paid unreachable inbox | M | weaker |

**Blocked until:** product / security choose verify timing.

## 4. Proposed target flow (if ★ defaults)

Same pay-first shell unless D1-C / D5-B force reorder. With ★ defaults: verify-before-pay (D5-B), wait for ACTIVE before treating login as success (D2-B), clearer recovery for paid-without-data (D1 at least support, B if volume), legal gates match BE if required (D3-B); gift/access stay cut (D4-A) with residual UI removed.

## 5. Delivery order

1. Document + Logical screenshots (done)  
2. Align FE/BE phone + name max; map signup `errorCode` → i18n  
3. Remove residual gift Apply UI (D4)  
4. Harden success-page login vs INACTIVE (D2)  
5. Recovery for missing pending data (D1)  
6. Email verify-before-pay if D5-B (reuse `EMAIL_VERIFY`)  
7. Legal BE enforcement only after D3 lock  

## 6. Success criteria

- [ ] Guest can complete form → pay → account → signed-in session on test stack  
- [ ] Paid-without-data and INACTIVE-login outcomes have an agreed product response  
- [ ] Design challenges C1–C5 reflected as decided or explicitly deferred  
- [ ] Logical screenshots attached  

## 7. Open questions for business

1. **D5** — Email verification before payment?  
2. **D1** — Recovery when payment succeeded but signup payload is gone?  
3. **D2** — Accept login race or wait for ACTIVE?  
4. **D3** — Must pregnancy / agreements be server-enforced?  
5. Should authenticated users opening `/signup` bounce home?

## 8. Change log

| Date | Decision | Chosen option | Notes |
|------|----------|---------------|-------|
| 2026-12-02 | D4 gift / access-code | A — cut for now | Out of path until roadmap |
| 2026-12-02 | — | — | Technical rewrite; other ★ defaults proposed, not signed off |

---

[Pack hub](design/signup) · [Logical](logical) · [Technical](technical) · [Decision](decision) · [Home](Home)
