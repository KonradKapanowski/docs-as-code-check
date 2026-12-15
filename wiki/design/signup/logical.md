---
title: [Logical design][Web app] Signup
---

# [Logical design][Web app] Signup

| Field | Value |
|-------|-------|
| Status | Draft for review |
| Date | 2026-12-02 |
| Scope | Member signup form, inline checkout (ESSENTIAL), register success / cancel |
| Locale(s) | EN (copy below); PL available in UI |
| Related technical design | [[Technical Design] Signup](technical) |
| Related decision plan | [[Decision Plan] Signup](decision) |

## 1. Entering the "Signup" process

A guest can open signup from:

- going directly to signup,
- **Sign up** / join CTAs from marketing or login,
- returning after a canceled payment (**Back to signup**).

The signup header (logo, back when on payment step, EN/PL) sits above the form. Already signed-in members who open signup are outside the intended guest journey (product should confirm bounce vs allow).

Only guests complete this process. Existing members use **Log in** (separate pack). Admin registration is out of scope.

Access-code / SaaSquatch referral links are **out of scope for now** (cut from this signup path).

## 2. Signup process

Signup is **pay-first**: collect identity + credentials + address + agreements → pay for annual ESSENTIAL membership on the same page → after payment, create the account and sign in.

Title **Member Signup**, subtitle about owning health, features card (**Function includes** / annual price messaging), then the form. Country context (US vs PL) drives address/phone copy and dial rules.

### 2.1 Credentials and Get Started

![Signup credentials](assets/01-signup-credentials.png)

Guest enters **Email**, **Password**, **Confirm Password**, then **Get Started** (scrolls to personal details).

On **Continue** with empty/invalid credentials, errors show **under each field** (red):

![Signup validation — credentials](assets/06-signup-validation-credentials.png)

| Field | Rule | Copy (EN) under field |
|-------|------|------------------------|
| Email | required | Email is required |
| Email | format | Please enter a valid email address |
| Password | required | Password is required |
| Password | length 8–50 | Password must be 8–50 characters |
| Confirm | required | Please confirm your password |
| Confirm | must match password | Passwords do not match |

Before payment, the app also checks whether the email is free. Taken → error above **Continue** with link to log in:

![Signup — email already registered](assets/07-signup-email-already-registered.png)

**This email is already registered. Log in instead.** Check failure → **Could not verify this email. Please try again.**

### 2.2 Identity, address, agreements

![Signup full form](assets/02-signup-full-form.png)

**Create your account** explains that a US or Polish mailing address and phone are required, and that a payment card must be on file.

**Legal Name** — first + last must match lab ID. **Phone** (dial **+1** / **+48** + national number). **Date of Birth** (MM/DD/YYYY). **Biological Sex** (Female / Male). If Female: pregnancy question; **Yes** blocks registration (FE as-is):

![Signup — pregnancy blocked](assets/08-signup-pregnancy-blocked.png)

**We currently do not accept registrations from pregnant women.**

**Where will you be testing?** — country (US / PL), state/province, street, city, ZIP/postal code.

Three required agreements (terms + privacy, authorization for medical information, request for lab results) with linked legal labels.

**Continue** runs full client validation. Empty submit shows errors under fields and next to agreements:

![Signup validation — full form](assets/06-signup-validation-full.png)

| Field / control | Rule | Copy (EN) |
|-----------------|------|-----------|
| First name / Last name | required | First name is required / Last name is required |
| Phone | required | Phone number is required |
| Phone | PL 9 digits / US 10 digits | Please enter a valid phone number |
| Date of birth | required | Date of birth is required |
| Date of birth | valid MM/DD/YYYY, year ≥ 1900, not future | Please enter a valid date (MM/DD/YYYY) |
| Biological sex | Female or Male | Biological sex is required (if unset) |
| Pregnancy (if Female) | must answer | Please answer the pregnancy question |
| Pregnancy = Yes | blocked | We currently do not accept registrations from pregnant women. |
| Country | US or PL | Please select a country |
| State / province | required + belongs to country | Please select a state or province / Selected region does not belong to the chosen country |
| Street / City / ZIP | required | Street address is required / City is required / ZIP / postal code is required |
| Terms + privacy | must check | You must agree to the Terms of Service and Privacy Policy |
| Authorization | must check | You must agree to the Authorization for Use of Medical Information |
| Lab results | must check | You must agree to the Request for Lab Results |

While submitting, the primary action shows a busy label and stays disabled. On success the guest stays on `/signup` and moves to the payment step (no separate route).

### 2.3 Payment (inline Stripe)

![Signup payment](assets/03-signup-payment.png)

Checkout shows order summary for annual membership, HSA/FSA note, and Stripe Elements (**Pay now** / loading / unavailable if publishable key missing). Gift / redemption code is **out of scope for now** (cut from this path).

While creating the payment intent or confirming, the guest should not lose the filled signup data (held for the success page). Header can offer back to the form step.

On successful payment the guest is taken to the register-success page.

On cancel / abandoned payment they may land on cancel copy or remain able to return to signup.

### 2.4 Register success / cancel

![Register success](assets/04-register-success.png)

**Payment completed successfully** — short loading (**We're finalizing your account…**), then on success: **Registration is complete and your account is signed in.** + **Go to account**.

If signup data is missing from the browser session after pay: bounce to signup (or missing-data error). If account create / sign-in fails (e.g. inactive): error copy + **Back to signup** / **Go to login**.

![Register cancel](assets/05-register-cancel.png)

**Payment canceled** — guest can **Back to signup**.

## 3. Leaving the process

- Back from payment step returns to the form on the same signup URL.
- Failed validation / email-taken stays on the form.
- Successful pay + finalize → signed-in account (home / account CTA).
- Cancel path → back to signup.
- Closing the tab after pay but before finalize can leave a paid guest without a recoverable form payload (session-only pending data).

## 4. Findings and open questions

| Severity | Finding |
|----------|---------|
| **High** | Account is created only **after** payment; lost session storage ⇒ paid but unregistered. |
| **High** | New user is created inactive and activation depends on Stripe membership lookup — immediate sign-in can fail. |
| **High** | Pregnancy block and three legal checkboxes are enforced only in the form (can be skipped outside the UI). |
| **Medium** | Phone is required on the form but not always required later in account creation. |
| **Low** | An older standalone payment page still exists beside the live signup checkout. |

### Q1 — What recovery when the guest paid but signup data is gone? (Decision D1)

**Today:** After a successful card payment the app needs the filled signup form (kept only in the browser session) to create the account. If that data is missing, the guest sees an error / return to signup — even though payment may already have gone through.

**Why it matters:** Pay-first can leave someone charged with no account and no self-serve way back. Product must decide the recovery bar (support-only vs resume vs change funnel).

**Need from product:** Support-only as today (A), durable resume after pay (B), or register before pay (C).

### Q2 — After pay, when can the new member sign in? (Decision D2)

**Today:** The account is created inactive, then the app tries to activate from Stripe and sign the guest in immediately. If activation is slow, sign-in fails with an inactive-account style error right after a successful payment.

**Why it matters:** A paid guest who cannot enter the product looks like a broken signup.

**Need from product:** Keep immediate sign-in (A), wait until the account is active then sign in (B), or create an already-active account when payment is known (C).

### Q3 — Must pregnancy and legal agreements be enforced beyond the form? (Decision D3)

**Today:** Pregnancy = Yes blocks in the form, and the three legal checkboxes are required there only.

**Why it matters:** If someone bypasses the form, those gates may not apply. If compliance needs a hard rule or a durable record, product/legal should say so.

**Need from product / legal:** Keep form-only (A), or enforce beyond the form (B).

### Q4 — Should a signed-in member opening `/signup` bounce home?

**Today:** Signup is meant for guests. A signed-in member who opens the URL is outside the intended journey; product has not confirmed bounce vs allow.

**Why it matters:** Avoids confusing re-pay / duplicate-account paths.

**Need from product:** Bounce to account/home (A), or leave reachable for now (B).

**Assumption:** Product on this path is ESSENTIAL annual membership only.  
**Assumption:** Gift / redemption and access-code / SaaSquatch are cut for now — not part of this signup path.  
**Assumption:** Screenshots are EN; PL available in UI.

See [[Decision Plan] Signup](decision).

## 5. Appendix — messages observed (EN)

Field validation copy is listed in §2.1–2.2 (and screenshots `06-*`). Other outcomes:

| When | Placement | Copy (EN) |
|------|-----------|-----------|
| Email already registered | near credentials / email check | This email is already registered. |
| Email check failed | near credentials / email check | Could not verify this email. Please try again. |
| Payment / Stripe failures | payment step | Loading / unavailable / pay errors |
| Success finalize OK | success page | Registration is complete and your account is signed in. |
| Missing pending data | success page (or redirect to signup) | Registration data was not found… |
| Finalize / login fail | success page | Could not complete registration… / Could not sign in after payment. / inactive account message |
| Cancel | cancel page | Payment was not completed… |

---

[Pack hub](design/signup) · [Logical](logical) · [Technical](technical) · [Decision](decision) · [Home](Home)
