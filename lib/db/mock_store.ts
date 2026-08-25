import {
  Business,
  User,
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
  AuditLog,
  Notification,
  AIMessage,
  AIConversation,
  AIRecommendation
} from './types';
import type { BusinessContext } from './context';

export class MockStore {
  public users: User[] = [];
  public businesses: Business[] = [];
  public products: Product[] = [];
  public inventory_events: InventoryEvent[] = [];
  public suppliers: Supplier[] = [];
  public customers: Customer[] = [];
  public sales: Sale[] = [];
  public transactions: Transaction[] = [];
  public expenses: Expense[] = [];
  public receivables: Receivable[] = [];
  public payables: Payable[] = [];
  public scenarios: Scenario[] = [];
  public forecasts: Forecast[] = [];
  public risk_events: RiskEvent[] = [];
  public health_scores: HealthScoreSnapshot[] = [];
  public readiness_scores: FinanceReadinessSnapshot[] = [];
  public conversations: AIConversation[] = [];
  public messages: AIMessage[] = [];
  public recommendations: AIRecommendation[] = [];
  public audit_logs: AuditLog[] = [];
  public notifications: Notification[] = [];

  private static instance: MockStore;

  public static getInstance(): MockStore {
    if (!MockStore.instance) {
      MockStore.instance = new MockStore();
      MockStore.instance.loadFromDisk();
      MockStore.instance.ensureInitialized();
    }
    return MockStore.instance;
  }

  public reset() {
    this.users = [];
    this.businesses = [];
    this.products = [];
    this.inventory_events = [];
    this.suppliers = [];
    this.customers = [];
    this.sales = [];
    this.transactions = [];
    this.expenses = [];
    this.receivables = [];
    this.payables = [];
    this.scenarios = [];
    this.forecasts = [];
    this.risk_events = [];
    this.health_scores = [];
    this.readiness_scores = [];
    this.conversations = [];
    this.messages = [];
    this.recommendations = [];
    this.audit_logs = [];
    this.notifications = [];
    this.saveToDisk();
  }

  /**
   * Persist current store state to disk (server-side only).
   */
  public saveToDisk(): void {
    if (typeof window !== 'undefined') return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { saveStoreToDisk } = require('./disk_store') as typeof import('./disk_store');
      saveStoreToDisk({
        users: this.users,
        businesses: this.businesses,
        products: this.products,
        inventory_events: this.inventory_events,
        suppliers: this.suppliers,
        customers: this.customers,
        sales: this.sales,
        transactions: this.transactions,
        expenses: this.expenses,
        receivables: this.receivables,
        payables: this.payables,
        scenarios: this.scenarios,
        forecasts: this.forecasts,
        risk_events: this.risk_events,
        health_scores: this.health_scores,
        readiness_scores: this.readiness_scores,
        conversations: this.conversations,
        messages: this.messages,
        recommendations: this.recommendations,
        audit_logs: this.audit_logs,
        notifications: this.notifications,
      });
    } catch (err) {
      console.warn('[MockStore:saveToDisk]', err);
    }
  }

  /**
   * Load store state from disk (server-side only).
   */
  public loadFromDisk(): void {
    if (typeof window !== 'undefined') return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { loadStoreFromDisk } = require('./disk_store') as typeof import('./disk_store');
      const data = loadStoreFromDisk();
      if (data && typeof data === 'object') {
        if (Array.isArray(data.users)) this.users = data.users as typeof this.users;
        if (Array.isArray(data.businesses)) this.businesses = data.businesses as typeof this.businesses;
        if (Array.isArray(data.products)) this.products = data.products as typeof this.products;
        if (Array.isArray(data.inventory_events)) this.inventory_events = data.inventory_events as typeof this.inventory_events;
        if (Array.isArray(data.suppliers)) this.suppliers = data.suppliers as typeof this.suppliers;
        if (Array.isArray(data.customers)) this.customers = data.customers as typeof this.customers;
        if (Array.isArray(data.sales)) this.sales = data.sales as typeof this.sales;
        if (Array.isArray(data.transactions)) this.transactions = data.transactions as typeof this.transactions;
        if (Array.isArray(data.expenses)) this.expenses = data.expenses as typeof this.expenses;
        if (Array.isArray(data.receivables)) this.receivables = data.receivables as typeof this.receivables;
        if (Array.isArray(data.payables)) this.payables = data.payables as typeof this.payables;
        if (Array.isArray(data.scenarios)) this.scenarios = data.scenarios as typeof this.scenarios;
        if (Array.isArray(data.forecasts)) this.forecasts = data.forecasts as typeof this.forecasts;
        if (Array.isArray(data.risk_events)) this.risk_events = data.risk_events as typeof this.risk_events;
        if (Array.isArray(data.health_scores)) this.health_scores = data.health_scores as typeof this.health_scores;
        if (Array.isArray(data.readiness_scores)) this.readiness_scores = data.readiness_scores as typeof this.readiness_scores;
        if (Array.isArray(data.conversations)) this.conversations = data.conversations as typeof this.conversations;
        if (Array.isArray(data.messages)) this.messages = data.messages as typeof this.messages;
        if (Array.isArray(data.recommendations)) this.recommendations = data.recommendations as typeof this.recommendations;
        if (Array.isArray(data.audit_logs)) this.audit_logs = data.audit_logs as typeof this.audit_logs;
        if (Array.isArray(data.notifications)) this.notifications = data.notifications as typeof this.notifications;
      }
    } catch (err) {
      console.warn('[MockStore:loadFromDisk]', err);
    }
  }

  /**
   * Load a BusinessContext (fetched from Supabase) into the store.
   * Only replaces collections if ctx actually contains records for that business,
   * avoiding accidental wipes when Supabase is unconfigured or returns empty.
   */
  public hydrateFromContext(ctx: BusinessContext, targetBusinessId?: string): void {
    const hasIncomingData =
      (ctx.businesses && ctx.businesses.length > 0) ||
      (ctx.products && ctx.products.length > 0) ||
      (ctx.transactions && ctx.transactions.length > 0) ||
      (ctx.sales && ctx.sales.length > 0) ||
      (ctx.receivables && ctx.receivables.length > 0) ||
      (ctx.payables && ctx.payables.length > 0) ||
      (ctx.expenses && ctx.expenses.length > 0) ||
      (ctx.suppliers && ctx.suppliers.length > 0);

    if (!hasIncomingData) {
      // Nothing to hydrate from Supabase; keep local/persisted data intact
      return;
    }

    if (targetBusinessId) {
      if (ctx.products.length) {
        this.products = this.products.filter(p => p.business_id !== targetBusinessId).concat(ctx.products);
      }
      if (ctx.inventory_events.length) {
        this.inventory_events = this.inventory_events.filter(e => e.business_id !== targetBusinessId).concat(ctx.inventory_events);
      }
      if (ctx.suppliers.length) {
        this.suppliers = this.suppliers.filter(s => s.business_id !== targetBusinessId).concat(ctx.suppliers);
      }
      if (ctx.customers.length) {
        this.customers = this.customers.filter(c => c.business_id !== targetBusinessId).concat(ctx.customers);
      }
      if (ctx.sales.length) {
        this.sales = this.sales.filter(s => s.business_id !== targetBusinessId).concat(ctx.sales);
      }
      if (ctx.transactions.length) {
        this.transactions = this.transactions.filter(t => t.business_id !== targetBusinessId).concat(ctx.transactions);
      }
      if (ctx.expenses.length) {
        this.expenses = this.expenses.filter(e => e.business_id !== targetBusinessId).concat(ctx.expenses);
      }
      if (ctx.receivables.length) {
        this.receivables = this.receivables.filter(r => r.business_id !== targetBusinessId).concat(ctx.receivables);
      }
      if (ctx.payables.length) {
        this.payables = this.payables.filter(p => p.business_id !== targetBusinessId).concat(ctx.payables);
      }
      if (ctx.scenarios.length) {
        this.scenarios = this.scenarios.filter(s => s.business_id !== targetBusinessId).concat(ctx.scenarios);
      }
      if (ctx.forecasts.length) {
        this.forecasts = this.forecasts.filter(f => f.business_id !== targetBusinessId).concat(ctx.forecasts);
      }
      if (ctx.risk_events.length) {
        this.risk_events = this.risk_events.filter(r => r.business_id !== targetBusinessId).concat(ctx.risk_events);
      }
      if (ctx.health_scores.length) {
        this.health_scores = this.health_scores.filter(h => h.business_id !== targetBusinessId).concat(ctx.health_scores);
      }
      if (ctx.readiness_scores.length) {
        this.readiness_scores = this.readiness_scores.filter(r => r.business_id !== targetBusinessId).concat(ctx.readiness_scores);
      }
      if (ctx.conversations.length) {
        this.conversations = this.conversations.filter(c => c.business_id !== targetBusinessId).concat(ctx.conversations);
      }
      if (ctx.notifications.length) {
        this.notifications = this.notifications.filter(n => n.business_id !== targetBusinessId).concat(ctx.notifications);
      }
      if (ctx.businesses.length) {
        this.businesses = this.businesses.filter(b => b.id !== targetBusinessId).concat(ctx.businesses);
      }
    } else {
      if (ctx.businesses.length) this.businesses = ctx.businesses;
      if (ctx.products.length) this.products = ctx.products;
      if (ctx.transactions.length) this.transactions = ctx.transactions;
      if (ctx.sales.length) this.sales = ctx.sales;
      if (ctx.suppliers.length) this.suppliers = ctx.suppliers;
      if (ctx.customers.length) this.customers = ctx.customers;
      if (ctx.expenses.length) this.expenses = ctx.expenses;
      if (ctx.receivables.length) this.receivables = ctx.receivables;
      if (ctx.payables.length) this.payables = ctx.payables;
      if (ctx.inventory_events.length) this.inventory_events = ctx.inventory_events;
    }

    if (ctx.users.length) this.users = ctx.users;
    if (ctx.messages.length) this.messages = ctx.messages;
    if (ctx.recommendations.length) this.recommendations = ctx.recommendations;
    this.saveToDisk();
  }

  /**
   * Only seeds synthetic demo data if explicitly requested or if demo business has no data.
   */
  public ensureInitialized(forceBusinessId?: string): void {
    if (forceBusinessId && forceBusinessId !== 'biz_rukmini_store') {
      return; // Never auto-seed synthetic data for custom businesses
    }
    // Re-seed if the demo business has no transaction data
    const demoHasData = this.transactions.some(t => t.business_id === 'biz_rukmini_store');
    if (demoHasData) return;

    if (!MockStore.demoSeeder) {
      // Register the seeder without a top-level circular import.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('../demo/synthetic_generator');
    }

    if (MockStore.demoSeeder) {
      try {
        MockStore.demoSeeder();
        this.saveToDisk();
      } catch (err) {
        console.warn('Auto-seed synthetic business warning:', err);
      }
    }
  }

  /**
   * Register the demo seeder function (called from synthetic_generator.ts
   * after importing, to avoid circular module dependency).
   */
  public static registerDemoSeeder(fn: () => void): void {
    MockStore.demoSeeder = fn;
  }

  private static demoSeeder: (() => void) | null = null;
}

export const store = MockStore.getInstance();
