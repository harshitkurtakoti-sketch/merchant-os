# MerchantOS Supabase Database Setup & Migration Guide

MerchantOS supports persistent storage via **Supabase (PostgreSQL)** with an automated in-memory **MockStore** fallback when credentials are not configured.

---

## 1. Create a Supabase Project

1. Log in to [Supabase](https://supabase.com) and create a new project.
2. Note your database password and project region.

---

## 2. Run Database Schemas

Go to the **SQL Editor** in your Supabase Dashboard:

### Step 2.1: Run Base Schema
Open and execute the entire contents of:
`lib/db/schema.sql`

This creates all 22 foundational tables:
- `users`, `businesses`, `products`, `suppliers`, `customers`
- `sales`, `transactions`, `expenses`, `receivables`, `payables`
- `inventory_events`, `scenarios`, `forecasts`, `risk_events`
- `health_scores`, `finance_readiness_scores`
- `audit_logs`, `notifications`, `daily_aggregates`
- Base indexes and Row Level Security (RLS) policies.

### Step 2.2: Run AI & LLM Migration
Open and execute:
`lib/db/migrations/001_add_conversation_metadata.sql`

This creates/updates the tables for conversational memory and Qwen/Groq/Claude metadata:
- `ai_conversations`
- `ai_messages` (with `model`, `latency_ms`, `prompt_tokens`, `completion_tokens`, `total_tokens`)
- `ai_recommendations`
- Multi-tenant Row Level Security (RLS) policies and query indexes.

---

## 3. Configure Environment Variables

Create or update `.env.local` in the root of your project:

```env
# Groq API (Fast Llama-3.3 70B Engine)
GROQ_API_KEY=gsk_...

# Anthropic Claude API (Claude 3.5 Sonnet)
ANTHROPIC_API_KEY=sk-ant-...

# Supabase Credentials (from Project Settings -> API)
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Note:** `SUPABASE_SERVICE_ROLE_KEY` is required for server-side Next.js API route handlers to perform background batch operations, audit log insertions, and database hydration.

---

## 4. Architecture & Persistence Flow

```
+-------------------------------------------------------------------+
|                        Frontend UI / API Route                    |
+---------------------------------+---------------------------------+
                                  |
               fetchBusinessContext(business_id)
                                  |
                                  v
+-------------------------------------------------------------------+
|              Supabase PostgreSQL Repository Layer                 |
|             (lib/db/supabase_repository.ts)                      |
+---------------------------------+---------------------------------+
                                  |
                     Hydrates BusinessContext
                                  |
                                  v
+-------------------------------------------------------------------+
|               Deterministic Computing Engines (Sync)              |
|   - Financial Health       - Digital Twin      - Commerce Margin  |
|   - Loan Simulation        - Time Machine      - Procurement      |
+---------------------------------+---------------------------------+
                                  |
                 Computed Snapshots & Decisions
                                  |
                                  v
+-------------------------------------------------------------------+
|     Supabase Persistence (upsertHealthScore, AI Messages, etc.)   |
+-------------------------------------------------------------------+
```

---

## 5. Verification Checklist

1. Start development server:
   ```bash
   npm run dev
   ```
2. Navigate to `http://localhost:3000/dashboard`
3. Ask a question to the AI Co-Pilot under `/dashboard/agent`.
4. Check Supabase Dashboard `ai_conversations` and `ai_messages` tables — you will see the conversation and LLM token/latency metadata stored.
5. Create a manual transaction or product in `/dashboard/commerce` — it will immediately insert into the Supabase database.
