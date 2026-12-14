---
comments: true
---

# Diagrams demo (Mermaid)

## Auth lifecycle

```mermaid
stateDiagram-v2
  [*] --> Guest: no token
  Guest --> Authenticating: submit
  Authenticating --> Authenticated: 200
  Authenticating --> Guest: 4xx
  Authenticated --> Guest: logout
```

## Sequence

```mermaid
sequenceDiagram
  participant U as User
  participant FE as SPA
  participant BE as API
  U->>FE: submit login
  FE->>BE: POST /public/signin
  BE-->>FE: token + user
  FE-->>U: navigate /
```

## Data model (ER)

```mermaid
erDiagram
  USER_ACCOUNT ||--o{ PASSWORD_RESET_TOKEN : issues
  USER_ACCOUNT ||--o| BROWSER_SESSION : authenticates
```
