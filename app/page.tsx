'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Store,
  Sparkles,
  Loader2
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useBusiness } from '@/components/AuthContext';

export default function LandingPage() {
  const router = useRouter();
  const { setBusinessId, updateBusinessProfile } = useBusiness();
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  // Interactive Hero & Time Machine State
  const [heroScenario, setHeroScenario] = useState<'base' | 'inventory' | 'discount'>('base');
  const [interactiveSalesDelta, setInteractiveSalesDelta] = useState<-20 | 0 | 20>(-20);

  // Time Machine visual trajectory coordinates (viewBox 460×220; labels at y≈16, safety line at y≈178)
  const heroTrajectoryPaths = {
    base:      'M 20 150 Q 140 110, 240 118 T 440 68',
    inventory: 'M 20 150 Q 140 158, 240 165 T 440 110',
    discount:  'M 20 150 Q 140 130, 240 142 T 440 130',
  };

  const handleLaunchInstantDemo = async () => {
    setIsDemoLoading(true);
    try {
      const res = await fetch('/api/demo/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business_id: 'biz_rukmini_store',
          business_name: "Rukmini's Kirana Store",
          category: 'retail',
          initial_cash: 245000,
        }),
      });
      if (res.ok) {
        setBusinessId('biz_rukmini_store', "Rukmini's Kirana Store");
        updateBusinessProfile({
          businessId: 'biz_rukmini_store',
          businessName: "Rukmini's Kirana Store",
          category: 'retail',
          monthlyTurnover: 450000,
          initialCash: 245000,
          monthlyOpex: 89000,
          customerCreditDays: 14,
          supplierTermsDays: 30,
          ownerName: 'Rukmini Devi',
          initializedAt: new Date().toISOString(),
        });
      }
      router.push('/dashboard');
    } catch (e) {
      console.error(e);
      router.push('/dashboard');
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FAFAF7] text-[#13221C] font-sans selection:bg-[#059669]/20 selection:text-[#0B2A20] flex flex-col justify-between">
      {/* Navigation */}
      <nav className="border-b border-[#E8E5DD] bg-white/90 backdrop-blur-md sticky top-0 z-50 transition-all duration-300 w-full">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <BrandLogo className="w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-300 group-hover:scale-105" />
            <div className="flex flex-col">
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0B2A20] leading-none">
                Merchant<span className="text-[#059669]">OS</span>
              </span>
              <span className="font-numeral text-[8px] sm:text-[9px] uppercase tracking-[0.2em] text-[#6B7280] font-medium mt-0.5 hidden xs:inline">
                Digital Bahi-Khata &amp; Simulator
              </span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-7 text-xs font-semibold text-[#4B5563]">
            <a href="#simulate" className="hover:text-[#0B2A20] transition-colors">
              Cash Simulator
            </a>
            <a href="#method" className="hover:text-[#0B2A20] transition-colors">
              The Method
            </a>
            <a href="#architecture" className="hover:text-[#0B2A20] transition-colors">
              Digital Twin
            </a>
            <a href="#trust" className="hover:text-[#0B2A20] transition-colors">
              Zero-Hallucination
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/dashboard"
              className="text-xs font-bold text-[#0B2A20] bg-[#F3F3ED] hover:bg-[#E8E5DD] border border-[#DCD8CD] px-2.5 sm:px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0"
            >
              <Store className="w-3.5 h-3.5 text-[#059669]" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <button
              onClick={handleLaunchInstantDemo}
              disabled={isDemoLoading}
              className="text-xs font-bold px-3 sm:px-4 py-2 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] active:scale-[0.98] text-[#FAFAF7] transition-all duration-200 shadow-md shadow-[#0B2A20]/15 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {isDemoLoading ? (
                <Loader2 className="w-3.5 h-3.5 text-[#10B981] animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
              )}
              <span>{isDemoLoading ? 'Seeding...' : 'Launch Demo'}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Section 1: Hero */}
        <section className="relative pt-8 sm:pt-16 md:pt-20 pb-12 sm:pb-24 overflow-hidden border-b border-[#E8E5DD] bg-gradient-to-b from-[#FAFAF7] via-white to-[#FAFAF7]">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10">
            {/* Trust Eyebrow */}
            <div className="text-center mb-4 sm:mb-6">
              <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[9px] sm:text-[11px] font-numeral font-bold uppercase tracking-wider shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                <span>100% Math • 0% AI Guesswork • Deterministic Twin</span>
              </div>
            </div>

            {/* Headline */}
            <div className="text-center max-w-4xl mx-auto space-y-3 sm:space-y-5">
              <h1 className="font-display text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-[#0B2A20] leading-[1.12]">
                Merchant OS — <br className="hidden sm:inline" />
                <span className="text-[#059669]">
                  Your Business, One Smart Platform.
                </span>
              </h1>
              
              {/* Core Pillars */}
              <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs sm:text-base md:text-xl font-display font-semibold text-[#0B2A20] pt-0.5">
                <span className="text-[#059669]">Manage.</span>
                <span className="text-[#9CA3AF]">•</span>
                <span className="text-[#0B2A20]">Automate.</span>
                <span className="text-[#9CA3AF]">•</span>
                <span className="text-[#059669]">Analyze.</span>
                <span className="text-[#9CA3AF]">•</span>
                <span className="text-[#0B2A20]">Grow.</span>
              </div>

              <p className="text-xs sm:text-base md:text-lg text-[#4B5563] max-w-2xl mx-auto leading-relaxed pt-1 font-normal">
                Everything a modern merchant needs, in one place. A digital bahi-khata and decision intelligence engine for Indian kiranas &amp; MSMEs. Simulate cash runways, restocking, and growth before committing a single rupee.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-5 sm:pt-8 pb-6 sm:pb-12 max-w-md mx-auto sm:max-w-none">
              <button
                onClick={handleLaunchInstantDemo}
                disabled={isDemoLoading}
                className="w-full sm:w-auto px-7 sm:px-8 py-3.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs sm:text-sm transition-all duration-200 shadow-lg shadow-[#0B2A20]/20 flex items-center justify-center gap-2.5 active:scale-[0.98] cursor-pointer"
              >
                {isDemoLoading ? (
                  <Loader2 className="w-4 h-4 text-[#10B981] animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#10B981]" />
                )}
                <span>1-Click Launch Live Demo</span>
                <ArrowRight className="w-4 h-4 text-[#10B981]" />
              </button>
              <Link
                href="/onboarding"
                className="w-full sm:w-auto px-6 sm:px-7 py-3.5 rounded-xl bg-white hover:bg-[#F3F3ED] border border-[#DCD8CD] text-[#0B2A20] font-bold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-2xs"
              >
                <span>Setup Custom Twin</span>
                <ArrowUpRight className="w-4 h-4 text-[#6B7280]" />
              </Link>
            </div>

            {/* Interactive Hero Widget */}
            <div id="architecture" className="max-w-4xl mx-auto p-3.5 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-xl shadow-[#0B2A20]/05 space-y-4 sm:space-y-6 scroll-mt-24 w-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8E5DD] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse shrink-0" />
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">
                      Interactive Cash Trajectory Engine
                    </h3>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#6B7280] font-numeral mt-0.5">
                    Live Digital Twin: Rukmini Kirana (₹2,45,000 Opening Balance)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3F3ED] rounded-xl border border-[#E8E5DD] self-start sm:self-auto font-numeral text-xs">
                  <button
                    onClick={() => setHeroScenario('base')}
                    className={`px-3 py-1.5 rounded-lg transition-all text-xs ${
                      heroScenario === 'base'
                        ? 'bg-[#0B2A20] text-[#FAFAF7] font-bold shadow-xs'
                        : 'text-[#6B7280] hover:text-[#0B2A20]'
                    }`}
                  >
                    Base State
                  </button>
                  <button
                    onClick={() => setHeroScenario('inventory')}
                    className={`px-3 py-1.5 rounded-lg transition-all text-xs ${
                      heroScenario === 'inventory'
                        ? 'bg-[#0B2A20] text-[#FAFAF7] font-bold shadow-xs'
                        : 'text-[#6B7280] hover:text-[#0B2A20]'
                    }`}
                  >
                    +₹50k Stock
                  </button>
                  <button
                    onClick={() => setHeroScenario('discount')}
                    className={`px-3 py-1.5 rounded-lg transition-all text-xs ${
                      heroScenario === 'discount'
                        ? 'bg-[#0B2A20] text-[#FAFAF7] font-bold shadow-xs'
                        : 'text-[#6B7280] hover:text-[#0B2A20]'
                    }`}
                  >
                    -10% Discount
                  </button>
                </div>
              </div>

              {/* Trajectory Canvas Visual */}
              <div className="relative h-44 sm:h-56 bg-[#FAFAF7] rounded-xl border border-[#E8E5DD] overflow-hidden flex flex-col p-2">
                <svg
                  className="w-full flex-1"
                  viewBox="0 0 460 220"
                  preserveAspectRatio="xMidYMid meet"
                >
                  {/* X-axis day labels */}
                  <text x="20"  y="18" fill="#6B7280" fontSize="11" fontFamily="monospace">Day 0 (₹2.45L)</text>
                  <text x="162" y="18" fill="#6B7280" fontSize="11" fontFamily="monospace" textAnchor="middle">Day 30</text>
                  <text x="310" y="18" fill="#6B7280" fontSize="11" fontFamily="monospace" textAnchor="middle">Day 60</text>
                  <text x="440" y="18" fill="#6B7280" fontSize="11" fontFamily="monospace" textAnchor="end">Day 90</text>

                  {/* Safety Floor Line */}
                  <line x1="20" y1="178" x2="440" y2="178" stroke="#DC2626" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6" />
                  <text x="270" y="172" fill="#DC2626" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                    Safety Threshold: ₹75,000
                  </text>

                  {/* Projected Path */}
                  <path
                    d={heroTrajectoryPaths[heroScenario]}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>

                {/* Trajectory Outcome Card */}
                <div className="z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-2 border-t border-[#E8E5DD] text-xs">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 font-numeral">
                    <span className="text-[#6B7280] text-[11px] sm:text-xs">Projected Day 90 Cash:</span>
                    <span className="font-bold text-xs sm:text-sm text-[#0B2A20]">
                      {heroScenario === 'base' && '₹3,82,400 (+56%)'}
                      {heroScenario === 'inventory' && '₹1,94,200 (Buffer Healthy)'}
                      {heroScenario === 'discount' && '₹1,18,500 (Tight Working Capital)'}
                    </span>
                  </div>

                  <span
                    className={`font-numeral text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full self-start sm:self-auto shrink-0 ${
                      heroScenario === 'base'
                        ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                        : heroScenario === 'inventory'
                        ? 'bg-[#FEF9EE] text-[#C9922E] border border-[#F7E5B5]'
                        : 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                    }`}
                  >
                    {heroScenario === 'base' && 'Optimal Runway'}
                    {heroScenario === 'inventory' && 'Controlled Liquidity'}
                    {heroScenario === 'discount' && 'Margin Compression Alert'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Problem Statement */}
        <section className="py-12 sm:py-20 border-b border-[#E8E5DD] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 space-y-2">
              <div className="text-[11px] font-numeral font-bold uppercase tracking-[0.2em] text-[#C9922E]">
                The Core Problem
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#0B2A20]">
                Every business decision is a blind financial gamble.
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Until now, merchants had to act on intuition and hope cash wouldn&apos;t run out 45 days later.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              <div className="p-5 sm:p-6 rounded-2xl bg-[#FAFAF7] border border-[#E8E5DD] space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center font-numeral font-bold">
                  01
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B2A20]">Buy Blind</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Bulk order ₹1,00,000 of FMCG inventory to get a 6% supplier discount, only to lock up all liquidity when store rent and staff salaries are due.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-[#FAFAF7] border border-[#E8E5DD] space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#FEF9EE] text-[#C9922E] flex items-center justify-center font-numeral font-bold">
                  02
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B2A20]">Discount Blind</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Run a 15% festive promotion to boost footfall, unaware that gateway fees, delivery costs, and packaging turn profitable items into loss leaders.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-[#FAFAF7] border border-[#E8E5DD] space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center font-numeral font-bold">
                  03
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B2A20]">Borrow Blind</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Take a high-interest unsecured working capital loan before calculating whether future net cash inflows can service the daily or monthly EMIs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: The Method */}
        <section id="method" className="py-12 sm:py-24 border-b border-[#E8E5DD] bg-[#FAFAF7]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 space-y-2">
              <div className="text-[11px] font-numeral font-bold uppercase tracking-[0.2em] text-[#059669]">
                The MerchantOS Framework
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#0B2A20]">
                ASK → SIMULATE → EXPLAIN → ACT
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                A closed-loop decision framework that protects your business from cash distress.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] space-y-3 hover:border-[#059669] transition-all">
                <div className="text-xs font-numeral font-bold text-[#059669]">STEP 01</div>
                <h4 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">Ask in Natural Language</h4>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Ask conversational questions via text or voice: &quot;Can I afford to buy ₹80,000 of rice stock this week?&quot;
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] space-y-3 hover:border-[#059669] transition-all">
                <div className="text-xs font-numeral font-bold text-[#059669]">STEP 02</div>
                <h4 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">Simulate Deterministically</h4>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  The engine clones your digital twin, injects the decision parameters, and propagates cash changes over 30 to 180 days.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] space-y-3 hover:border-[#059669] transition-all">
                <div className="text-xs font-numeral font-bold text-[#059669]">STEP 03</div>
                <h4 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">Explain with Evidence</h4>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Review calculated outcomes with exact mathematical breakdown: cash runway dip date, safe order quantity, and break-even sales.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] space-y-3 hover:border-[#059669] transition-all">
                <div className="text-xs font-numeral font-bold text-[#059669]">STEP 04</div>
                <h4 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">Act with Certainty</h4>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Commit transactions, negotiate supplier terms, or adjust pricing backed by immutable audit records.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Interactive Financial Time Machine */}
        <section id="simulate" className="py-12 sm:py-24 border-b border-[#E8E5DD] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4 sm:space-y-5">
                <div className="text-[11px] font-numeral font-bold uppercase tracking-[0.2em] text-[#C9922E]">
                  Propagated Cash Engine
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#0B2A20]">
                  The Financial Time Machine.
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                  Look forward 30, 60, 90, or 180 days. See exactly when supplier payables and slow customer collections collide to trigger a cash deficit.
                </p>

                <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] space-y-3">
                  <div className="text-xs font-bold text-[#0B2A20]">Test a Revenue Stress Scenario:</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setInteractiveSalesDelta(-20)}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-numeral font-bold transition-all ${
                        interactiveSalesDelta === -20
                          ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                          : 'bg-white text-[#6B7280] border border-[#E8E5DD]'
                      }`}
                    >
                      -20% Dip
                    </button>
                    <button
                      onClick={() => setInteractiveSalesDelta(0)}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-numeral font-bold transition-all ${
                        interactiveSalesDelta === 0
                          ? 'bg-[#F3F3ED] text-[#0B2A20] border border-[#DCD8CD]'
                          : 'bg-white text-[#6B7280] border border-[#E8E5DD]'
                      }`}
                    >
                      Baseline
                    </button>
                    <button
                      onClick={() => setInteractiveSalesDelta(20)}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-numeral font-bold transition-all ${
                        interactiveSalesDelta === 20
                          ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                          : 'bg-white text-[#6B7280] border border-[#E8E5DD]'
                      }`}
                    >
                      +20% Growth
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="p-4 sm:p-6 rounded-2xl bg-[#0B2A20] text-[#FAFAF7] border border-[#1B4537] shadow-xl space-y-4 sm:space-y-5">
                  <div className="flex items-center justify-between border-b border-[#1B4537] pb-3">
                    <span className="font-numeral text-[11px] sm:text-xs text-[#10B981] uppercase font-bold tracking-wider">
                      90-Day Cash Trajectory Simulation
                    </span>
                    <span className="font-numeral text-[11px] sm:text-xs text-[#A7F3D0]">
                      {interactiveSalesDelta > 0 ? `+${interactiveSalesDelta}%` : `${interactiveSalesDelta}%`} Revenue
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 font-numeral">
                    <div className="p-3 rounded-xl bg-[#0F3327] border border-[#1B4537]">
                      <div className="text-[10px] text-[#A7F3D0] uppercase">Projected Net Cash</div>
                      <div className="text-base sm:text-lg font-bold text-[#FAFAF7] mt-1">
                        {interactiveSalesDelta === -20 && '₹1,32,000'}
                        {interactiveSalesDelta === 0 && '₹3,82,400'}
                        {interactiveSalesDelta === 20 && '₹5,14,000'}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#0F3327] border border-[#1B4537]">
                      <div className="text-[10px] text-[#A7F3D0] uppercase">Runway Floor</div>
                      <div className="text-base sm:text-lg font-bold text-[#C9922E] mt-1">₹75,000</div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#0F3327] border border-[#1B4537]">
                      <div className="text-[10px] text-[#A7F3D0] uppercase">Liquidity Health</div>
                      <div className={`text-base sm:text-lg font-bold mt-1 ${interactiveSalesDelta === -20 ? 'text-[#EF4444]' : 'text-[#10B981]'}`}>
                        {interactiveSalesDelta === -20 ? 'Caution' : 'Optimal'}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#071D16] border border-[#1B4537] text-xs text-[#D1D5DB] leading-relaxed">
                    {interactiveSalesDelta === -20 ? (
                      <span className="text-[#FCA5A5] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-[#EF4444]" />
                        Warning: Cash approaches the ₹75,000 safety threshold on Day 42 when major supplier payables mature.
                      </span>
                    ) : (
                      <span className="text-[#A7F3D0] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-[#10B981]" />
                        Cash runway remains above safe thresholds throughout the full 90-day projection period.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Trust Architecture */}
        <section id="trust" className="py-12 sm:py-20 border-b border-[#E8E5DD] bg-[#FAFAF7]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 space-y-2">
              <div className="text-[11px] font-numeral font-bold uppercase tracking-[0.2em] text-[#059669]">
                Zero-Hallucination Architecture
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#0B2A20]">
                Deterministic math. Transparent reasoning.
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Large language models are only used to explain results — never to invent financial numbers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] space-y-3">
                <div className="text-xs font-numeral font-bold text-[#059669]">LAYER 1: COMPUTATION</div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">Deterministic Engine</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  All cash balances, inventory velocity, margins, and readiness scores are computed by strict mathematical formulas.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] space-y-3">
                <div className="text-xs font-numeral font-bold text-[#059669]">LAYER 2: EXPLANATION</div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">AI Co-Pilot Translation</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Translates dry simulation matrices into clear, actionable advice in conversational English or regional languages.
                </p>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E8E5DD] space-y-3">
                <div className="text-xs font-numeral font-bold text-[#059669]">LAYER 3: VERIFICATION</div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0B2A20]">Proof &amp; Tool Tracing</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Every recommendation links directly to its source tool execution and exact parameter inputs in an expandable proof drawer.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Bottom CTA */}
        <section className="py-12 sm:py-24 bg-[#0B2A20] text-[#FAFAF7]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5 sm:space-y-6">
            <h2 className="font-display text-2xl sm:text-5xl font-bold tracking-tight">
              Start simulating before your next business decision.
            </h2>
            <p className="text-xs sm:text-base text-[#D1D5DB] max-w-xl mx-auto">
              Join thousands of Indian merchants who make informed purchasing, discounting, and expansion choices with MerchantOS.
            </p>
            <div className="pt-2 sm:pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={handleLaunchInstantDemo}
                disabled={isDemoLoading}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#0B2A20] font-bold text-sm transition-all shadow-lg active:scale-[0.98] cursor-pointer"
              >
                {isDemoLoading ? 'Launching Terminal...' : '1-Click Launch Demo'}
              </button>
              <Link
                href="/onboarding"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0F3327] hover:bg-[#1B4537] border border-[#1B4537] text-[#FAFAF7] font-bold text-sm transition-all"
              >
                Configure Custom Firm
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1B4537] bg-[#071D16] text-[#9CA3AF] py-6 sm:py-8 text-xs font-numeral w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="w-6 h-6" />
            <span className="font-bold text-[#FAFAF7]">MerchantOS</span>
            <span className="hidden sm:inline">— Financial Decision Intelligence for Modern Kiranas</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="hover:text-[#FAFAF7] transition-colors">
              Command Center
            </Link>
            <Link href="/onboarding" className="hover:text-[#FAFAF7] transition-colors">
              Setup Twin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
