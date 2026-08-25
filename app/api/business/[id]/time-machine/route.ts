import { NextRequest, NextResponse } from 'next/server';
import { computeTimeMachineForecast } from '@/lib/engines/time_machine';
import { fetchBusinessContext } from '@/lib/db/supabase_repository';
import { store } from '@/lib/db/mock_store';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const horizon = Number(searchParams.get('horizon') || 90);

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const result = computeTimeMachineForecast(id, horizon);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error computing time machine forecast' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    let body: { horizon_days?: number; assumptions?: Record<string, unknown> } = {};
    try {
      body = await req.json();
    } catch {
      // Body optional
    }

    const horizon = Number(body.horizon_days || 90);
    const assumptions = body.assumptions || {};

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const result = computeTimeMachineForecast(id, horizon, assumptions);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error running time machine simulation' },
      { status: 500 }
    );
  }
}
