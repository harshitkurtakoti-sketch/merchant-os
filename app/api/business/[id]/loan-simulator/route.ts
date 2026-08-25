import { NextRequest, NextResponse } from 'next/server';
import { runReverseLoanSimulation } from '@/lib/engines/loan_simulator';
import { fetchBusinessContext } from '@/lib/db/supabase_repository';
import { store } from '@/lib/db/mock_store';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const amount = Number(searchParams.get('amount') || 500000);
    const interest = Number(searchParams.get('interest') || 14.0);
    const tenure = Number(searchParams.get('tenure') || 12);

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const result = runReverseLoanSimulation(id, amount, interest, tenure);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error in loan simulation' },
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

    let body: { amount?: number; interest?: number; tenure?: number } = {};
    try {
      body = await req.json();
    } catch {
      // Body optional
    }

    const amount = Number(body.amount || 500000);
    const interest = Number(body.interest || 14.0);
    const tenure = Number(body.tenure || 12);

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const result = runReverseLoanSimulation(id, amount, interest, tenure);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error running loan simulation' },
      { status: 500 }
    );
  }
}
