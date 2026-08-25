import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/db/mock_store';
import { Receivable } from '@/lib/db/types';
import { fetchBusinessContext, insertReceivable } from '@/lib/db/supabase_repository';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const recs = store.receivables.filter(r => r.business_id === id);
    return NextResponse.json({ success: true, receivables: recs });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error fetching receivables' },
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

    const body = await req.json();
    const amount = Number(body.amount);
    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json({ error: 'Valid positive receivable amount is required' }, { status: 400 });
    }

    const newRec: Receivable = {
      id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      business_id: id,
      customer_id: body.customer_id || 'cust_01',
      invoice_ref: body.invoice_ref?.trim() || `INV-${Date.now().toString().slice(-4)}`,
      amount,
      due_date: body.due_date || new Date(Date.now() + 14 * 86400000).toISOString(),
      status: body.status || 'open',
      created_at: new Date().toISOString(),
    };

    store.receivables.unshift(newRec);
    store.saveToDisk();
    await insertReceivable(newRec);

    return NextResponse.json({ success: true, receivable: newRec }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error creating receivable' },
      { status: 500 }
    );
  }
}
