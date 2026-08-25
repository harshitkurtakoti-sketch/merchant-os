'use client';

import { useEffect, useState } from 'react';
import { Award, ShieldCheck } from 'lucide-react';
import type { FinanceReadinessSnapshot } from '@/lib/db/types';

import { useBusiness } from '@/components/AuthContext';

export default function FinanceReadinessPage() {
  const { businessId } = useBusiness();
  const [readiness, setReadiness] = useState<FinanceReadinessSnapshot | null>(null);

  useEffect(() => {
    if (!businessId) return;
    fetch(`/api/business/${businessId}/finance-readiness`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setReadiness(d); })
      .catch(console.error);
  }, [businessId]);

  if (!readiness) {
    return (
      <div className="p-12 text-center text-[#6B7280] animate-pulse text-xs font-numeral">
        Computing Financing Readiness Score &amp; Underwriting Criteria...
      </div>
    );
  }

  const subItems = [
    { name: 'Cash Flow Stability', weight: '20%', score: readiness.sub_scores.cash_flow_stability },
    { name: 'Revenue Consistency', weight: '20%', score: readiness.sub_scores.revenue_consistency },
    { name: 'Profitability Baseline', weight: '15%', score: readiness.sub_scores.profitability },
    { name: 'Receivables Quality', weight: '15%', score: readiness.sub_scores.receivables_quality },
    { name: 'Inventory Health', weight: '10%', score: readiness.sub_scores.inventory_health },
    { name: 'Growth Trajectory', weight: '10%', score: readiness.sub_scores.growth_trend },
    { name: 'Debt Burden (Inverted)', weight: '5%', score: readiness.sub_scores.debt_burden },
    { name: 'Payment Behavior', weight: '5%', score: readiness.sub_scores.payment_behavior },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Institutional Credit Readiness
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <Award className="w-6 h-6 text-[#059669]" />
            Finance Readiness
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Underwriting-grade credit profile built from verified merchant ledger behavior.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-numeral text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-1.5 rounded-xl font-bold">
          <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
          <span>Underwriting Engine Active</span>
        </div>
      </div>

      {/* Compliance Disclaimer */}
      <div className="p-4 rounded-xl bg-white border border-[#E8E5DD] flex items-start gap-3 shadow-xs">
        <ShieldCheck className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
        <div className="text-xs text-[#4B5563] leading-relaxed">
          <strong className="text-[#0B2A20]">FinTech Compliance Disclaimer:</strong> MerchantOS provides decision intelligence and credit preparedness evaluation only. It does not originate loans, issue binding credit approvals, or guarantee financing. Rates, eligibility and approval are subject to the lender&apos;s current terms and final underwriting assessment.
        </div>
      </div>

      {/* Main Score Hero Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E8E5DD] border-t-4 border-t-[#C9922E] shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8">
        <div className="flex items-center gap-5 sm:gap-6 w-full md:w-auto">
          {/* Ring Gauge */}
          <div className="relative w-24 h-24 sm:w-32 sm:h-32 flex items-center justify-center rounded-full bg-[#FAFAF7] border-4 border-[#C9922E] shadow-sm shrink-0">
            <div className="text-center">
              <span className="font-display text-4xl sm:text-5xl font-bold text-[#0B2A20]">{readiness.score}</span>
              <span className="block text-[10px] text-[#6B7280] font-numeral font-bold uppercase tracking-wider">/ 100</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-numeral font-bold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 rounded-full uppercase tracking-wider">
              Financially Prepared
            </span>
            <h2 className="font-display text-2xl font-bold text-[#0B2A20] mt-2">
              Credit Preparedness Index
            </h2>
            <p className="text-xs text-[#6B7280] mt-1 max-w-md italic font-display text-base text-[#0B2A20]/80 leading-relaxed">
              &ldquo;{readiness.qualifying_statement}&rdquo;
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] text-xs space-y-2.5 w-full md:w-64 font-numeral">
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Confidence Level:</span>
            <span className="font-bold text-[#C9922E]">{readiness.confidence}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6B7280]">Audited Ledger:</span>
            <span className="font-bold text-[#0B2A20]">100% (180 Days)</span>
          </div>
        </div>
      </div>

      {/* Sub-Scores Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-numeral uppercase tracking-widest text-[#6B7280] font-bold">
          Underwriting Component Breakdown
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {subItems.map((item, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-white border border-[#E8E5DD] hover:border-[#059669] transition-all flex items-center justify-between shadow-2xs">
              <div>
                <div className="text-xs font-bold text-[#0B2A20]">{item.name}</div>
                <div className="text-[10px] text-[#6B7280] font-numeral mt-0.5">Factor Weight: {item.weight}</div>
              </div>
              <span className="font-numeral text-sm font-bold text-[#059669]">{item.score}/100</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
