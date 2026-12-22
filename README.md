# Prowider – Lead Generation & Automatic Provider Allocation System

Prowider is a full-stack lead management platform built using Next.js, TypeScript, PostgreSQL and Prisma ORM. It accepts customer service requests and automatically distributes leads among eligible service providers based on allocation rules, monthly quotas and persistent rotation.

## Features

- Customer service request form.
- PostgreSQL database integration using Prisma ORM.
- Duplicate lead prevention using mobile number and service type.
- Automatic allocation of exactly three providers per lead.
- Mandatory provider selection and fair round-robin rotation.
- Monthly provider quota management (10 leads per provider).
- Inactive provider and quota exhaustion handling.
- Pending allocation tracking and retry.
- Provider dashboard with search, filtering and pagination.
- Automatic dashboard updates through polling.
- Subscription and payment webhook simulation.
- HMAC-SHA256 webhook signature validation.
- Duplicate payment event protection.
- Notification failure simulation and retry.
- Protected test tools dashboard.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Frontend and backend |
| React | User interface |
| TypeScript | Application development |
| PostgreSQL | Database |
| Prisma ORM | Database access |
| Node.js | Runtime |
| PowerShell | API testing |

## Project Structure

```text
prowider-app/
├── app/
│   ├── api/
│   │   ├── allocations/
│   │   ├── dashboard/
│   │   ├── leads/
│   │   ├── subscribe/
│   │   ├── test-tools/
│   │   └── webhook/
│   ├── dashboard/
│   ├── request-service/
│   └── test-tools/
├── lib/
│   ├── allocation.ts
│   └── prisma.ts
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.cjs
├── .env.example
├── prisma.config.ts
└── package.json
```

## Database Design

PostgreSQL is used for persistent storage.

Main database models:

- Service
- Provider
- ProviderService
- Lead
- LeadAssignment
- ProviderMonthlyQuota
- AllocationRotation
- Subscription
- PaymentEvent
- NotificationLog

Unique constraints prevent duplicate leads, duplicate provider assignments, duplicate monthly quota records and duplicate payment events.

## Provider Allocation Rules

Three providers are assigned to every successfully allocated lead.

| Service | Mandatory providers | Remaining providers |
|---|---|---|
| Service 1 | Provider 1 | 2, 3, 4 |
| Service 2 | Provider 5 | 6, 7, 8 |
| Service 3 | Providers 1 and 4 | 2, 3, 5, 6, 7, 8 |

Additional rules:

- Each provider has a monthly quota of 10 leads.
- Remaining providers are selected using persistent round-robin rotation.
- Inactive providers are excluded.
- A lead remains pending if a mandatory provider is unavailable or has exhausted the monthly quota.
- Database transactions and PostgreSQL advisory locking protect allocation consistency.

## Application Pages

| Route | Description |
|---|---|
| `/` | Home page |
| `/request-service` | Customer service request form |
| `/dashboard` | Provider allocation and lead dashboard |
| `/test-tools` | Protected testing dashboard |

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/leads` | Submit a customer lead |
| GET | `/api/dashboard` | Retrieve dashboard information |
| GET | `/api/leads/dashboard` | Retrieve lead dashboard data |
| POST | `/api/allocations/retry` | Retry pending allocations |
| POST | `/api/allocations` | Process pending allocations |
| POST | `/api/subscribe` | Create a pending subscription |
| POST | `/api/webhook/payment-success` | Process payment webhook events |
| GET/POST | `/api/test-tools` | Protected testing operations |

## Payment Webhook Security

Payment simulation uses HMAC-SHA256 signature verification.

- Valid successful payments activate subscriptions.
- Failed payments update subscription status.
- Invalid signatures are rejected.
- Duplicate external payment event IDs are prevented through a database unique constraint.
- Payment events are stored for tracking.

The payment integration is a simulation and does not process real payments.

## Notification Handling

Notification delivery is simulated.

Failed notification records are retained and can be retried. Successful simulated retries update notification status without recreating lead assignments.

No real email or SMS delivery is configured.

## Installation and Setup

### Requirements

- Node.js
- npm
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/Darshan-592/Prowider.git
cd Prowider
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file using `.env.example` as a reference.

Configure:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/prowider_db"
PAYMENT_WEBHOOK_SECRET="your-webhook-secret"
TEST_TOOLS_PASSWORD="your-test-tools-password"
```

Use your own PostgreSQL credentials and strong secrets. Never commit `.env` to GitHub.

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 5. Apply database migrations

```bash
npx prisma migrate deploy
```

### 6. Seed initial data

```bash
node prisma/seed.cjs
```

The seed initializes three services, eight providers, their service mappings and monthly allocation rotation records.

### 7. Start the development server

```bash
npm run dev
```

Open:

http://localhost:3000

## Testing

The protected test tools dashboard supports:

- Generating test leads.
- Retrying pending allocations.
- Simulating successful payments.
- Simulating failed payments.
- Testing duplicate payment events.
- Testing invalid webhook signatures.
- Simulating notification failures.
- Retrying failed notifications.
- Viewing provider quotas and pending allocations.

Production compilation can be checked using:

```bash
npm run build
```

## GitHub Repository

https://github.com/Darshan-592/Prowider

## Project Objective

The objective of Prowider is to demonstrate a reliable lead generation and automatic provider distribution platform with persistent database storage, quota management, fair allocation, payment webhook security and failure recovery.