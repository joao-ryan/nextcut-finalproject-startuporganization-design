# NextCut Backend

API REST (Node.js + TypeScript + Express + Supabase/PostgreSQL) para o SaaS NextCut.

## Stack
- Node.js + TypeScript + Express
- Supabase (Auth + Postgres + RLS)
- Zod, Pino, Vitest/Supertest
- Migrations em `supabase/migrations`

## Setup
1. Crie um projeto no Supabase.
2. Copie `.env.example` para `.env` e preencha as chaves.
3. Aplique as migrations em `supabase/migrations` (SQL Editor ou Supabase CLI).
4. Instale e rode:

```bash
npm install
npm run dev
```

API: `http://localhost:4000/api/v1` (health: `/api/v1/health`).

## Auth
- `POST /api/v1/auth/register` { fullName, email, password, phone? }
- `POST /api/v1/auth/login` { email, password } -> retorna `session.access_token`
- `GET /api/v1/auth/me` (Bearer token)
- O frontend (modo API) guarda o token em `localStorage` (`nextcut_access_token`) e envia `Authorization: Bearer <token>`.

O primeiro usuário registrado cria automaticamente uma `shop` e membership `owner` (bootstrap do tenant).

## Contrato (compatível com frontend)
- `GET /bootstrap` -> `NextCutDatabaseState`
- `PUT /bootstrap` (501 por segurança; use endpoints de domínio)
- `POST /bootstrap/reset`
- `POST /bootstrap/demo` (501 no backend; use demo local do frontend)
- `PATCH /shop`
- `POST /bookings`
- `PATCH /reservations/active/stage`
- `POST /reservations/active/cancel`
- `POST /reservations/:id/review`
- `PATCH /appointments/:id/reminder|status`, `POST /appointments/:id/promote`, `DELETE /appointments/:id`
- CRUD/toggles: `/services`, `/coupons`, `/clients`, `/barbers`
- `POST /schedule/slots/toggle`
- `PATCH/DELETE /finance/transactions/:id`
- Mensagens: `/messages/threads`, `/messages/threads/:id`, `/messages/threads/:id/read`
- Notificações: `/notifications/read-all`, `DELETE /notifications`

## Multi-tenancy / RBAC / RLS
- Tenant resolvido por membership do usuário autenticado (`shop_memberships`); `shop_id` do client nunca é confiável.
- Roles: `superadmin`, `owner`, `admin`, `barber`, `client`.
- RLS habilitado em todas as tabelas (policies em `202604090003_rls.sql`).
- Backend usa `SUPABASE_SERVICE_ROLE_KEY` apenas no servidor; frontend usa apenas URL/anon (quando aplicável).

## Regras de negócio
- Booking: valida barbeiro/serviços, impede conflito (barbeiro/data/hora não cancelado), calcula desconto server-side, cria reserva+appointment+transação+notificação, credita +50 pontos e recalcula tier (Silver 0-499 / Gold 500-1499 / Platinum 1500-2999 / Diamond 3000+), comissão por percentual do barbeiro.
- Transição de estágio/cancelamento, avaliação (recalcula rating da loja), bloqueio de horário, mensagens/notificações.

## Testes
```bash
npm run typecheck
npm test
npm run build
```

## Deploy (Render)
- `render.yaml` incluso. Configure env vars (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGIN`).
- Health check: `/api/v1/health`.

## Frontend (integração mínima)
No `frontend/.env.local`:
```
NEXT_PUBLIC_DATA_SOURCE=api
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1
```
O frontend passa a usar `ApiAuthAdapter` (Supabase Auth via backend) e envia Bearer token nas requests.
