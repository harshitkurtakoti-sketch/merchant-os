'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  HeartPulse,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  IndianRupee,
  Layers,
  LineChart,
  ShoppingBag
} from 'lucide-react';
import type { HealthScoreSnapshot, RiskEvent } from '@/lib/db/types';
import type { DigitalTwinSnapshot } from '@/lib/engines/digital_twin';
import { describeHealthStatus } from '@/lib/engines/health_status';
import { useBusiness } from '@/components/AuthContext';

export default function CommandCenter() {
  const router = useRouter();
  const { businessId, businessName } = useBusiness();
  const [health, setHealth] = useState<HealthScoreSnapshot | null>(null);
  const [twin, setTwin] = useState<DigitalTwinSnapshot | null>(null);
  const [risks, setRisks] = useState<RiskEvent[]>([]);
  const [aiInput, setAiInput] = useState('');

  useEffect(() => {
    if (!businessId) return;

    fetch(`/api/business/${businessId}/financial-health`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setHealth(d); })
      .catch(console.error);

    fetch(`/api/business/${businessId}/digital-twin`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setTwin(d); })
      .catch(console.error);

    fetch(`/api/business/${businessId}/risk`)
      .then(r => r.json())
      .then((d: { risk_events?: RiskEvent[] }) => setRisks(d?.risk_events || []))
      .catch(console.error);
  }, [businessId]);

  const handleAskAI = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    router.push(`/dashboard/agent?q=${encodeURIComponent(aiInput)}`);
  };

  const healthStatus = health ? describeHealthStatus(health.score) : null;

  if (!health || !twin) {
    return (
      <div className="p-12 text-center text-[#6B7280] animate-pulse text-xs font-numeral font-medium">
        Calibrating Business Digital Twin &amp; Initializing Deterministic Engine...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header Greeting */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Executive Command Center • {businessName}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] leading-tight">
            Know before you spend.<br />
            <span className="text-[#059669]">Simulate before you decide.</span>
          </h1>
          <p className="text-xs text-[#6B7280] mt-2 font-normal max-w-md leading-relaxed">
            Your digital bahi-khata — every rupee tracked, every risk surfaced, every decision backed by math.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="text-[11px] font-numeral text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 rounded-full flex items-center gap-2 font-bold shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
            Deterministic Twin State Active
          </span>
        </div>
      </div>

      {/* Decision Simulation Assistant Bar */}
      <div className="p-6 sm:p-7 rounded-2xl bg-[#0B2A20] text-[#FAFAF7] border border-[#1B4537] shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-numeral font-bold text-[#C9922E] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#C9922E] shrink-0" />
              Decision Simulation Co-Pilot
            </div>
            <div className="font-display text-2xl sm:text-3xl text-[#FAFAF7]">
              &quot;Can I afford ₹3,00,000 of new inventory?&quot;
            </div>
            <p className="text-xs text-[#D1D5DB]">
              Ask any procurement, pricing, or debt assumption — MerchantOS computes the cash runway before you commit.
            </p>
          </div>

          <form onSubmit={handleAskAI} className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              placeholder="Ask a financial decision question..."
              value={aiInput}
              onChange={e => setAiInput(e.target.value)}
              className="w-full lg:w-80 bg-[#0F3327] border border-[#1B4537] rounded-xl px-4 py-3 text-xs text-[#FAFAF7] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] transition-all font-sans"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-[#10B981] hover:bg-[#059669] text-[#0B2A20] font-bold text-xs uppercase font-numeral tracking-wider rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-1.5 shrink-0"
            >
              <span>Simulate</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#0B2A20]" />
            </button>
          </form>
        </div>
      </div>

      {/* 3 Core Financial Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
        {/* Card 1: Business Health Score */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] border-t-4 border-t-[#C9922E] shadow-sm flex flex-col justify-between hover:border-[#C9922E] transition-all duration-300">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-numeral uppercase tracking-wider text-[#6B7280] font-bold flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-[#C9922E] shrink-0" /> Financial Health
              </span>
              <span className="text-[10px] bg-[#FEF9EE] text-[#C9922E] border border-[#F7E5B5] px-2.5 py-0.5 rounded font-numeral font-bold">
                {health.confidence} Confidence
              </span>
            </div>

            <div className="flex items-baseline gap-3 my-2">
              <span className="font-display text-5xl sm:text-6xl font-bold text-[#0B2A20]">{health.score}</span>
              <span className="text-base font-numeral text-[#6B7280]">/ 100</span>
              <span className={`text-[11px] font-numeral font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border ml-auto ${describeHealthStatus(health.score).className}`}>
                {describeHealthStatus(health.score).label}
              </span>
            </div>
          </div>

          <div className="space-y-2 mt-4 pt-4 border-t border-[#E8E5DD] text-xs">
            <div className="flex justify-between text-[#6B7280]">
              <span>Cash Stability</span>
              <span className="font-numeral font-bold text-[#0B2A20]">{health.sub_scores.cash_stability}/100</span>
            </div>
            <div className="flex justify-between text-[#6B7280]">
              <span>Profitability Baseline</span>
              <span className="font-numeral font-bold text-[#0B2A20]">{health.sub_scores.profitability}/100</span>
            </div>

            <Link href="/dashboard/health" className="text-xs text-[#059669] hover:text-[#047857] font-bold pt-2 flex items-center gap-1 transition-colors">
              <span>View full score breakdown</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 2: Cash & Working Capital */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] border-t-4 border-t-[#059669] shadow-sm flex flex-col justify-between hover:border-[#059669] transition-all duration-300">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-numeral uppercase tracking-wider text-[#6B7280] font-bold flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-[#059669] shrink-0" /> Cash Position
              </span>
              <span className="text-[10px] text-[#6B7280] font-numeral">Live Ledger</span>
            </div>

            <div className="my-2">
              <div className="font-numeral text-3xl sm:text-4xl font-bold text-[#0B2A20]">
                ₹{twin.money.cash_balance.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-[#6B7280] mt-1 font-numeral">
                Net Working Capital: <span className="text-[#047857] font-bold">₹{twin.money.net_working_capital.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#E8E5DD] text-xs">
            <div className="p-2.5 rounded-lg bg-[#FAFAF7] border border-[#E8E5DD]">
              <div className="text-[10px] text-[#6B7280] font-numeral">Open Receivables</div>
              <div className="text-[#0B2A20] font-numeral font-bold mt-0.5">₹{twin.money.open_receivables.toLocaleString('en-IN')}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FAFAF7] border border-[#E8E5DD]">
              <div className="text-[10px] text-[#6B7280] font-numeral">Open Payables</div>
              <div className="text-[#0B2A20] font-numeral font-bold mt-0.5">₹{twin.money.open_payables.toLocaleString('en-IN')}</div>
            </div>

            <Link href="/dashboard/time-machine" className="col-span-2 text-xs text-[#059669] hover:text-[#047857] font-bold pt-1 flex items-center gap-1 transition-colors">
              <span>Open Financial Time Machine</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 3: Active Risk Alerts */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] border-t-4 border-t-[#D97706] shadow-sm flex flex-col justify-between hover:border-[#D97706] transition-all duration-300">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-numeral uppercase tracking-wider text-[#6B7280] font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" /> Risk Signals
              </span>
              <span className="text-[10px] bg-[#FEF9EE] text-[#D97706] border border-[#F7E5B5] px-2.5 py-0.5 rounded font-numeral font-bold">
                {risks.length} Detected
              </span>
            </div>

            <div className="space-y-2.5 my-2">
              {risks.slice(0, 2).map((r, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] text-xs">
                  <div className="font-bold text-[#0B2A20]">{r.rule_triggered}</div>
                  <div className="text-[11px] text-[#6B7280] mt-0.5 line-clamp-1">
                    {typeof r.evidence.phrasing_template === 'string' ? r.evidence.phrasing_template : 'Review concentration baseline.'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8E5DD]">
            <Link href="/dashboard/risk" className="text-xs text-[#D97706] hover:underline font-bold flex items-center gap-1">
              <span>Review all risk events</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Fast Access Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Time Machine', desc: '90-Day Cash Trajectory', href: '/dashboard/time-machine', icon: LineChart },
          { label: 'Scenario Simulator', desc: 'What-If Stress Models', href: '/dashboard/scenarios', icon: Layers },
          { label: 'Commerce Intelligence', desc: 'True Contribution Margins', href: '/dashboard/commerce', icon: ShoppingBag },
          { label: 'Loan Simulator', desc: 'Reverse Loan Impact', href: '/dashboard/loan-simulator', icon: TrendingUp },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <Link
              key={idx}
              href={item.href}
              className="p-4 rounded-xl bg-white border border-[#E8E5DD] hover:border-[#059669] transition-all flex items-center gap-3 group shadow-2xs"
            >
              <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0 group-hover:bg-[#059669] group-hover:text-white transition-colors">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#0B2A20] group-hover:text-[#059669] transition-colors">{item.label}</div>
                <div className="text-[10px] text-[#6B7280] font-numeral">{item.desc}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
