import { NextRequest, NextResponse } from 'next/server';
import { evaluateRiskGraph } from '@/lib/engines/risk';
import { fetchBusinessContext } from '@/lib/db/supabase_repository';
import { store } from '@/lib/db/mock_store';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const risks = evaluateRiskGraph(id);
    return NextResponse.json({ success: true, risk_events: risks });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error evaluating risk graph' },
      { status: 500 }
    );
  }
}
