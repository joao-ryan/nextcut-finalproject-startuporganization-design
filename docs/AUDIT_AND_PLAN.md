# NextCut – Auditoria Técnica (Frontend) e Plano de Backend

## 1. Escopo auditado
Frontend Next.js (pasta `frontend/`) analisado: `types/domain.ts`, `lib/saas.ts`, `lib/nextcut-repository.ts`, `components/NextCutStoreProvider.tsx`, `lib/profile.ts`, `app/api/account/profile/route.ts`, rotas `app/api/*`, `BACKEND_INTEGRATION.md`, `implementation_plan.md`.

## 2. Stack atual do frontend
- Next.js 15 / React 19 / TypeScript.
- Estado local via `LocalStorageNextCutRepository` (`nextcut_saas_db_v2`) ou REST via `RestApiNextCutRepository` quando `NEXT_PUBLIC_DATA_SOURCE=api`.
- Auth atual: Clerk (middleware + rotas `/api/auth/*` e `/api/account/*`). **Conflito com requisito**: backend deve usar Supabase Auth.

## 3. Entidades e estado (contrato)
`NextCutDatabaseState` (versionado): `shop`, `services[]`, `coupons[]`, `barbers[]`, `clients[]`, `blockedTimeSlots[]`, `activeReservation`, `reservationsHistory[]`, `appointments[]`, `transactions[]`, `notifications[]`, `chatThreads[]`, `lastUpdatedIso`.

Entidades: Shop, Service/Catalog, Coupon, Barber, Client (CRM/fidelidade), Appointment, Reservation (ativa/histórico + review), Transaction/Finance, Notification, ChatThread/ChatMessage, BlockedSlot.

## 4. Regras de negócio identificadas (devem ser server-side)
- Checkout: desconto fixo/percentual, cupom ativo, limite ao subtotal.
- Booking: cria reserva ativa + appointment + transação + notificação; atualiza/cria cliente; +50 pontos; recalcula tier.
- Fidelidade: Silver 0-499, Gold 500-1499, Platinum 1500-2999, Diamond 3000+.
- Comissão: percentual do barbeiro sobre valor líquido.
- Agenda: bloqueio/desbloqueio slot; promoção appointment->cadeira ao vivo; avanço/cancelamento de estágio.
- Conflitos: impedir double-booking (transação/constraint).
- Financeiro: status paid/pending/refunded; exclusão/atualização.
- Review: atualiza rating/reviewCount da shop com base em reviews.
- Mensagens: thread por barbeiro, envio, marcar lida; notificações read-all/clear.

## 5. Contrato REST esperado pelo frontend (NextCutRepository)
Base `/api/v1`:
- `GET /bootstrap`
- `PUT /bootstrap`
- `POST /bootstrap/reset`
- `POST /bootstrap/demo`
- `PATCH /shop`
- `POST /bookings`
- `PATCH /reservations/active/stage` `{nextStage}`
- `POST /reservations/active/cancel`
- `POST /reservations/:id/review`
- `PATCH /appointments/:id/reminder`
- `PATCH /appointments/:id/status` `{status}`
- `POST /appointments/:id/promote`
- `DELETE /appointments/:id`
- `POST /services` / `PATCH /services/:id/toggle` / `DELETE /services/:id`
- `POST /coupons` / `PATCH /coupons/:id/toggle` / `DELETE /coupons/:id`
- `POST /clients` / `DELETE /clients/:id`
- `POST /barbers` / `PATCH /barbers/:id/status` `{status}` / `DELETE /barbers/:id`
- `POST /schedule/slots/toggle` `{time}`
- `PATCH /finance/transactions/:id` `{status}` / `DELETE /finance/transactions/:id`
- `POST /messages/threads` `{barberId, contextLabel}` => `{state, threadId}`
- `POST /messages/threads/:id` `{text,sender}`
- `PATCH /messages/threads/:id/read`
- `POST /notifications/read-all`
- `DELETE /notifications`
- `GET /health` (infra)

## 6. Decisões de arquitetura
- Backend: Node.js + TypeScript + Express + Supabase/Postgres + Zod + Pino + Vitest/Supertest.
- Clean Architecture modular por domínio: routes/controllers/use-cases/repositories/interfaces/validators.
- Multi-tenancy por `shop_id` resolvido via `shop_memberships` do usuário autenticado (nunca confiar em shop_id do cliente).
- RBAC: superadmin/owner/admin/barber/client.
- RLS no Postgres + validação server-side.
- Persistência normalizada em Postgres; endpoint bootstrap monta snapshot compatível com frontend.
- Auth: Supabase Auth (JWT Bearer validado no Express). Frontend receberá adaptação mínima de integração para usar backend/Supabase (sem mudança visual).

## 7. Riscos / adaptações
- Front usa Clerk hoje: será necessária adaptação mínima de integração auth no frontend para funcionar com Supabase.
- Front espera snapshot completo em mutações: backend retornará estado atualizado do tenant.
- Sem credenciais Supabase no ambiente: fornecer `.env.example`, migrations, e backend pronto para conectar; testes locais usarão mocks onde necessário.
