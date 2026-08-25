/**
 * GET /api/ai/conversations?business_id=biz_xxx
 *   → list all conversation records for a business
 *
 * GET /api/ai/conversations?conversation_id=conv_xxx
 *   → return all messages for a specific conversation
 *
 * GET /api/ai/conversations?business_id=biz_xxx&stats=1
 *   → return aggregate stats (message counts, etc.)
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getBusinessConversations,
  getConversationMessages,
  getConversationHistory,
  getConversationStats,
} from '@/lib/ai/conversation_store';
import { store } from '@/lib/db/mock_store';

export async function GET(req: NextRequest) {
  store.ensureInitialized();
  const { searchParams } = new URL(req.url);

  const business_id = searchParams.get('business_id') ?? '';
  const conversation_id = searchParams.get('conversation_id') ?? '';
  const stats = searchParams.get('stats') === '1';
  const history_only = searchParams.get('history') === '1';

  // ── Return stats ────────────────────────────────────────────────────────
  if (stats && business_id) {
    const statsData = await getConversationStats(business_id);
    return NextResponse.json(statsData);
  }

  // ── Return messages for a specific conversation ─────────────────────────
  if (conversation_id) {
    if (history_only) {
      // LLM-ready array: [{ role, text }]
      const history = await getConversationHistory(conversation_id);
      return NextResponse.json({ conversation_id, history });
    }
    const messages = await getConversationMessages(conversation_id);
    return NextResponse.json({
      conversation_id,
      messages,
    });
  }

  // ── List conversations for a business ──────────────────────────────────
  if (business_id) {
    const conversations = await getBusinessConversations(business_id);
    return NextResponse.json({ business_id, conversations });
  }

  return NextResponse.json({ error: 'Provide business_id or conversation_id' }, { status: 400 });
}
