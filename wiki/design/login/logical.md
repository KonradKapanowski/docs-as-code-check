---
title: [Logical design][Web app] Login
---

# [Logical design][Web app] Login

| Field | Value |
|-------|-------|
| Status | Draft for review |
| Date | 2026-12-01 |
| Scope | Log in, reset-password modal, set new password from email link |
| Env observed | Production web app + local Vite |
| Locale(s) | EN (screenshots); PL available in UI |
| Related technical design | [[Technical Design] Login / Forgot / Reset](technical) |
| Related decision plan | [[Decision Plan] Login / Forgot / Reset](decision) |

## 1. Entering the "Login" process

A member can open the login screen from:

- going directly to log in,
- after logout,
- after the session expired on a protected page.

The marketing header (logo, How it works, What we test, FAQ, About, Join Function, EN/PL) stays above the form. Already signed-in members who open log in are sent to home and do not stay in this process.

Only guests see the form. New users start signup via **Sign up.** under the form (separate process). Password recovery starts here (modal), then continues from the email link on the set-new-password page.

Admin sign-in is out of scope.

## 2. Login process

Login authenticates an existing member with email + password. Centered form under the header: title **Log in**, email, password (show/hide), primary **Log in**, **Reset password**, then signup and FAQs. Theme toggle may appear in chrome.

No account-type switch and no social/SSO on this screen.

### 2.1 Sign in with email and password

![Login default](assets/01-login-default.png)

Fields are checked on the client before any request. Placeholders carry **Email** / **Password** (EN) or **E-mail** / **Hasło** (PL). Show/hide password works; its accessible name stays English even in PL.

**Log in** is disabled while a request is in flight (label **Logging in...** / **Logowanie...**).

Client errors appear under the field (request not sent) when:

- email is empty **OR**
- email format is invalid **OR**
- password is empty **OR**
- password has fewer than 8 characters.

> **Note** — Server also caps password length at 50. The login form does not block longer passwords on the client; the member may only see that after submit.

On **Log in**, client checks run first; then the button shows the submitting label and stays disabled.

On success the member goes to home. No success toast. Session is established; preferred language from the profile is applied when present.

On failure:

- a toast explains the problem (often English, even in PL UI),
- inactive / suspended accounts get only that toast — no next step on this screen,
- the member stays on log in and can retry.

![Login validation](assets/02-login-validation-required.png)

Unknown email and wrong password produce different toast text today. Footer **FAQs** under the form does not open FAQ content (header FAQ works).

### 2.2 Request password reset (modal)

**Reset password** opens a modal without leaving log in.

![Reset password modal](assets/03-login-reset-password-modal.png)

Title **Reset Your Password**, short instructions, **Email Address**, **Continue**. Closing discards modal input.

**Continue** is disabled while sending (**Sending...**). Email rules match login (required + format). Errors stay in the modal.

When continuing:

- success shows anti-enumeration copy (**If an account exists…** / PL) even for unknown emails — member can **Close**,
- too many requests → resend-blocked message,
- other failures → could not send; member can fix email and retry.

### 2.3 Set a new password (email link)

From the mailbox, the member opens the reset link (set-new-password page with a token).

If the link has no token, the form is hidden. The page says the link is invalid or incomplete, with **Back to log in**.

![Reset password missing token](assets/04-reset-password-missing-token.png)

With a token, the member sees **Set a new password**, **New password**, **Confirm new password**, and **Save password**.

![Reset password with token](assets/05-reset-password-with-token.png)

Client rules:

- new password non-empty, at least 8 and at most 50 characters,
- confirmation required and matching.

While saving, the primary action is disabled.

On success, success copy is shown and the member can return to log in.

On failure, expired / used / invalid token (and similar) collapse into one generic reset-failed message; the member should request a new reset from log in.

## 3. Leaving the process

- Closing the reset modal returns to the login form; modal input is discarded.
- Failed or abandoned sign-in stays on log in.
- Successful sign-in goes to home.
- From missing-token or completed reset, **Back to log in** returns to log in.
- Leaving the page abandons unsaved form input (nothing persisted until a successful sign-in).

## 4. Findings and open questions

| Severity | Finding |
|----------|---------|
| **High** | Footer **FAQs** under the form is a dead end. |
| **High** | Different “user not found” vs “invalid credentials” reveals whether an email is registered. |
| **High** | Inactive / suspended accounts get a toast only; no activation or support path. |
| **High** | PL UI often shows English error strings. |
| **Medium** | Reset modal / reset page still look inconsistent with the shared form kit. |
| **Medium** | Reset-token failures lose expired vs used vs invalid nuance. |
| **Low** | Show/hide password name is English-only; login client omits max password length 50. |

- Q: Should unknown-email and wrong-password look identical?
- Q: What should an inactive user do next (resend activation vs support)?
- Q: Canonical FAQ target for the login footer (same as header)?
- Q: Do we need a safe return URL after login this quarter?
- Assumption: Forgot + set-new-password belong in this Login pack.
- Assumption: Screenshots are EN; PL checked in UI.

See [[Decision Plan] Login / Forgot / Reset](decision).

## 5. Appendix — messages observed

| When | Placement | Copy (EN) |
|------|-----------|-----------|
| Empty email submit | under field | Email is required |
| Bad email format | under field | Please enter a valid email address |
| Empty password | under field | Password is required |
| Password shorter than 8 | under field | Password must be at least 8 characters |
| Sign-in API fail | toast | API message or English fallbacks |
| Unexpected error | toast | An unexpected error occurred… |
| Forgot success | modal | If an account exists… |
| Forgot too many requests | modal | Too many requests… |
| Forgot other fail | modal | Could not send reset email… |
| Missing reset token | page | This reset link is invalid or incomplete… |
| Reset API fail | page | Generic reset failed |

---

[Pack hub](design/login) · [Logical](logical) · [Technical](technical) · [Decision](decision) · [Home](Home)
