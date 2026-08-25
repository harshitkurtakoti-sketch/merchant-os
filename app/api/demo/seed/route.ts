import { NextRequest, NextResponse } from 'next/server';
import { seedSyntheticDemoBusiness, persistBusinessToSupabase } from '@/lib/demo/synthetic_generator';

export async function POST(req: NextRequest) {
  try {
    let body: {
      business_id?: string;
      business_name?: string;
      category?: 'retail' | 'd2c' | 'msme_manufacturing' | 'msme_services';
      initial_cash?: number;
      owner_id?: string;
    } = {};

    try {
      const text = await req.text();
      if (text.trim()) {
        body = JSON.parse(text);
      }
    } catch {
      // Body is optional
    }

    const { businessId, ownerId } = seedSyntheticDemoBusiness({
      businessId: body.business_id,
      businessName: body.business_name,
      category: body.category,
      initialCash: body.initial_cash,
      ownerId: body.owner_id,
      resetStore: !body.business_id || body.business_id === 'biz_rukmini_store',
    });

    // If Supabase is connected, asynchronously persist to database
    try {
      await persistBusinessToSupabase(businessId);
    } catch (e) {
      console.warn('[demo/seed] Supabase sync warning:', e);
    }

    return NextResponse.json({
      success: true,
      message: `${body.business_name || "Rukmini's Kirana & General Store"} initialized with operational ledger history, catalog, and risk models.`,
      business_id: businessId,
      owner_id: ownerId,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Seeding failed' }, { status: 500 });
  }
}
