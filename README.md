# 🔐 Auth Service

> JWT authentication service with refresh token rotation, built from scratch without any auth library — with the support of **Claude AI (Anthropic)**.

---

## About

**Auth Service** was built as a deliberate exercise: implement the full authentication flow — registration, login, token refresh and logout — using only Express, `jsonwebtoken` and `bcryptjs`, with no Passport, no Auth0 and no magic underneath.

The goal was to understand exactly how each piece works: why passwords need bcrypt, why access tokens should be short-lived, why refresh tokens must be stored server-side to be revocable, and how rotation detects token theft.

---

## Tech Stack

| Layer | Stack |
|---|---|
| Runtime | Node.js 20 · TypeScript |
| Framework | Express |
| Database | PostgreSQL 16 |
| Auth | JWT (HS256) — access + refresh tokens |
| Password | bcrypt · 12 rounds |
| Validation | Zod |
| Container | Docker Compose |

---

## Features

- 📝 Register with email and password
- 🔑 Login — returns an access token (15 min) + refresh token (7 days)
- 🔄 Refresh token rotation — every refresh issues a new pair and revokes the old one
- 🚪 Logout — revoke a specific refresh token
- 🚫 Logout all — revoke every active session for the current user
- 👤 `/auth/me` — protected route returning the current user's info
- 🛡️ Refresh tokens stored as SHA-256 hashes — raw tokens never persisted

---

## Architecture

```
POST /auth/login
  │
  ├── Zod validation
  ├── bcrypt.compare(password, hash)
  ├── signAccessToken()   → JWT, 15 min, stateless
  └── signRefreshToken()  → JWT, 7 days, stored hashed in PostgreSQL

POST /auth/refresh
  ├── verifyRefreshToken()   → JWT signature check (cheap, no DB)
  ├── findRefreshToken()     → look up SHA-256 hash in DB
  ├── check: not revoked, not expired
  ├── revokeRefreshToken()   → UPDATE revoked_at = NOW()
  └── issue new access + refresh pair  ← rotation
```

If a legitimate client's token was stolen and rotated by an attacker, the next legitimate use of the original token will fail — signaling a breach without exposing any sensitive data.

---

## Built with AI Support

This project was built with **Claude Code** by [Anthropic](https://anthropic.com) as a study object. Claude acted as:

- 🏗️ **Architect** — defining the layered structure (controller → service → repository) and token design
- ⚡ **Pair programmer** — generating bcrypt, JWT, Zod and PostgreSQL code
- 🐛 **Debugger** — diagnosing token expiry parsing, SHA-256 mismatch and Express type issues

---

## Getting Started

```bash
# Start everything
docker compose up --build
```

API available at `http://localhost:3000`.

**Without Docker:**

```bash
docker compose up postgres -d

cp .env.example .env
# Set strong secrets for JWT_ACCESS_SECRET and JWT_REFRESH_SECRET

npm install && npm run dev
```

---

## Project Structure

```
auth-service/
└── src/
    ├── server.ts                      # Express app + migrations on startup
    ├── routes/auth.ts                 # route definitions
    ├── controllers/authController.ts  # request parsing, HTTP responses
    ├── services/authService.ts        # business logic: hash, sign, rotate
    ├── repositories/
    │   ├── userRepository.ts          # user CRUD
    │   └── tokenRepository.ts        # token store/find/revoke (SHA-256)
    ├── middleware/authenticate.ts     # Bearer token verification
    └── utils/
        ├── db.ts                      # pg Pool singleton + inline migrations
        └── jwt.ts                     # sign/verify helpers
```

---

## API Reference

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | — | Create account, returns token pair |
| `POST` | `/auth/login` | — | Login, returns token pair |
| `POST` | `/auth/refresh` | — | Rotate refresh token |
| `POST` | `/auth/logout` | — | Revoke a refresh token |
| `POST` | `/auth/logout-all` | Bearer | Revoke all sessions |
| `GET` | `/auth/me` | Bearer | Current user info |
| `GET` | `/health` | — | Health check |

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "mypassword123"}'

# Use the access token
curl http://localhost:3000/auth/me \
  -H "Authorization: Bearer <accessToken>"
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | — |
| `JWT_ACCESS_SECRET` | Signing secret for access tokens | — |
| `JWT_REFRESH_SECRET` | Signing secret for refresh tokens | — |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `PORT` | HTTP port | `3000` |

See `.env.example` for a ready-to-copy template.
