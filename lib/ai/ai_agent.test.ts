import { describe, it, expect, beforeAll } from 'vitest';
import { POST } from '../../app/api/ai/decision/route';
import { NextRequest } from 'next/server';
import { seedSyntheticDemoBusiness } from '../demo/synthetic_generator';

beforeAll(() => {
  seedSyntheticDemoBusiness();
});

function createRequest(body: Record<string, unknown>): NextRequest {
  return new NextRequest('http://localhost:3000/api/ai/decision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business_id: 'biz_rukmini_store',
      ...body,
    }),
  });
}

describe('MerchantOS AI Agent Intelligent Conversation Tests', () => {
  it('Test 1: "How is my business doing?" -> Returns comprehensive health overview with score, sales, cash & recommendations', async () => {
    const req = createRequest({ question: 'How is my business doing?' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.answer).toContain('healthy');
    expect(data.answer).toContain('/100');
    expect(data.answer).toContain('revenue today');
    expect(data.answer).toContain('cash balance');
    expect(data.answer).toContain('Recommendation:');
    expect(data.evidence.health_score).toBeGreaterThan(0);
    expect(data.evidence.cash_balance).toBeGreaterThan(0);
  });

  it('Test 2: "How much cash do I have?" -> Returns exact cash balance and working capital', async () => {
    const req = createRequest({ question: 'How much cash do I have?' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.answer).toContain('Current Cash Position');
    expect(data.evidence.cash_balance).toBeGreaterThan(0);
    expect(data.evidence.open_receivables).toBeDefined();
    expect(data.evidence.open_payables).toBeDefined();
  });

  it('Test 3: "What products should I buy?" -> Returns smart procurement recommendations with margins & ROI', async () => {
    const req = createRequest({ question: 'What products should I buy?' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.answer).toContain('Smart Procurement Recommendations');
    expect(data.answer).toContain('Fortune Sunflower Oil');
    expect(data.answer).toContain('Recommended Order');
    expect(data.evidence.total_capital_recommended).toBeGreaterThan(0);
    expect(data.evidence.total_projected_profit).toBeGreaterThan(0);
  });

  it('Test 4: "What are my biggest risks?" -> Returns flagged supplier concentration and anomaly alerts', async () => {
    const req = createRequest({ question: 'What are my biggest risks?' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.answer).toContain('Supplier Concentration');
    expect(data.answer).toContain('Shree Laxmi Wholesalers');
    expect(data.answer).toContain('57.4%');
    expect(data.evidence.risk_count).toBeGreaterThanOrEqual(1);
  });

  it('Test 5: "Am I ready for a loan?" -> Returns finance readiness index and bank matches with interest rates', async () => {
    const req = createRequest({ question: 'Am I ready for a loan?' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.answer).toContain('Financial Readiness Index');
    expect(data.answer).toContain('HDFC Bank');
    expect(data.answer).toContain('Sanction Likelihood');
    expect(data.evidence.readiness_score).toBeGreaterThan(50);
    expect(data.evidence.sanction_prob_pct).toBeGreaterThan(70);
  });

  it('Test 6: "How profitable are my products?" -> Identifies top margin and loss-making items', async () => {
    const req = createRequest({ question: 'How profitable are my products?' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.answer).toContain('Product Profitability & Contribution Margins');
    expect(data.answer).toContain('Loss-Making Items');
    expect(data.evidence.loss_making_count).toBeGreaterThan(0);
  });

  it('Test 7: "What happens if my sales increase by 20%?" -> Runs deterministic scenario simulation', async () => {
    const req = createRequest({ question: 'What happens if my sales increase by 20%?' });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.answer).toContain('Simulation Results: +20% Sales Increase');
    expect(data.answer).toContain('Projected Ending Cash');
    expect(data.evidence.scenario_end_cash).toBeGreaterThan(data.evidence.baseline_end_cash);
  });

  it('Test 8: Multi-Turn Conversation (Context Memory)', async () => {
    // Turn 1: How much did I sell today?
    const req1 = createRequest({ question: 'How much did I sell today?' });
    const res1 = await POST(req1);
    const data1 = await res1.json();
    expect(data1.answer).toContain("Today's Sales:");
    expect(data1.evidence.today_sales_amount).toBeGreaterThan(0);

    // Turn 2: Is that good? (Following up on sales)
    const historyTurn2 = [
      { role: 'user', text: 'How much did I sell today?' },
      { role: 'agent', text: data1.answer },
    ];
    const req2 = createRequest({
      question: 'Is that good?',
      history: historyTurn2,
    });
    const res2 = await POST(req2);
    const data2 = await res2.json();
    expect(data2.answer).toContain("Yes, today's sales are performing well");
    expect(data2.answer).toContain('average');

    // Turn 3: What about yesterday? (Continuing the sales conversation)
    const historyTurn3 = [
      ...historyTurn2,
      { role: 'user', text: 'Is that good?' },
      { role: 'agent', text: data2.answer },
    ];
    const req3 = createRequest({
      question: 'What about yesterday?',
      history: historyTurn3,
    });
    const res3 = await POST(req3);
    const data3 = await res3.json();
    expect(data3.answer).toContain("Yesterday's Sales Comparison");
    expect(data3.evidence.yesterday_sales).toBeGreaterThan(0);
    expect(data3.evidence.today_sales).toBeGreaterThan(0);
  });

  it('Test 9: Gracefully handles unsupported requests without hallucinations', async () => {
    const req = createRequest({ question: 'Can you order a pizza for my shop?' });
    const res = await POST(req);
    const data = await res.json();

    expect(data.answer).toContain("I can't perform that action yet");
    expect(data.answer).toContain('sales, inventory, cash position, risks, loan readiness, and procurement');
  });
});
