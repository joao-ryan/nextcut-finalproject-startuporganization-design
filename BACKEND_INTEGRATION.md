# NextCut — Guia de Integração de Backend & Banco de Dados

O front-end do **NextCut** (App do Cliente + Painel SaaS Administrativo) inicia **100% zerado (`createInitialSeedState()`)**, sem dados fictícios pré-cadastrados, e possui **CRUD completo** pronto para você conectar seu **Backend (REST / Server Actions)** e **Banco de Dados (PostgreSQL, Supabase, Drizzle, Prisma ou Firebase)** sem alterar nenhum componente visual.

---

## 1. Arquitetura Desacoplada (Ponto Único de Troca)

- **Contratos & Tipos (`types/domain.ts`)**: Define todas as entidades normalizadas (`ShopSettings`, `BarberMemberRecord`, `CatalogServiceRecord`, `CouponRecord`, `ClientCustomerRecord`, `ReservationItem`, `TransactionRecord`, `NotificationRecord`, `ChatThreadRecord`, além dos inputs de criação/edição).
- **Regras de Negócio Puras (`lib/saas.ts`)**: Toda lógica de cálculo (`$0` inicial, KPIs, gráfico semanal de 7 dias, comissões, checkout com cupons, tiers de fidelidade `Silver / Gold / Platinum / Diamond`, promoções de agenda para cadeira ao vivo) fica isolada em funções puras e testáveis.
- **Repositório (`lib/nextcut-repository.ts`)**: Expõe `INextCutRepository` com duas implementações intercambiáveis:
  1. `LocalStorageNextCutRepository` (padrão imediato no navegador com chave versionada `nextcut_saas_db_v2`).
  2. `RestApiNextCutRepository` (ativada automaticamente quando `NEXT_PUBLIC_DATA_SOURCE=api`).
- **Store Global (`components/NextCutStoreProvider.tsx`)**: Sincroniza em tempo real todas as telas do **App Cliente** e do **Painel SaaS**.

---

## 2. Como Migrar do Front-end Local para o Seu Backend

1. Configure as variáveis de ambiente em `.env`:

```env
NEXT_PUBLIC_DATA_SOURCE=api
NEXT_PUBLIC_API_BASE_URL=/api/v1
DATABASE_URL=postgresql://usuario:senha@host:5432/nextcut
```

2. Implemente as rotas REST abaixo em `app/api/v1/*` (ou aponte `NEXT_PUBLIC_API_BASE_URL` para seu servidor Express/Fastify/NestJS).
3. Consulte o status da camada em `GET /api/v1/health`.
4. Use a aba **Barbearia & Backend** dentro do **Painel SaaS** para:
   - Configurar o perfil oficial da barbearia (`name`, `tagline`, `address`, `cityState`, `phone`, `openHoursLabel`, `lat/lng`).
   - Exportar/Importar snapshots completos JSON (`NextCutDatabaseState`) para popular ou migrar ambientes rapidamente.

---

## 3. Contrato Completo de Endpoints REST (`RestApiNextCutRepository`)

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/v1/bootstrap` | Carrega `NextCutDatabaseState` (estado zerado inicial ou salvo no banco) |
| `PUT` | `/api/v1/bootstrap` | Importa/sobrescreve um snapshot JSON completo do estado |
| `POST` | `/api/v1/bootstrap/reset` | Zera todos os registros da barbearia para começar do zero |
| `POST` | `/api/v1/bootstrap/demo` | Carrega opcionalmente um conjunto de dados de exemplo |
| `PATCH` | `/api/v1/shop` | Atualiza perfil, endereço, telefone, horários e GPS da barbearia |
| `POST` | `/api/v1/bookings` | Cria agendamento, reserva ativa, transação, notificação e fidelidade CRM |
| `PATCH` | `/api/v1/reservations/active/stage` | Atualiza etapa da cadeira (`reservado`, `aguardo`, `processo`, `finalizado`) |
| `POST` | `/api/v1/reservations/active/cancel` | Cancela reserva ativa e arquiva no histórico |
| `POST` | `/api/v1/reservations/:id/review` | Salva avaliação (1–5), tags de feedback, comentário e recalcula nota |
| `PATCH` | `/api/v1/appointments/:id/reminder` | Alterna lembrete do agendamento |
| `PATCH` | `/api/v1/appointments/:id/status` | Altera status (`scheduled`, `waiting`, `canceled`) |
| `POST` | `/api/v1/appointments/:id/promote` | Coloca agendamento na **Cadeira ao Vivo** (`aguardo`) |
| `DELETE` | `/api/v1/appointments/:id` | Exclui agendamento definitivamente |
| `POST` | `/api/v1/services` | Cria ou edita serviço do catálogo e Tabela de Preços |
| `PATCH` | `/api/v1/services/:id/toggle` | Ativa/pausa serviço no catálogo |
| `DELETE` | `/api/v1/services/:id` | Exclui serviço do catálogo |
| `POST` | `/api/v1/coupons` | Cria ou edita cupom de desconto |
| `PATCH` | `/api/v1/coupons/:id/toggle` | Ativa/desativa cupom |
| `DELETE` | `/api/v1/coupons/:id` | Exclui cupom |
| `POST` | `/api/v1/clients` | Cadastra ou edita cliente no CRM (nível, pontos, observações) |
| `DELETE` | `/api/v1/clients/:id` | Exclui cliente do CRM |
| `POST` | `/api/v1/barbers` | Cadastra ou edita barbeiro (bio, experiência, horários, @instagram, comissão %) |
| `PATCH` | `/api/v1/barbers/:id/status` | Atualiza disponibilidade (`available`, `busy`, `off`) |
| `DELETE` | `/api/v1/barbers/:id` | Remove barbeiro da equipe |
| `POST` | `/api/v1/schedule/slots/toggle` | Bloqueia/desbloqueia horário na agenda global |
| `PATCH` | `/api/v1/finance/transactions/:id` | Atualiza status financeiro (`paid`, `pending`, `refunded`) |
| `DELETE` | `/api/v1/finance/transactions/:id` | Exclui lançamento financeiro |
| `POST` | `/api/v1/messages/threads` | Inicia/abre conversa direta entre cliente e barbeiro |
| `POST` | `/api/v1/messages/threads/:id` | Envia mensagem (`sender: 'user' | 'shop'`) |
| `PATCH` | `/api/v1/messages/threads/:id/read` | Marca mensagens da thread como lidas |
| `POST` | `/api/v1/notifications/read-all` | Marca todas as notificações como lidas |
| `DELETE` | `/api/v1/notifications` | Limpa todas as notificações do cliente |

---

## 4. Schema Sugerido (PostgreSQL / Drizzle / Prisma)

```sql
CREATE TABLE barber_shops (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  address TEXT NOT NULL,
  city_state TEXT NOT NULL,
  phone TEXT NOT NULL,
  open_hours_label TEXT NOT NULL,
  rating NUMERIC(2,1) DEFAULT 0,
  review_count INT DEFAULT 0,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  hero_image_src TEXT NOT NULL
);

CREATE TABLE barber_members (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES barber_shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  category TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  bio TEXT NOT NULL,
  experience_years INT DEFAULT 0,
  working_hours_label TEXT NOT NULL,
  instagram_handle TEXT,
  tags_json JSONB DEFAULT '[]'::jsonb,
  commission_percent INT DEFAULT 50,
  starting_price INT DEFAULT 20,
  status TEXT DEFAULT 'available',
  avatar_src TEXT NOT NULL
);

CREATE TABLE services (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES barber_shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  duration_minutes INT NOT NULL,
  standard_price INT NOT NULL,
  vip_price INT NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  popular BOOLEAN DEFAULT FALSE
);

CREATE TABLE coupons (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES barber_shops(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('fixed', 'percent')),
  value INT NOT NULL,
  label TEXT NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  usage_count INT DEFAULT 0,
  expires_at_label TEXT NOT NULL
);

CREATE TABLE clients (
  id TEXT PRIMARY KEY,
  auth_user_id TEXT, -- Clerk userId ou ID da sessão
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  member_level TEXT NOT NULL DEFAULT 'silver',
  points INT NOT NULL DEFAULT 0,
  total_visits INT NOT NULL DEFAULT 0,
  no_show_count INT NOT NULL DEFAULT 0,
  total_spent INT NOT NULL DEFAULT 0,
  preferred_style TEXT,
  notes TEXT
);

CREATE TABLE appointments (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES barber_shops(id),
  client_id TEXT REFERENCES clients(id),
  barber_id TEXT REFERENCES barber_members(id),
  title TEXT NOT NULL,
  date_label TEXT NOT NULL,
  time_label TEXT NOT NULL,
  status TEXT NOT NULL,
  reminder_enabled BOOLEAN DEFAULT TRUE
);

CREATE TABLE reservations (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES barber_shops(id),
  barber_id TEXT REFERENCES barber_members(id),
  client_id TEXT REFERENCES clients(id),
  stage TEXT NOT NULL,
  attendance TEXT NOT NULL,
  date_time_label TEXT NOT NULL,
  duration_minutes INT NOT NULL,
  discount INT DEFAULT 0,
  total INT NOT NULL,
  payment_method TEXT NOT NULL,
  review_rating INT,
  review_tags_json JSONB,
  review_comment TEXT
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  reservation_id TEXT REFERENCES reservations(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  barber_name TEXT NOT NULL,
  service_summary TEXT NOT NULL,
  method TEXT NOT NULL,
  gross_amount INT NOT NULL,
  discount_amount INT DEFAULT 0,
  net_amount INT NOT NULL,
  commission_amount INT DEFAULT 0,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE chat_threads (
  id TEXT PRIMARY KEY,
  barber_id TEXT REFERENCES barber_members(id),
  participant_name TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  role_label TEXT NOT NULL,
  unread_count INT DEFAULT 0
);

CREATE TABLE chat_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('user', 'shop')),
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 5. Mapeamento com Autenticação (Clerk / Auth)

- O perfil do cliente (`lib/profile.ts` e `app/api/account/profile/route.ts`) já persiste `fullName`, `email`, `phone`, `location`, **`preferredStyle`**, `memberLevel`, `memberPoints`, `notificationsEnabled` e `avatarUrl`.
- Ao integrar o backend, vincule `user.id` do Clerk (ou seu provedor JWT) ao campo `clients.auth_user_id` para sincronizar automaticamente pontos, nível de fidelidade (`0–499: Silver`, `500–1499: Gold`, `1500–2999: Platinum`, `3000+: Diamond`) e preferência de corte entre dispositivos.
