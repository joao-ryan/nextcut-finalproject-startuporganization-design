# NextCut

> Plataforma SaaS para barbearias — agendamento, gestão, fidelidade e operação em tempo real.  
> **Monorepo** com `frontend/` (Next.js) + `backend/` (Node.js/Express + Supabase/PostgreSQL).

![Status](https://img.shields.io/badge/status-MVP%20funcional-2ea44f)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3FCF8E?logo=supabase&logoColor=white)
![License](https://img.shields.io/badge/license-private-lightgrey)

---

## Sumário

- [Visão geral](#-visão-geral)
- [Funcionalidades](#-funcionalidades)
- [Arquitetura](#-arquitetura)
- [Stack](#-stack)
- [Estrutura do projeto](#-estrutura-do-projeto)
- [Como rodar localmente](#-como-rodar-localmente)
- [Configurar Supabase (banco + auth)](#-configurar-supabase-banco--auth)
- [Variáveis de ambiente](#-variáveis-de-ambiente)
- [API (contrato)](#-api-contrato)
- [Regras de negócio](#-regras-de-negócio)
- [Segurança & multi-tenancy](#-segurança--multi-tenancy)
- [Testes](#-testes)
- [Deploy](#-deploy)
- [Troubleshooting](#-troubleshooting)
- [Roadmap / limites conhecidos](#-roadmap--limites-conhecidos)

---

## ✨ Visão geral

O **NextCut** é um SaaS para barbearias que une a experiência do cliente (agendamento) com o painel da operação (gestão). O frontend consome uma API REST versionada (`/api/v1`) e persiste o estado real no **PostgreSQL (Supabase)**, com autenticação via **Supabase Auth** e isolamento por barbearia (multi-tenant).

> Este repositório contém os dois lados do produto: a interface (`frontend/`) e a API (`backend/`).

## 🚀 Funcionalidades

- **Agendamento (booking)**: criação de reserva + appointment + transação em um fluxo único.
- **Agenda**: bloqueio/desbloqueio de horários, promoção de agendamento para a cadeira, avanço/cancelamento de estágio.
- **Catálogo**: serviços (preço/duração/categoria/ativo) e cupons (fixo/%).
- **Equipe**: barbeiros, status, comissão e especialidade.
- **Clientes (CRM)**: cadastro, histórico, pontos e nível de fidelidade.
- **Financeiro**: transações, status (pago/pendente/reembolsado), comissão.
- **Mensagens & notificações**: threads por barbeiro e notificações da operação.
- **Avaliações**: review da reserva com recálculo da nota da barbearia.
- **Painel/Bootstrap**: snapshot de estado do tenant para hidratar o app.

## 🏗 Arquitetura

```text
[ Next.js (frontend) ]
        │  HTTPS (Bearer JWT)
        ▼
[ Express API /api/v1 ]  ── validação (Zod) ── regras de negócio ── RBAC/tenant
        │
        ▼
[ Supabase ]  Auth (JWT)  +  Postgres (RLS, constraints, triggers)  +  Storage*
```

- O **tenant** (`shop_id`) é resolvido pela **membership** do usuário autenticado — o cliente nunca define o `shop_id`.
- O backend usa a **service role** apenas no servidor; o frontend nunca recebe segredos.
- Contrato de resposta pensado para o frontend: mutações retornam o estado atualizado (`NextCutDatabaseState`).

## 🧰 Stack

| Camada | Tecnologias |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS |
| Backend | Node.js >= 20, TypeScript, Express 4 |
| Banco/Auth | Supabase (PostgreSQL + Auth + RLS) |
| Validação/Log | Zod, Pino |
| Qualidade | Vitest, Supertest, ESLint, Prettier |
| Infra/Deploy | Docker, Render (`render.yaml`), Vercel (frontend), GitHub Actions (CI) |

## 📁 Estrutura do projeto

```text
.
├── frontend/                 # App Next.js (UI)
│   ├── app/                  # Rotas (App Router)
│   ├── components/           # Componentes (inclui adapters de auth/store)
│   ├── lib/                  # Domínio, regras, repositório (local/api)
│   ├── types/                # Tipos de domínio (contrato)
│   └── .env.example
├── backend/                  # API REST
│   ├── src/
│   │   ├── config/           # env, logger
│   │   ├── infra/supabase/   # client admin/anon
│   │   ├── http/             # routes, middlewares, errors, context
│   │   └── modules/          # bootstrap + shared (domain/validators/rules)
│   ├── supabase/migrations/  # 001..004 (schema, domínio, RLS, constraints)
│   ├── openapi.yaml
│   ├── Dockerfile
│   ├── render.yaml
│   └── .env.example
├── docs/                     # Auditoria e plano técnico
└── .github/workflows/        # CI do backend
```

## ⚡ Como rodar localmente

### Pré-requisitos
- **Node.js >= 20** e npm
- Um projeto **Supabase** (URL + chaves) — ou use o modo local do frontend para só ver a UI

### 1) Clonar
```bash
git clone https://github.com/SEU-USUARIO/SEU-REPO.git
cd SEU-REPO
```

### 2) Backend (API)
```bash
cd backend
cp .env.example .env   # Windows: copy .env.example .env
# preencha o .env com as chaves do Supabase (ver seção abaixo)
npm install
npm run dev
```
API: `http://localhost:4000/api/v1` · Health: `GET /api/v1/health`

### 3) Frontend
```bash
cd frontend
npm install
# crie o .env.local (ver abaixo)
npm run dev
```
App: `http://localhost:3000`

> **Modo rápido (só UI, sem banco):** no `frontend/.env.local` use `NEXT_PUBLIC_DATA_SOURCE=local` (o estado fica no `localStorage`). Para usar a API real, use `NEXT_PUBLIC_DATA_SOURCE=api`.

## 🗄 Configurar Supabase (banco + auth)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Em **Authentication > Providers**, mantenha **Email** habilitado.
3. Em **Project Settings > API**, copie: `Project URL`, a chave **publishable/anon** e a **secret/service role**.
4. Aplique as migrations (SQL Editor) **nesta ordem**:
   1. `backend/supabase/migrations/202604090001_init_nextcut.sql`
   2. `backend/supabase/migrations/202604090002_domain_tables.sql`
   3. `backend/supabase/migrations/202604090003_rls.sql`
   4. `backend/supabase/migrations/202604090004_constraints.sql`

> O primeiro usuário registrado cria automaticamente a **barbearia (shop) + membership `owner`**.

## 🔐 Variáveis de ambiente

### Backend (`backend/.env`)
| Variável | Descrição |
|---|---|
| `PORT` | Porta da API (padrão `4000`) |
| `API_PREFIX` | Prefixo da API (padrão `/api/v1`) |
| `CORS_ORIGIN` | Origem do front (ex.: `http://localhost:3000`) |
| `SUPABASE_URL` | URL do projeto (`https://<ref>.supabase.co`) |
| `SUPABASE_PUBLISHABLE_KEY` | Chave pública (publishable/anon) |
| `SUPABASE_SECRET_KEY` | Chave secreta (service role) — **SOMENTE backend** |
| `LOG_LEVEL` | `info` (padrão) |

### Frontend (`frontend/.env.local`)
| Variável | Descrição |
|---|---|
| `NEXT_PUBLIC_DATA_SOURCE` | `api` (usa backend) ou `local` (localStorage) |
| `NEXT_PUBLIC_API_BASE_URL` | ex.: `http://localhost:4000/api/v1` |

> ⚠️ **Nunca** commite `.env` nem exponha a `SUPABASE_SECRET_KEY` (ela bypassa RLS). O repositório já ignora `.env` via `.gitignore`.

## 📡 API (contrato)

Base: `/api/v1` · Auth: `Authorization: Bearer <access_token>` (Supabase).

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/auth/register` | Registro (cria tenant/owner no 1º uso) |
| POST | `/auth/login` | Login (retorna sessão/tokens) |
| GET | `/auth/me` | Usuário atual |
| GET | `/bootstrap` | Estado do tenant (snapshot) |
| POST | `/bootstrap/reset` | Reset do tenant |
| PATCH | `/shop` | Atualiza barbearia |
| POST | `/bookings` | Cria agendamento (fluxo unificado) |
| PATCH | `/reservations/active/stage` | Avança estágio |
| POST | `/reservations/active/cancel` | Cancela reserva ativa |
| POST | `/reservations/:id/review` | Avaliação |
| PATCH/POST/DELETE | `/appointments/:id/...` | Lembrete/status/promover/excluir |
| POST/PATCH/DELETE | `/services`, `/coupons`, `/clients`, `/barbers` | CRUD + toggles |
| POST | `/schedule/slots/toggle` | Bloqueio de horário |
| PATCH/DELETE | `/finance/transactions/:id` | Status/exclusão de transação |
| POST/PATCH | `/messages/...` | Threads/mensagens/leitura |
| POST/DELETE | `/notifications...` | Ler/limpar notificações |

> Contrato detalhado: [`backend/openapi.yaml`](backend/openapi.yaml). O shape de resposta segue `frontend/types/domain.ts`.

## 📐 Regras de negócio

- **Conflito de agenda**: impede double-booking (barbeiro/data/hora não cancelado) + índice único.
- **Checkout**: desconto fixo/percentual, cupom ativo, teto no subtotal (cálculo no servidor).
- **Fidelidade**: +50 pontos por booking; tiers `Silver 0–499 / Gold 500–1499 / Platinum 1500–2999 / Diamond 3000+`.
- **Comissão**: percentual do barbeiro sobre o valor líquido.
- **Avaliação**: recalcula média/contagem da barbearia.

## 🔒 Segurança & multi-tenancy

- **Auth**: Supabase Auth + JWT validado no backend (Bearer).
- **Tenant isolation**: `shop_id` resolvido por `shop_memberships` do usuário (nunca confiar no client).
- **RBAC**: `superadmin`, `owner`, `admin`, `barber`, `client`.
- **RLS** no Postgres + checagem de permissão no servidor.
- **Segredos**: `service_role` só no backend; `.env` fora do git; CORS restrito.

## ✅ Testes

```bash
cd backend
npm run typecheck   # tipos
npm test            # vitest (regras + smoke da API)
npm run build       # compila
```

## ☁️ Deploy

### Backend — Render
- Opção mais simples: **Web Service** (repo monorepo).
  - **Root Directory:** `backend`
  - **Build Command:** `npm install --include=dev && npm run build`
  - **Start Command:** `npm run start`
  - **Health Check Path:** `/api/v1/health`
- Alternativa: **Blueprint** com `backend/render.yaml` (ou Docker com `backend/Dockerfile`).
- Env vars: `NODE_ENV=production`, `API_PREFIX=/api/v1`, `CORS_ORIGIN=https://SEU-FRONT.vercel.app`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`.
- > Se o build falhar com `Cannot find type definition file for 'node'`, confirme que o Build Command inclui `--include=dev` (o Render pode omitir devDependencies quando `NODE_ENV=production`).

### Frontend — Vercel
- Root: `frontend/`.
- Env vars: `NEXT_PUBLIC_DATA_SOURCE=api`, `NEXT_PUBLIC_API_BASE_URL=https://SUA-API.onrender.com/api/v1`.

### Checklist pré-deploy
- [ ] Migrations 001–004 aplicadas no Supabase de produção
- [ ] `CORS_ORIGIN` = origem exata do front (https)
- [ ] Service role **apenas** no backend
- [ ] Registrar usuário real, criar booking e conferir dados no Supabase

## 🩺 Troubleshooting

- **`EADDRINUSE :4000`**: a porta 4000 já está em uso (outro `npm run dev` rodando). Encerre o processo da porta ou mude `PORT`.
- **401 no frontend**: confira `NEXT_PUBLIC_DATA_SOURCE=api`, `NEXT_PUBLIC_API_BASE_URL` e se o token/sessão foi gerado (login).
- **Erros de Supabase**: confirme `SUPABASE_URL`/chaves completas e que as migrations 001–004 foram aplicadas.
- **CORS**: `CORS_ORIGIN` deve ser exatamente a origem do front (protocolo + domínio + porta).

## 🗺 Roadmap / limites conhecidos

- `PUT /bootstrap` e `POST /bootstrap/demo` retornam `501` por segurança (use endpoints de domínio; reset funciona).
- Idempotência de booking: estrutura pronta no banco; conectar chave idempotente no endpoint (evolução recomendada p/ concorrência alta via RPC/transação).
- Perfil/senha/notificações no adapter de API: integração mínima (fluxo principal de booking/painel funcional).
- Rota desconhecida sob `/api/v1` pode responder `401` (guard) — ajuste de roteamento planejado.

---

Feito com cuidado para rodar de ponta a ponta. ✂️
Feito por: João Ryan Maranhão de Castro, João Werton Almeida Sampaio;
