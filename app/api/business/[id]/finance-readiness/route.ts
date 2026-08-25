import { NextRequest, NextResponse } from 'next/server';
import { computeFinanceReadiness } from '@/lib/engines/finance_readiness';
import { fetchBusinessContext, upsertReadinessScore } from '@/lib/db/supabase_repository';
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

    const readiness = computeFinanceReadiness(id);
    await upsertReadinessScore(readiness);

    return NextResponse.json(readiness);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error computing finance readiness' },
      { status: 500 }
    );
  }
}
