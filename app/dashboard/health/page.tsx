'use client';

import { useEffect, useState } from 'react';
import { HeartPulse } from 'lucide-react';
import type { HealthScoreSnapshot } from '@/lib/db/types';
import { describeHealthStatus } from '@/lib/engines/health_status';
import { useBusiness } from '@/components/AuthContext';

export default function FinancialHealthPage() {
  const { businessId } = useBusiness();
  const [health, setHealth] = useState<HealthScoreSnapshot | null>(null);

  useEffect(() => {
    if (!businessId) return;
    fetch(`/api/business/${businessId}/financial-health`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setHealth(d); })
      .catch(console.error);
  }, [businessId]);

  if (!health) {
    return (
      <div className="p-12 text-center text-[#6B7280] animate-pulse text-xs font-numeral">
        Calculating Financial Health Index &amp; Sub-Scores...
      </div>
    );
  }

  const subItems = [
    { key: 'cash_stability', name: 'Cash Stability Score', weight: '25%', score: health.sub_scores.cash_stability, desc: 'Target: 30 days operating expense liquidity buffer.' },
    { key: 'profitability', name: 'Profitability Baseline', weight: '20%', score: health.sub_scores.profitability, desc: 'Target: 15% net profit margin on gross merchandise value.' },
    { key: 'customer_payment_reliability', name: 'Customer Payment Reliability', weight: '20%', score: health.sub_scores.customer_payment_reliability, desc: 'On-time vs overdue customer receivables ratio.' },
    { key: 'inventory_efficiency', name: 'Inventory Efficiency', weight: '20%', score: health.sub_scores.inventory_efficiency, desc: 'Stock turnover velocity avoiding capital lockup in dead inventory.' },
    { key: 'supplier_dependency', name: 'Supplier Dependency (Inverted)', weight: '15%', score: health.sub_scores.supplier_dependency, desc: 'Single supplier spend concentration risk score.' },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Holistic Business Evaluation
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <HeartPulse className="w-6 h-6 text-[#059669]" />
            Financial Health
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            A single explainable 0–100 score summarizing business health, backed by audited mathematical sub-scores.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-numeral text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-1.5 rounded-xl font-bold">
          <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
          <span>Health Engine v2.6 Active</span>
        </div>
      </div>

      {/* Main Score Hero Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E8E5DD] border-t-4 border-t-[#C9922E] shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8">
        <div className="flex items-center gap-5 sm:gap-6">
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center rounded-full bg-[#FAFAF7] border-4 border-[#C9922E] shadow-sm shrink-0">
            <div className="text-center">
              <span className="font-display text-4xl sm:text-5xl font-bold text-[#0B2A20]">{health.score}</span>
              <span className="block text-[10px] text-[#6B7280] font-numeral font-bold uppercase tracking-wider">/ 100</span>
            </div>
          </div>

          <div>
            <span className={`text-[10px] font-numeral font-bold px-3 py-1 rounded-full uppercase tracking-wider ${describeHealthStatus(health.score).className}`}>
              {describeHealthStatus(health.score).detail}
            </span>
            <h2 className="font-display text-2xl font-bold text-[#0B2A20] mt-2">
              Overall Business Health
            </h2>
            <p className="text-xs text-[#6B7280] mt-1">
              Calculated across 180 days of verified transaction and commerce ledger data.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] text-xs space-y-2.5 w-full md:w-64 font-numeral">
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Confidence Rating:</span>
            <span className="font-bold text-[#C9922E]">{health.confidence}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7280]">History Window:</span>
            <span className="font-bold text-[#0B2A20]">{health.history_days} Days</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Formula Type:</span>
            <span className="font-bold text-[#047857]">Audited Math</span>
          </div>
        </div>
      </div>

      {/* Sub-Scores List */}
      <div className="space-y-4">
        <h3 className="text-xs font-numeral uppercase tracking-widest text-[#6B7280] font-bold">
          Weighted Sub-Score Breakdown
        </h3>

        <div className="grid grid-cols-1 gap-3.5">
          {subItems.map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-white border border-[#E8E5DD] hover:border-[#059669] transition-all flex items-center justify-between gap-4 shadow-2xs"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] text-[#059669] font-numeral font-bold text-xs flex items-center justify-center shrink-0">
                  {item.weight}
                </div>
                <div>
                  <div className="text-sm font-bold text-[#0B2A20]">{item.name}</div>
                  <div className="text-xs text-[#6B7280] mt-0.5">{item.desc}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="w-32 bg-[#F3F3ED] h-2 rounded-full overflow-hidden border border-[#E8E5DD] hidden sm:block">
                  <div className="bg-[#059669] h-full rounded-full" style={{ width: `${item.score}%` }} />
                </div>
                <span className="font-numeral text-base font-bold text-[#059669] w-14 text-right">
                  {item.score}/100
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
