# Prowider – Lead Generation and Automatic Distribution System

## 1. Project Overview

Prowider is a full-stack lead generation platform that collects customer service requests and automatically distributes leads among registered service providers based on predefined allocation rules, monthly quotas, and provider availability.

## 2. Technology Stack

- Frontend: Next.js, React, TypeScript
- Backend: Next.js API Routes
- Database: PostgreSQL
- ORM: Prisma
- Deployment: Vercel
- Database Hosting: Neon PostgreSQL

## 3. Main Features

- Customer lead submission.
- Duplicate lead prevention using mobile number and service.
- Automatic distribution of each lead to three providers.
- Mandatory provider allocation rules.
- Fair rotation among eligible providers.
- Monthly provider quota management.
- Pending allocation when mandatory providers are unavailable or reach quota.
- Provider dashboard with search, filters, and pagination.
- Automatic dashboard refresh.
- Subscription and payment webhook simulation.
- Payment signature validation and duplicate-event protection.
- Notification failure tracking and retry simulation.
- Protected testing dashboard.

## 4. Allocation Rules

Each successfully allocated lead is assigned to exactly three providers.

| Service | Mandatory Providers | Additional Providers |
|---|---|---|
| Service 1 | Provider 1 | Any two of Providers 2, 3, 4 |
| Service 2 | Provider 5 | Any two of Providers 6, 7, 8 |
| Service 3 | Providers 1 and 4 | Any one of Providers 2, 3, 5, 6, 7, 8 |

Each provider has a monthly quota of 10 leads.

The system uses persistent rotation and database transactions to manage allocation. If a mandatory provider is unavailable or has exhausted their quota, the lead remains pending for later allocation.

## 5. Database Design

The application uses PostgreSQL with Prisma ORM.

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

Unique constraints help prevent duplicate customer requests, duplicate provider assignments, duplicate payment events, and duplicate notification records.

## 6. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/leads` | Submit a customer lead |
| GET | `/api/dashboard` | Retrieve dashboard data |
| POST | `/api/subscribe` | Create a subscription |
| POST | `/api/webhook/payment-success` | Process payment webhook events |
| GET/POST | `/api/test-tools` | Testing and monitoring |
| POST | `/api/allocations/retry` | Retry pending allocations |

## 7. Payment Webhook Security

The payment webhook uses HMAC SHA-256 signature validation.

It supports:
- Successful payment simulation.
- Failed payment simulation.
- Invalid signature rejection.
- Duplicate webhook event protection.
- Subscription activation after successful payment verification.

## 8. Testing

The protected Test Tools dashboard provides:

- Generation of 1, 10, and 20 test leads.
- Payment webhook simulations.
- Provider quota monitoring.
- Pending allocation retries.
- Notification failure and retry simulations.

Notification delivery is simulated. No real email or SMS messages are sent.

The 20-lead test was run sequentially. True simultaneous 20-request concurrency testing remains to be verified.

## 9. Environment Variables

Create a `.env` file using these variables:

```env
DATABASE_URL="your-postgresql-connection-string"
PAYMENT_WEBHOOK_SECRET="your-webhook-secret"
TEST_TOOLS_PASSWORD="your-test-tools-password"
```

Never commit `.env` or expose database credentials.

## 10. Local Setup

Clone the repository:

```bash
git clone https://github.com/Darshan-592/Prowider.git
cd Prowider
```

Install dependencies:

```bash
npm install
```

Configure the environment variables in `.env`.

Generate Prisma Client:

```bash
npx prisma generate
```

Apply database migrations:

```bash
npx prisma migrate deploy
```

Start the application:

```bash
npm run dev
```

Open `http://localhost:3000`.

## 11. Live Demo

**Production URL:** https://prowider-puce.vercel.app

**GitHub Repository:** https://github.com/Darshan-592/Prowider

## 12. Conclusion

Prowider demonstrates full-stack development using Next.js, PostgreSQL, Prisma, automated lead distribution, provider quota management, payment webhook security, and cloud deployment.