# auth-service

> JWT authentication service with refresh token rotation, built from scratch without any auth library.

Implements the full authentication flow — registration, login, token refresh and logout — using only Express, `jsonwebtoken` and `bcryptjs`. No Passport, no Auth0, no magic. The goal is to show how each piece works: password hashing, access/refresh token separation, rotation on every refresh, and revocation stored server-side.

---

## Why this stack

| Concern | Choice | Reason |
|---|---|---|
| Runtime | Node.js 20 + TypeScript | Familiar async model; strict types prevent subtle token bugs |
| Framework | Express | Minimal surface, easy to follow the request lifecycle |
| Database | PostgreSQL 16 | Relational integrity for user/token relationships; `CASCADE` deletes on user removal |
| Password hashing | bcrypt (12 rounds) | Industry standard; cost factor configurable |
| Tokens | JWT (RS256-compatible interface, HS256 by default) | Stateless access tokens; stateful refresh tokens for revocation |
| Validation | Zod | Schema-based input validation with typed output |
| Container | Docker Compose | Starts PostgreSQL and the API together |

---

## Token design

```
Login / Register
  │
  ├── access token  (JWT, 15 min)   → returned to client, used on every request
  │                                   stateless — validated by signature only
  │
  └── refresh token (JWT, 7 days)   → stored hashed (SHA-256) in the database
                                      used only to issue a new token pair

Refresh flow
  ├── verify JWT signature
  ├── look up token hash in DB
  ├── check not revoked, not expired
  ├── revoke old token (UPDATE revoked_at)
  └── issue new access + refresh token pair  ← rotation
```

Reusing a revoked refresh token returns `401`. This detects token theft: if a legitimate client's token was stolen and rotated by an attacker, the next legitimate use will fail and the user can be forced to re-login.

---

## Project structure

```
auth-service/
├── src/
│   ├── server.ts                    # Express app, migrations on startup
│   ├── routes/auth.ts               # route definitions
│   ├── controllers/authController.ts  # request parsing, HTTP responses
│   ├── services/authService.ts      # business logic: hash, sign, rotate
│   ├── repositories/
│   │   ├── userRepository.ts        # user CRUD
│   │   └── tokenRepository.ts       # token store/find/revoke (SHA-256 hash)
│   ├── middleware/authenticate.ts   # Bearer token verification middleware
│   └── utils/
│       ├── db.ts                    # pg Pool singleton + inline migrations
│       └── jwt.ts                   # sign/verify helpers
├── .env.example
├── docker-compose.yml
└── Dockerfile
```

---

## Running locally

**Requirements:** Docker and Docker Compose.

```bash
git clone https://github.com/GabrielAugustoNC/auth-service.git
cd auth-service
docker compose up --build
```

API available at `http://localhost:3000`.

**Without Docker:**

```bash
docker compose up postgres -d

cp .env.example .env
# Edit .env — set strong secrets for JWT_ACCESS_SECRET and JWT_REFRESH_SECRET

npm install
npm run dev
```

---

## API reference

| Method | Route | Auth required | Description |
|---|---|---|---|
| `POST` | `/auth/register` | — | Create account, returns token pair |
| `POST` | `/auth/login` | — | Login, returns token pair |
| `POST` | `/auth/refresh` | — | Rotate refresh token, returns new pair |
| `POST` | `/auth/logout` | — | Revoke a specific refresh token |
| `POST` | `/auth/logout-all` | Bearer | Revoke all tokens for the current user |
| `GET` | `/auth/me` | Bearer | Return current user id and email |
| `GET` | `/health` | — | Health check |

### Register

```
POST /auth/register
Content-Type: application/json

{ "email": "user@example.com", "password": "mypassword123" }
```

**Response `201`:**

```json
{
  "user": { "id": "uuid", "email": "user@example.com" },
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiJ9..."
}
```

### Refresh token rotation

```
POST /auth/refresh
Content-Type: application/json

{ "refreshToken": "eyJhbGciOiJIUzI1NiJ9..." }
```

**Response `200`:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiJ9..."
}
```

The old refresh token is immediately revoked. Sending it again returns `401`.

### Protected endpoints

```
GET /auth/me
Authorization: Bearer <accessToken>
```

---

## Environment variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | — |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens (min 32 chars) | — |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens (min 32 chars) | — |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `PORT` | HTTP port | `3000` |

See `.env.example` for a ready-to-copy template.
