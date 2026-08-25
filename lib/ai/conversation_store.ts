/**
 * conversation_store.ts
 * ---------------------
 * Persists LLM conversation history (messages, tool calls, recommendations)
 * into Supabase when credentials are configured, or into the in-memory
 * MockStore as a fallback for local dev / demo mode.
 *
 * Primary storage: Supabase (ai_conversations, ai_messages, ai_recommendations)
 * Fallback storage: MockStore (in-memory, resets on server restart)
 *
 * All public functions are now async. Callers must `await` them.
 */

import {
  dbGetOrCreateConversation,
  dbSaveUserMessage,
  dbSaveAgentMessage,
  dbGetConversationMessages,
  dbGetConversationHistory,
  dbGetBusinessConversations,
  dbGetConversationStats,
  dbSaveRecommendation,
  AgentMessageOptions,
  ConversationStats,
} from '@/lib/db/supabase_repository';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { store } from '@/lib/db/mock_store';
import { AIConversation, AIMessage, AIRecommendation, ToolCallRef } from '@/lib/db/types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ---------------------------------------------------------------------------
// Conversation lifecycle
// ---------------------------------------------------------------------------

/**
 * Get or create a conversation record.
 * Pass an existing conversation_id to resume; omit to start a fresh session.
 * Writes to Supabase when configured; falls back to MockStore.
 */
export async function getOrCreateConversation(
  business_id: string,
  conversation_id?: string,
  user_id?: string,
): Promise<AIConversation> {
  if (isSupabaseConfigured()) {
    return dbGetOrCreateConversation(business_id, conversation_id, user_id);
  }

  // MockStore fallback
  store.ensureInitialized();
  if (conversation_id) {
    const existing = store.conversations.find(c => c.id === conversation_id);
    if (existing) return existing;
  }
  const newConv: AIConversation = {
    id: conversation_id || uid('conv'),
    business_id,
    user_id,
    started_at: new Date().toISOString(),
  };
  store.conversations.push(newConv);
  return newConv;
}

/**
 * Return all conversations for a business, newest first.
 */
export async function getBusinessConversations(
  business_id: string,
  limit = 20,
): Promise<AIConversation[]> {
  if (isSupabaseConfigured()) {
    return dbGetBusinessConversations(business_id, limit);
  }
  return store.conversations
    .filter(c => c.business_id === business_id)
    .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
    .slice(0, limit);
}

// ---------------------------------------------------------------------------
// Message persistence
// ---------------------------------------------------------------------------

/**
 * Save a user question turn.
 */
export async function saveUserMessage(
  conversation_id: string,
  content: string,
): Promise<AIMessage> {
  if (isSupabaseConfigured()) {
    return dbSaveUserMessage(conversation_id, content);
  }

  const msg: AIMessage = {
    id: uid('msg_user'),
    conversation_id,
    role: 'user',
    content,
    created_at: new Date().toISOString(),
  };
  store.messages.push(msg);
  return msg;
}

/**
 * Save the agent answer turn, including tool calls, evidence, and LLM metadata.
 */
export async function saveAgentMessage(
  conversation_id: string,
  content: string,
  options?: {
    tool_calls?: ToolCallRef[];
    source_refs?: string[];
    evidence?: Record<string, unknown>;
    model?: string;
    latency_ms?: number;
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  },
): Promise<AIMessage> {
  if (isSupabaseConfigured()) {
    const sbOpts: AgentMessageOptions = {
      tool_calls: options?.tool_calls,
      source_refs: options?.source_refs,
      evidence: options?.evidence,
      model: options?.model,
      latency_ms: options?.latency_ms,
      prompt_tokens: options?.prompt_tokens,
      completion_tokens: options?.completion_tokens,
      total_tokens: options?.total_tokens,
    };
    return dbSaveAgentMessage(conversation_id, content, sbOpts);
  }

  const msg: AIMessage = {
    id: uid('msg_agent'),
    conversation_id,
    role: 'agent',
    content,
    tool_calls: options?.tool_calls,
    tool_results: options?.evidence,
    source_refs: options?.source_refs,
    created_at: new Date().toISOString(),
  };
  store.messages.push(msg);
  return msg;
}

// ---------------------------------------------------------------------------
// Recommendation persistence
// ---------------------------------------------------------------------------

/**
 * Save an actionable recommendation so it can be surfaced in the UI.
 */
export async function saveRecommendation(
  business_id: string,
  recommendation_text: string,
  options?: {
    conversation_id?: string;
    evidence?: Record<string, unknown>;
  },
): Promise<AIRecommendation> {
  if (isSupabaseConfigured()) {
    return dbSaveRecommendation(business_id, recommendation_text, options);
  }

  const rec: AIRecommendation = {
    id: uid('rec'),
    business_id,
    conversation_id: options?.conversation_id,
    recommendation_text,
    evidence: options?.evidence ?? {},
    status: 'shown',
    created_at: new Date().toISOString(),
  };
  store.recommendations.push(rec);
  return rec;
}

// ---------------------------------------------------------------------------
// Read operations
// ---------------------------------------------------------------------------

/**
 * Return all messages for a conversation, oldest-first.
 */
export async function getConversationMessages(conversation_id: string): Promise<AIMessage[]> {
  if (isSupabaseConfigured()) {
    return dbGetConversationMessages(conversation_id);
  }
  return store.messages
    .filter(m => m.conversation_id === conversation_id)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

/**
 * Return the last `limit` turns formatted as { role, text } — ready to
 * inject into the LLM prompt history array.
 */
export async function getConversationHistory(
  conversation_id: string,
  limit = 10,
): Promise<Array<{ role: 'user' | 'agent'; text: string }>> {
  if (isSupabaseConfigured()) {
    return dbGetConversationHistory(conversation_id, limit);
  }
  const messages = await getConversationMessages(conversation_id);
  return messages
    .slice(-limit)
    .map(m => ({ role: m.role as 'user' | 'agent', text: m.content }));
}

// ---------------------------------------------------------------------------
// Stats (for dashboard / audit views)
// ---------------------------------------------------------------------------

export type { ConversationStats };

export async function getConversationStats(business_id: string): Promise<ConversationStats> {
  if (isSupabaseConfigured()) {
    return dbGetConversationStats(business_id);
  }
  const convIds = new Set(
    store.conversations.filter(c => c.business_id === business_id).map(c => c.id),
  );
  const msgs = store.messages.filter(m => convIds.has(m.conversation_id));
  return {
    total_conversations: convIds.size,
    total_messages: msgs.length,
    total_recommendations: store.recommendations.filter(r => r.business_id === business_id).length,
    user_messages: msgs.filter(m => m.role === 'user').length,
    agent_messages: msgs.filter(m => m.role === 'agent').length,
  };
}
