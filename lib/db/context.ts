/**
 * context.ts
 * ----------
 * Defines BusinessContext — a plain, typed data object that API routes
 * populate from Supabase (async) and then hand to engines (synchronous).
 *
 * The MockStore.hydrateFromContext() method accepts this type and bulk-loads
 * it into the in-memory singleton so all synchronous engines can run
 * unchanged for the duration of one server-side request.
 */

import {
  User,
  Business,
  Product,
  InventoryEvent,
  Supplier,
  Customer,
  Sale,
  Transaction,
  Expense,
  Receivable,
  Payable,
  Scenario,
  Forecast,
  RiskEvent,
  HealthScoreSnapshot,
  FinanceReadinessSnapshot,
  AIConversation,
  AIMessage,
  AIRecommendation,
  Notification,
} from './types';

export interface BusinessContext {
  users: User[];
  businesses: Business[];
  products: Product[];
  inventory_events: InventoryEvent[];
  suppliers: Supplier[];
  customers: Customer[];
  sales: Sale[];
  transactions: Transaction[];
  expenses: Expense[];
  receivables: Receivable[];
  payables: Payable[];
  scenarios: Scenario[];
  forecasts: Forecast[];
  risk_events: RiskEvent[];
  health_scores: HealthScoreSnapshot[];
  readiness_scores: FinanceReadinessSnapshot[];
  conversations: AIConversation[];
  messages: AIMessage[];
  recommendations: AIRecommendation[];
  notifications: Notification[];
}

/** Empty context — useful as a baseline for partial hydration. */
export function emptyContext(): BusinessContext {
  return {
    users: [],
    businesses: [],
    products: [],
    inventory_events: [],
    suppliers: [],
    customers: [],
    sales: [],
    transactions: [],
    expenses: [],
    receivables: [],
    payables: [],
    scenarios: [],
    forecasts: [],
    risk_events: [],
    health_scores: [],
    readiness_scores: [],
    conversations: [],
    messages: [],
    recommendations: [],
    notifications: [],
  };
}
