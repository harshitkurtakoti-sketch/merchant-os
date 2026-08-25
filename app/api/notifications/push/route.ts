import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({})) as {
      title?: string;
      message?: string;
      business_id?: string;
    };
    const {
      title = 'MerchantOS Scenario Risk Alert',
      message = 'Simulation Warning: Projected cash balance dips below safety threshold on Day 14.',
      business_id,
    } = body;

    if (!business_id || typeof business_id !== 'string' || !business_id.trim()) {
      return NextResponse.json({ error: 'Valid business_id is required' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      notification: {
        title,
        body: message,
        business_id,
        timestamp: new Date().toISOString(),
        icon: '/merchantos_logo.png',
        trigger_event: 'SCENARIO_RISK_THRESHOLD_EXCEEDED',
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Push notification failed' }, { status: 500 });
  }
}
