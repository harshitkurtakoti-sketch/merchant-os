import { NextRequest, NextResponse } from 'next/server';
import { runDeterministicScenario } from '@/lib/engines/scenario';
import { fetchBusinessContext } from '@/lib/db/supabase_repository';
import { store } from '@/lib/db/mock_store';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    let assumptions = {};
    try {
      assumptions = await req.json();
    } catch {
      // Empty body
    }

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const result = runDeterministicScenario(id, assumptions);
    return NextResponse.json({ success: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error running scenario simulation' },
      { status: 500 }
    );
  }
}
