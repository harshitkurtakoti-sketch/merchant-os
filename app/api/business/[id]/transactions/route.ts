import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/db/mock_store';
import { Transaction } from '@/lib/db/types';
import { fetchBusinessContext, insertTransaction } from '@/lib/db/supabase_repository';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const txns = store.transactions.filter(t => t.business_id === id);
    return NextResponse.json({ success: true, transactions: txns });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error fetching transactions' },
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
    const body = await req.json();

    const amount = Number(body.amount);
    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json({ error: 'Valid positive amount is required' }, { status: 400 });
    }

    const newTxn: Transaction = {
      id: `txn_manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      business_id: id,
      type: body.type === 'expense' || body.type === 'transfer' ? body.type : 'income',
      category: body.category?.trim() || 'General',
      amount,
      counterparty: body.counterparty?.trim() || 'Walk-in Customer',
      payment_method: body.payment_method || 'upi',
      transaction_date: body.transaction_date || new Date().toISOString(),
      source: 'manual',
      created_at: new Date().toISOString(),
    };

    store.transactions.unshift(newTxn);
    store.saveToDisk();
    await insertTransaction(newTxn);

    return NextResponse.json({ success: true, transaction: newTxn }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal transaction creation error' },
      { status: 500 }
    );
  }
}
