# Local development

## Prerequisites
- Java 21 (Temurin recommended) — the Maven wrapper downloads Maven itself
- Docker Desktop (Compose v2)
- Node 22 + pnpm (`corepack enable`) for the front-ends

## Ports
Vivu uses non-default host ports so it can run next to other projects. Override them in `.env` (see `.env.example`).

| Service | Host port | Notes |
|---|---|---|
| API | 8080 | Swagger UI `/swagger-ui.html`, health `/actuator/health` |
| PostgreSQL 17 | 5442 | db/user/password `vivu` |
| Redis 7 | 6389 | rate limiting |
| Mailpit SMTP / UI | 1035 / 8035 | every e-mail the API sends lands here |
| Website (Next.js) | 3000 | |
| Back office (Vite) | 5173 | Extranet + Admin |

## Profiles
| Profile | Effect |
|---|---|
| *(none)* | Production-like: schema migrations only, logs at INFO, no mail unless `spring.mail.host` is set |
| `dev` | Adds demo seed data (`db/seed`), Mailpit SMTP, DEBUG logs for `com.vivu` |

## Common tasks
```bash
docker compose up -d                                   # infra only
cd apps/api && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
./mvnw spring-boot:test-run                            # API against throw-away Testcontainers (no compose needed)
docker compose --profile app up -d --build             # everything in containers
docker compose down -v                                 # stop and wipe the database
```

## Configuration (environment variables)
| Variable | Default | Purpose |
|---|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | local compose | PostgreSQL |
| `REDIS_HOST`, `REDIS_PORT` | localhost / 6389 | Redis |
| `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY` | *(ephemeral)* | PEM RSA keys; **required in production** |
| `CORS_ORIGINS` | local front-ends | Also the allow-list for payment return URLs |
| `PUBLIC_BASE_URL` | http://localhost:8080 | Used in gateway redirect/return URLs |
| `SANDBOX_PAYMENT_SECRET` | dev value | HMAC key of the simulated gateway |
| `VNPAY_ENABLED`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | disabled | VNPay sandbox credentials (sandbox.vnpayment.vn) |

## Troubleshooting
- **"port is already allocated"** — another project uses the port; set `POSTGRES_PORT`/`REDIS_PORT`/… in `.env`.
- **Integration tests fail to start** — Docker Desktop is not running (Testcontainers needs it).
- **"Schema validation: wrong column type"** — an entity and a migration disagree; fix with a new migration.
- **Everyone is logged out after restart** — expected in dev: JWT keys are ephemeral unless configured.
