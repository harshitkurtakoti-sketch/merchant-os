/**
 * supabase_repository.ts
 * ----------------------
 * Central async data-access layer for all Supabase reads and writes.
 *
 * Every function here:
 *  1. Checks isSupabaseConfigured() — if false, returns empty/no-op so the
 *     MockStore fallback path takes over.
 *  2. Uses the service-role admin client (bypasses RLS) for server-side ops.
 *  3. Wraps every call in try/catch and logs errors without crashing the app.
 *
 * Hydration flow (per API request):
 *   fetchBusinessContext(id) → load into store.hydrateFromContext() → run engines → write results back
 */

import { getAdminSupabase, isSupabaseConfigured } from '@/lib/supabase/server';
import { BusinessContext, emptyContext } from './context';
import {
  Business,
  Transaction,
  Product,
  Receivable,
  Payable,
  RiskEvent,
  HealthScoreSnapshot,
  FinanceReadinessSnapshot,
  AIConversation,
  AIMessage,
  AIRecommendation,
  Supplier,
  Customer,
  Sale,
  Expense,
  InventoryEvent,
} from './types';

// ─── Helpers ────────────────────────────────────────────────────────────────

function sb() {
  return getAdminSupabase();
}

function safe<T>(promise: PromiseLike<{ data: T | null; error: unknown }>): Promise<T[]> {
  return Promise.resolve(promise).then(({ data, error }) => {
    if (error) {
      console.warn('[supabase_repository]', error);
      return [];
    }
    return (data as T[]) ?? [];
  });
}

// ─── Context Hydration ───────────────────────────────────────────────────────

/**
 * Fetch everything needed by the engine layer for a given business.
 * Returns an emptyContext if Supabase is not configured.
 */
export async function fetchBusinessContext(business_id: string): Promise<BusinessContext> {
  if (!isSupabaseConfigured()) return emptyContext();

  const client = sb();

  const [
    businesses,
    products,
    transactions,
    sales,
    receivables,
    payables,
    inventory_events,
    suppliers,
    customers,
    risk_events,
    health_scores,
    readiness_scores,
    expenses,
  ] = await Promise.all([
    safe(client.from('businesses').select('*').eq('id', business_id)),
    safe(client.from('products').select('*').eq('business_id', business_id)),
    safe(client.from('transactions').select('*').eq('business_id', business_id)),
    safe(client.from('sales').select('*').eq('business_id', business_id)),
    safe(client.from('receivables').select('*').eq('business_id', business_id)),
    safe(client.from('payables').select('*').eq('business_id', business_id)),
    safe(client.from('inventory_events').select('*').eq('business_id', business_id)),
    safe(client.from('suppliers').select('*').eq('business_id', business_id)),
    safe(client.from('customers').select('*').eq('business_id', business_id)),
    safe(client.from('risk_events').select('*').eq('business_id', business_id)),
    safe(client.from('health_scores').select('*').eq('business_id', business_id).order('computed_at', { ascending: false }).limit(50)),
    safe(client.from('finance_readiness_scores').select('*').eq('business_id', business_id).order('computed_at', { ascending: false }).limit(20)),
    safe(client.from('expenses').select('*').eq('business_id', business_id)),
  ]);

  const ctx = emptyContext();
  Object.assign(ctx, {
    businesses,
    products,
    transactions,
    sales,
    receivables,
    payables,
    inventory_events,
    suppliers,
    customers,
    risk_events,
    health_scores,
    readiness_scores,
    expenses,
  });
  return ctx;
}

// ─── Business Write Operations ───────────────────────────────────────────────

export async function insertBusiness(biz: Business): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('businesses').upsert(biz);
    if (error) console.error('[repo:insertBusiness]', error);
  } catch (e) {
    console.error('[repo:insertBusiness] unexpected', e);
  }
}

export async function fetchBusinessById(business_id: string): Promise<Business | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await sb().from('businesses').select('*').eq('id', business_id).single();
    if (error) {
      console.warn('[repo:fetchBusinessById]', error);
      return null;
    }
    return data as Business;
  } catch (e) {
    console.error('[repo:fetchBusinessById] unexpected', e);
    return null;
  }
}

export async function fetchUserBusinesses(user_id: string): Promise<Business[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await sb()
      .from('businesses')
      .select('*')
      .eq('owner_user_id', user_id);
    if (error) {
      console.warn('[repo:fetchUserBusinesses]', error);
      return [];
    }
    return (data as Business[]) ?? [];
  } catch (e) {
    console.error('[repo:fetchUserBusinesses] unexpected', e);
    return [];
  }
}

export async function insertTransaction(txn: Transaction): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('transactions').insert(txn);
    if (error) console.error('[repo:insertTransaction]', error);
  } catch (e) {
    console.error('[repo:insertTransaction] unexpected', e);
  }
}

export async function insertTransactions(txns: Transaction[]): Promise<void> {
  if (!isSupabaseConfigured() || !txns.length) return;
  try {
    for (let i = 0; i < txns.length; i += 100) {
      const chunk = txns.slice(i, i + 100);
      const { error } = await sb().from('transactions').upsert(chunk);
      if (error) console.error('[repo:insertTransactions]', error);
    }
  } catch (e) {
    console.error('[repo:insertTransactions] unexpected', e);
  }
}

export async function insertProduct(prod: Product): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('products').upsert(prod);
    if (error) console.error('[repo:insertProduct]', error);
  } catch (e) {
    console.error('[repo:insertProduct] unexpected', e);
  }
}

export async function insertProducts(products: Product[]): Promise<void> {
  if (!isSupabaseConfigured() || !products.length) return;
  try {
    for (let i = 0; i < products.length; i += 100) {
      const chunk = products.slice(i, i + 100);
      const { error } = await sb().from('products').upsert(chunk);
      if (error) console.error('[repo:insertProducts]', error);
    }
  } catch (e) {
    console.error('[repo:insertProducts] unexpected', e);
  }
}

export async function insertSuppliers(suppliers: Supplier[]): Promise<void> {
  if (!isSupabaseConfigured() || !suppliers.length) return;
  try {
    for (let i = 0; i < suppliers.length; i += 100) {
      const chunk = suppliers.slice(i, i + 100);
      const { error } = await sb().from('suppliers').upsert(chunk);
      if (error) console.error('[repo:insertSuppliers]', error);
    }
  } catch (e) {
    console.error('[repo:insertSuppliers] unexpected', e);
  }
}

export async function insertCustomers(customers: Customer[]): Promise<void> {
  if (!isSupabaseConfigured() || !customers.length) return;
  try {
    for (let i = 0; i < customers.length; i += 100) {
      const chunk = customers.slice(i, i + 100);
      const { error } = await sb().from('customers').upsert(chunk);
      if (error) console.error('[repo:insertCustomers]', error);
    }
  } catch (e) {
    console.error('[repo:insertCustomers] unexpected', e);
  }
}

export async function insertSales(sales: Sale[]): Promise<void> {
  if (!isSupabaseConfigured() || !sales.length) return;
  try {
    for (let i = 0; i < sales.length; i += 100) {
      const chunk = sales.slice(i, i + 100);
      const { error } = await sb().from('sales').upsert(chunk);
      if (error) console.error('[repo:insertSales]', error);
    }
  } catch (e) {
    console.error('[repo:insertSales] unexpected', e);
  }
}

export async function insertExpenses(expenses: Expense[]): Promise<void> {
  if (!isSupabaseConfigured() || !expenses.length) return;
  try {
    for (let i = 0; i < expenses.length; i += 100) {
      const chunk = expenses.slice(i, i + 100);
      const { error } = await sb().from('expenses').upsert(chunk);
      if (error) console.error('[repo:insertExpenses]', error);
    }
  } catch (e) {
    console.error('[repo:insertExpenses] unexpected', e);
  }
}

export async function insertInventoryEvents(events: InventoryEvent[]): Promise<void> {
  if (!isSupabaseConfigured() || !events.length) return;
  try {
    for (let i = 0; i < events.length; i += 100) {
      const chunk = events.slice(i, i + 100);
      const { error } = await sb().from('inventory_events').upsert(chunk);
      if (error) console.error('[repo:insertInventoryEvents]', error);
    }
  } catch (e) {
    console.error('[repo:insertInventoryEvents] unexpected', e);
  }
}

export async function insertReceivable(rec: Omit<Receivable, 'created_at'>): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('receivables').insert(rec);
    if (error) console.error('[repo:insertReceivable]', error);
  } catch (e) {
    console.error('[repo:insertReceivable] unexpected', e);
  }
}

export async function insertReceivables(receivables: Receivable[]): Promise<void> {
  if (!isSupabaseConfigured() || !receivables.length) return;
  try {
    for (let i = 0; i < receivables.length; i += 100) {
      const chunk = receivables.slice(i, i + 100);
      const { error } = await sb().from('receivables').upsert(chunk);
      if (error) console.error('[repo:insertReceivables]', error);
    }
  } catch (e) {
    console.error('[repo:insertReceivables] unexpected', e);
  }
}

export async function insertPayable(pay: Omit<Payable, 'created_at'>): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('payables').insert(pay);
    if (error) console.error('[repo:insertPayable]', error);
  } catch (e) {
    console.error('[repo:insertPayable] unexpected', e);
  }
}

export async function insertPayables(payables: Payable[]): Promise<void> {
  if (!isSupabaseConfigured() || !payables.length) return;
  try {
    for (let i = 0; i < payables.length; i += 100) {
      const chunk = payables.slice(i, i + 100);
      const { error } = await sb().from('payables').upsert(chunk);
      if (error) console.error('[repo:insertPayables]', error);
    }
  } catch (e) {
    console.error('[repo:insertPayables] unexpected', e);
  }
}

export async function upsertHealthScore(snapshot: HealthScoreSnapshot): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('health_scores').insert({
      business_id: snapshot.business_id,
      score: snapshot.score,
      sub_scores: snapshot.sub_scores,
      confidence: snapshot.confidence,
      computed_at: snapshot.computed_at,
    });
    if (error) console.error('[repo:upsertHealthScore]', error);
  } catch (e) {
    console.error('[repo:upsertHealthScore] unexpected', e);
  }
}

export async function upsertReadinessScore(snapshot: FinanceReadinessSnapshot): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('finance_readiness_scores').insert({
      business_id: snapshot.business_id,
      score: snapshot.score,
      sub_scores: snapshot.sub_scores,
      confidence: snapshot.confidence,
      computed_at: snapshot.computed_at,
    });
    if (error) console.error('[repo:upsertReadinessScore]', error);
  } catch (e) {
    console.error('[repo:upsertReadinessScore] unexpected', e);
  }
}

export async function insertRiskEvent(event: RiskEvent): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { error } = await sb().from('risk_events').insert(event);
    if (error && !String(error).includes('duplicate')) {
      console.error('[repo:insertRiskEvent]', error);
    }
  } catch (e) {
    console.error('[repo:insertRiskEvent] unexpected', e);
  }
}

export async function insertRiskEvents(events: RiskEvent[]): Promise<void> {
  if (!isSupabaseConfigured() || !events.length) return;
  try {
    for (let i = 0; i < events.length; i += 100) {
      const chunk = events.slice(i, i + 100);
      const { error } = await sb().from('risk_events').upsert(chunk);
      if (error && !String(error).includes('duplicate')) console.error('[repo:insertRiskEvents]', error);
    }
  } catch (e) {
    console.error('[repo:insertRiskEvents] unexpected', e);
  }
}

// ─── AI Conversation Operations ───────────────────────────────────────────────

export async function dbGetOrCreateConversation(
  business_id: string,
  conversation_id?: string,
  user_id?: string,
): Promise<AIConversation> {
  if (!isSupabaseConfigured()) {
    return {
      id: conversation_id ?? `conv_${Date.now()}`,
      business_id,
      user_id,
      started_at: new Date().toISOString(),
    };
  }

  const client = sb();

  // Try to resume existing conversation
  if (conversation_id) {
    const { data } = await client
      .from('ai_conversations')
      .select('*')
      .eq('id', conversation_id)
      .single();
    if (data) return data as AIConversation;
  }

  // Create new
  const newConv: AIConversation = {
    id: conversation_id ?? `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    business_id,
    user_id,
    started_at: new Date().toISOString(),
  };

  const { error } = await client.from('ai_conversations').insert(newConv);
  if (error) console.error('[repo:dbGetOrCreateConversation]', error);
  return newConv;
}

export async function dbSaveUserMessage(
  conversation_id: string,
  content: string,
): Promise<AIMessage> {
  const msg: AIMessage = {
    id: `msg_user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    conversation_id,
    role: 'user',
    content,
    created_at: new Date().toISOString(),
  };

  if (!isSupabaseConfigured()) return msg;

  try {
    const { error } = await sb().from('ai_messages').insert({
      id: msg.id,
      conversation_id,
      role: 'user',
      content,
      created_at: msg.created_at,
    });
    if (error) console.error('[repo:dbSaveUserMessage]', error);
  } catch (e) {
    console.error('[repo:dbSaveUserMessage] unexpected', e);
  }
  return msg;
}

export interface AgentMessageOptions {
  tool_calls?: unknown[];
  source_refs?: string[];
  evidence?: Record<string, unknown>;
  model?: string;
  latency_ms?: number;
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

export async function dbSaveAgentMessage(
  conversation_id: string,
  content: string,
  options?: AgentMessageOptions,
): Promise<AIMessage> {
  const msg: AIMessage = {
    id: `msg_agent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    conversation_id,
    role: 'agent',
    content,
    tool_calls: options?.tool_calls as AIMessage['tool_calls'],
    tool_results: options?.evidence,
    source_refs: options?.source_refs,
    created_at: new Date().toISOString(),
  };

  if (!isSupabaseConfigured()) return msg;

  try {
    const { error } = await sb().from('ai_messages').insert({
      id: msg.id,
      conversation_id,
      role: 'agent',
      content,
      tool_calls: options?.tool_calls ?? null,
      tool_results: options?.evidence ?? null,
      model: options?.model ?? null,
      latency_ms: options?.latency_ms ?? null,
      prompt_tokens: options?.prompt_tokens ?? null,
      completion_tokens: options?.completion_tokens ?? null,
      total_tokens: options?.total_tokens ?? null,
      created_at: msg.created_at,
    });
    if (error) console.error('[repo:dbSaveAgentMessage]', error);
  } catch (e) {
    console.error('[repo:dbSaveAgentMessage] unexpected', e);
  }
  return msg;
}

export async function dbGetConversationMessages(conversation_id: string): Promise<AIMessage[]> {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await sb()
    .from('ai_messages')
    .select('*')
    .eq('conversation_id', conversation_id)
    .order('created_at', { ascending: true });
  if (error) console.error('[repo:dbGetConversationMessages]', error);
  return (data as AIMessage[]) ?? [];
}

export async function dbGetConversationHistory(
  conversation_id: string,
  limit = 10,
): Promise<Array<{ role: 'user' | 'agent'; text: string }>> {
  const messages = await dbGetConversationMessages(conversation_id);
  return messages
    .slice(-limit)
    .map(m => ({ role: m.role as 'user' | 'agent', text: m.content }));
}

export async function dbGetBusinessConversations(
  business_id: string,
  limit = 20,
): Promise<AIConversation[]> {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await sb()
    .from('ai_conversations')
    .select('*')
    .eq('business_id', business_id)
    .order('started_at', { ascending: false })
    .limit(limit);
  if (error) console.error('[repo:dbGetBusinessConversations]', error);
  return (data as AIConversation[]) ?? [];
}

export interface ConversationStats {
  total_conversations: number;
  total_messages: number;
  total_recommendations: number;
  user_messages: number;
  agent_messages: number;
}

export async function dbGetConversationStats(business_id: string): Promise<ConversationStats> {
  if (!isSupabaseConfigured()) {
    return { total_conversations: 0, total_messages: 0, total_recommendations: 0, user_messages: 0, agent_messages: 0 };
  }

  const client = sb();

  // Get all conversation IDs for this business
  const { data: convs } = await client
    .from('ai_conversations')
    .select('id')
    .eq('business_id', business_id);
  const convIds = (convs ?? []).map((c: { id: string }) => c.id);

  if (convIds.length === 0) {
    return { total_conversations: 0, total_messages: 0, total_recommendations: 0, user_messages: 0, agent_messages: 0 };
  }

  const [
    { count: totalMsgs },
    { count: userMsgs },
    { count: agentMsgs },
    { count: recs },
  ] = await Promise.all([
    client.from('ai_messages').select('*', { count: 'exact', head: true }).in('conversation_id', convIds),
    client.from('ai_messages').select('*', { count: 'exact', head: true }).in('conversation_id', convIds).eq('role', 'user'),
    client.from('ai_messages').select('*', { count: 'exact', head: true }).in('conversation_id', convIds).eq('role', 'agent'),
    client.from('ai_recommendations').select('*', { count: 'exact', head: true }).eq('business_id', business_id),
  ]);

  return {
    total_conversations: convIds.length,
    total_messages: totalMsgs ?? 0,
    total_recommendations: recs ?? 0,
    user_messages: userMsgs ?? 0,
    agent_messages: agentMsgs ?? 0,
  };
}

export async function dbSaveRecommendation(
  business_id: string,
  recommendation_text: string,
  options?: { conversation_id?: string; evidence?: Record<string, unknown> },
): Promise<AIRecommendation> {
  const rec: AIRecommendation = {
    id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    business_id,
    conversation_id: options?.conversation_id,
    recommendation_text,
    evidence: options?.evidence ?? {},
    status: 'shown',
    created_at: new Date().toISOString(),
  };

  if (!isSupabaseConfigured()) return rec;

  try {
    const { error } = await sb().from('ai_recommendations').insert(rec);
    if (error) console.error('[repo:dbSaveRecommendation]', error);
  } catch (e) {
    console.error('[repo:dbSaveRecommendation] unexpected', e);
  }
  return rec;
}
