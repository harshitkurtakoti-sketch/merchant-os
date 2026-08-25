import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/db/mock_store';
import { Product } from '@/lib/db/types';
import { fetchBusinessContext, insertProduct } from '@/lib/db/supabase_repository';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!id || typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Valid business ID is required' }, { status: 400 });
    }

    const ctx = await fetchBusinessContext(id);
    store.hydrateFromContext(ctx, id);
    store.ensureInitialized(id);

    const prods = store.products.filter(p => p.business_id === id);
    return NextResponse.json({ success: true, products: prods });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error fetching products' },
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
    if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
      return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
    }

    const sellingPrice = Number(body.selling_price);
    if (isNaN(sellingPrice) || sellingPrice < 0) {
      return NextResponse.json({ error: 'Valid non-negative selling price is required' }, { status: 400 });
    }

    const costPrice = Number(body.cost_price || 0);

    const newProd: Product = {
      id: `prod_manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      business_id: id,
      name: body.name.trim(),
      sku: body.sku?.trim() || `SKU-${Date.now().toString().slice(-4)}`,
      category: body.category?.trim() || 'General',
      cost_price: costPrice >= 0 ? costPrice : 0,
      selling_price: sellingPrice,
      active: true,
      created_at: new Date().toISOString(),
    };

    store.products.unshift(newProd);
    store.saveToDisk();
    await insertProduct(newProd);

    return NextResponse.json({ success: true, product: newProd }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal product creation error' },
      { status: 500 }
    );
  }
}
