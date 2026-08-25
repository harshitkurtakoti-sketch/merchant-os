import { NextRequest, NextResponse } from 'next/server';
import { getDigitalTwinState, updateDigitalTwinParameters } from '@/lib/engines/digital_twin';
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

    const twin = getDigitalTwinState(id);
    return NextResponse.json(twin);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal digital twin error' },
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

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    let body: { cash_adjustment?: number; customer_delay_days?: number; supplier_terms_days?: number } = {};
    try {
      body = await req.json();
    } catch {
      // Empty or non-JSON body
    }

    const updatedTwin = updateDigitalTwinParameters(id, {
      cash_adjustment: body.cash_adjustment !== undefined ? Number(body.cash_adjustment) : undefined,
      customer_delay_days: body.customer_delay_days !== undefined ? Number(body.customer_delay_days) : undefined,
      supplier_terms_days: body.supplier_terms_days !== undefined ? Number(body.supplier_terms_days) : undefined,
    });

    return NextResponse.json({
      success: true,
      message: 'Digital Twin calibrated successfully',
      twin: updatedTwin,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal digital twin calibration error' },
      { status: 500 }
    );
  }
}
