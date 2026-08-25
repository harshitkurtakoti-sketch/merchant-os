'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Database,
  Upload,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Mail,
  IndianRupee,
  ShieldCheck
} from 'lucide-react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth, useBusiness } from '@/components/AuthContext';
import { readStoredJson } from '@/lib/hooks/useStoredJson';

export default function OnboardingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { setBusinessId, updateBusinessProfile } = useBusiness();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Lazy initialize state from stored profile to avoid setState inside useEffect
  const [businessName, setBusinessName] = useState(() => {
    const existing = typeof window !== 'undefined' ? readStoredJson<{ businessName?: string }>('merchantos_twin_profile') : null;
    return existing?.businessName || '';
  });
  const [category, setCategory] = useState<'retail' | 'd2c' | 'msme_manufacturing' | 'msme_services'>(() => {
    const existing = typeof window !== 'undefined' ? readStoredJson<{ category?: string }>('merchantos_twin_profile') : null;
    return (existing?.category as 'retail' | 'd2c' | 'msme_manufacturing' | 'msme_services') || 'retail';
  });
  const [monthlyTurnover, setMonthlyTurnover] = useState(() => {
    const existing = typeof window !== 'undefined' ? readStoredJson<{ monthlyTurnover?: number }>('merchantos_twin_profile') : null;
    return existing?.monthlyTurnover ? String(existing.monthlyTurnover) : '';
  });
  const [initialCash, setInitialCash] = useState(() => {
    const existing = typeof window !== 'undefined' ? readStoredJson<{ initialCash?: number }>('merchantos_twin_profile') : null;
    return existing?.initialCash ? String(existing.initialCash) : '';
  });
  const [monthlyOpex, setMonthlyOpex] = useState(() => {
    const existing = typeof window !== 'undefined' ? readStoredJson<{ monthlyOpex?: number }>('merchantos_twin_profile') : null;
    return existing?.monthlyOpex ? String(existing.monthlyOpex) : '';
  });
  const [customerCreditDays, setCustomerCreditDays] = useState(() => {
    const existing = typeof window !== 'undefined' ? readStoredJson<{ customerCreditDays?: number }>('merchantos_twin_profile') : null;
    return existing?.customerCreditDays ? String(existing.customerCreditDays) : '14';
  });
  const [supplierTermsDays, setSupplierTermsDays] = useState(() => {
    const existing = typeof window !== 'undefined' ? readStoredJson<{ supplierTermsDays?: number }>('merchantos_twin_profile') : null;
    return existing?.supplierTermsDays ? String(existing.supplierTermsDays) : '30';
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) {
      setError('Please enter your firm / business name');
      return;
    }
    setError('');
    setStep(2);
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialCash || Number(initialCash) < 0) {
      setError('Please provide a valid initial cash balance');
      return;
    }
    setError('');
    setStep(3);
  };

  const handleInitializeTwin = async (mode: 'demo' | 'custom' | 'import') => {
    setLoading(true);
    setError('');
    const finalBusinessName = businessName.trim() || "My Business";
    const finalCash = Number(initialCash) || 245000;
    const finalTurnover = Number(monthlyTurnover) || 450000;
    const finalOpex = Number(monthlyOpex) || 89000;
    const finalCustDays = Number(customerCreditDays) || 14;
    const finalSuppDays = Number(supplierTermsDays) || 30;

    // Generate clean business ID
    const newBusinessId = mode === 'demo'
      ? 'biz_rukmini_store'
      : `biz_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    try {
      if (mode === 'custom') {
        const res = await fetch('/api/business', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            business_id: newBusinessId,
            name: finalBusinessName,
            category,
            initial_cash: finalCash,
            monthly_turnover: finalTurnover,
            monthly_opex: finalOpex,
            owner_user_id: user?.id || 'usr_owner_1',
            customer_credit_days: finalCustDays,
            supplier_terms_days: finalSuppDays,
          }),
        });
        const data = await res.json();

        if (data.success || res.ok) {
          setBusinessId(newBusinessId, finalBusinessName);
          updateBusinessProfile({
            businessId: newBusinessId,
            businessName: finalBusinessName,
            category,
            monthlyTurnover: finalTurnover,
            initialCash: finalCash,
            monthlyOpex: finalOpex,
            customerCreditDays: finalCustDays,
            supplierTermsDays: finalSuppDays,
            ownerName: user?.name || 'Business Owner',
            initializedAt: new Date().toISOString(),
          });
          setStep(4);
        } else {
          setError(data.error || 'Failed to initialize business');
        }
      } else if (mode === 'demo') {
        const res = await fetch('/api/demo/seed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            business_id: newBusinessId,
            business_name: finalBusinessName,
            category,
            initial_cash: finalCash,
            owner_id: user?.id || 'usr_owner_1',
          }),
        });
        const data = await res.json();

        if (data.success || res.ok) {
          setBusinessId(newBusinessId, finalBusinessName);
          updateBusinessProfile({
            businessId: newBusinessId,
            businessName: finalBusinessName,
            category,
            monthlyTurnover: finalTurnover,
            initialCash: finalCash,
            monthlyOpex: finalOpex,
            customerCreditDays: finalCustDays,
            supplierTermsDays: finalSuppDays,
            ownerName: user?.name || 'Business Owner',
            initializedAt: new Date().toISOString(),
          });
          setStep(4);
        } else {
          setError(data.error || 'Failed to initialize business');
        }
      } else if (mode === 'import') {
        const res = await fetch('/api/business', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            business_id: newBusinessId,
            name: finalBusinessName,
            category,
            initial_cash: 0,
            owner_user_id: user?.id || 'usr_owner_1',
          }),
        });
        if (res.ok) {
          setBusinessId(newBusinessId, finalBusinessName);
          router.push('/dashboard/import');
        }
      }
    } catch (e) {
      console.error(e);
      setError('Initialization failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#13221C] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans selection:bg-[#059669]/20 selection:text-[#0B2A20]">
      <div className="max-w-2xl w-full bg-white border border-[#E8E5DD] rounded-3xl p-5 sm:p-8 lg:p-10 shadow-xl shadow-[#0B2A20]/05 space-y-6 sm:space-y-7">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E5DD]">
          <div>
            <div className="flex items-center gap-2.5">
              <BrandLogo className="w-7 h-7 shrink-0" />
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0B2A20]">Setup Digital Twin</h1>
            </div>
            <p className="text-xs text-[#6B7280] mt-1 font-numeral">
              {step === 1 && 'Step 1 of 3: Business Identity & Category'}
              {step === 2 && 'Step 2 of 3: Financial Baseline & Operating Model'}
              {step === 3 && 'Step 3 of 3: Data Strategy & Initialization'}
              {step === 4 && 'Digital Twin Calibrated Successfully'}
            </p>
          </div>

          <Link
            href="/login"
            className="text-xs font-bold font-numeral text-[#047857] bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 self-start sm:self-auto shrink-0"
          >
            <Mail className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span className="truncate max-w-[200px]">{user ? user.email : 'Login Session'}</span>
          </Link>
        </div>

        {/* Stepper Progress */}
        {step < 4 && (
          <div className="flex items-center justify-between gap-2 font-numeral">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex-1 space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    step >= s ? 'bg-[#059669]' : 'bg-[#E8E5DD]'
                  }`}
                />
                <div className="text-[9px] uppercase font-bold text-[#6B7280] text-center hidden xs:block">
                  {s === 1 ? 'Profile' : s === 2 ? 'Finances' : 'Engine'}
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold rounded-xl font-numeral">
            {error}
          </div>
        )}

        {/* Step 1: Business Identity & Category */}
        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="space-y-4 sm:space-y-5 text-xs">
            <div>
              <label className="block font-bold text-[#4B5563] mb-1.5">Business Name</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Enter your business / firm name (e.g. Rukmini's Kirana Store)"
                  className="w-full bg-white border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/30 rounded-xl pl-10 pr-4 py-3 text-[#0B2A20] font-bold transition-all shadow-2xs"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#4B5563] mb-1.5">Business Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'retail' | 'd2c' | 'msme_manufacturing' | 'msme_services')}
                className="w-full bg-white border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/30 rounded-xl px-4 py-3 text-[#0B2A20] font-bold transition-all shadow-2xs"
              >
                <option value="retail">Retail / Kirana / General Store</option>
                <option value="d2c">D2C / E-Commerce Brand</option>
                <option value="msme_manufacturing">MSME Manufacturing / Distribution</option>
                <option value="msme_services">MSME Professional Services</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#4B5563] mb-1.5">Estimated Monthly Turnover (₹)</label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3.5" />
                <input
                  type="number"
                  inputMode="numeric"
                  value={monthlyTurnover}
                  onChange={(e) => setMonthlyTurnover(e.target.value)}
                  placeholder="Enter estimated monthly turnover (e.g. 450000)"
                  className="w-full bg-white border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/30 rounded-xl pl-10 pr-4 py-3 text-[#0B2A20] font-numeral font-bold transition-all shadow-2xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <span>Continue to Financial Model</span>
              <ArrowRight className="w-4 h-4 text-[#10B981]" />
            </button>
          </form>
        )}

        {/* Step 2: Financial Model & Baseline */}
        {step === 2 && (
          <form onSubmit={handleStep2Submit} className="space-y-4 sm:space-y-5 text-xs font-numeral">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5 font-sans">Initial Cash Balance (₹)</label>
                <div className="relative">
                  <IndianRupee className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3.5" />
                  <input
                    type="number"
                    inputMode="numeric"
                    value={initialCash}
                    onChange={(e) => setInitialCash(e.target.value)}
                    placeholder="e.g. 245000"
                    className="w-full bg-white border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/30 rounded-xl pl-10 pr-4 py-3 text-[#0B2A20] font-bold transition-all shadow-2xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5 font-sans">Monthly OpEx Budget (₹)</label>
                <div className="relative">
                  <IndianRupee className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3.5" />
                  <input
                    type="number"
                    inputMode="numeric"
                    value={monthlyOpex}
                    onChange={(e) => setMonthlyOpex(e.target.value)}
                    placeholder="e.g. 89000"
                    className="w-full bg-white border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/30 rounded-xl pl-10 pr-4 py-3 text-[#0B2A20] font-bold transition-all shadow-2xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5 font-sans">Customer Credit Terms</label>
                <select
                  value={customerCreditDays}
                  onChange={(e) => setCustomerCreditDays(e.target.value)}
                  className="w-full bg-white border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/30 rounded-xl px-4 py-3 text-[#0B2A20] font-bold transition-all shadow-2xs"
                >
                  <option value="0">Cash on Delivery / Immediate (0 days)</option>
                  <option value="7">7 Days Credit</option>
                  <option value="14">14 Days Credit (Standard)</option>
                  <option value="30">30 Days Net Credit</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5 font-sans">Supplier Payment Terms</label>
                <select
                  value={supplierTermsDays}
                  onChange={(e) => setSupplierTermsDays(e.target.value)}
                  className="w-full bg-white border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/30 rounded-xl px-4 py-3 text-[#0B2A20] font-bold transition-all shadow-2xs"
                >
                  <option value="15">15 Days Payment Terms</option>
                  <option value="30">30 Days Payment Terms (Standard)</option>
                  <option value="45">45 Days Payment Terms</option>
                  <option value="60">60 Days Extended Terms</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl text-[11px] text-[#047857] flex items-center gap-2 font-sans">
              <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
              <span>
                These baseline parameters initialize the deterministic cash floor and safety buffer thresholds.
              </span>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl bg-[#F3F3ED] hover:bg-[#E8E5DD] text-[#4B5563] font-bold text-xs transition-all font-numeral"
              >
                ← Back
              </button>
              <button
                type="submit"
                className="flex-1 py-3.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <span>Continue to Engine Initialization</span>
                <ArrowRight className="w-4 h-4 text-[#10B981]" />
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Initialization Selection */}
        {step === 3 && (
          <div className="space-y-3 sm:space-y-4">
            <h2 className="text-xs font-numeral uppercase tracking-widest text-[#6B7280] font-bold">
              Select Twin Initialization Source:
            </h2>

            <button
              onClick={() => handleInitializeTwin('custom')}
              disabled={loading}
              className="w-full p-4 sm:p-5 rounded-2xl bg-[#ECFDF5] border-2 border-[#059669] text-left transition-all group flex items-start justify-between shadow-xs cursor-pointer hover:bg-[#D1FAE5]/40"
            >
              <div className="flex gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#0B2A20] flex items-center gap-2 font-numeral">
                    Calibrate Custom Twin ({businessName || "Your Firm"})
                    <span className="text-[9px] bg-[#059669] text-white font-bold px-2 py-0.5 rounded">
                      Recommended
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#4B5563] mt-1 leading-relaxed">
                    Builds your twin with ₹{Number(initialCash || 245000).toLocaleString('en-IN')} cash balance, {category} catalog models, and 180 days of realistic ledger history.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#059669] opacity-0 group-hover:opacity-100 transition-opacity mt-2 shrink-0" />
            </button>

            <button
              onClick={() => handleInitializeTwin('demo')}
              disabled={loading}
              className="w-full p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E5DD] hover:border-[#059669] text-left transition-all flex items-start gap-3.5 shadow-xs cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F3F3ED] text-[#4B5563] flex items-center justify-center shrink-0 mt-0.5 border border-[#E8E5DD]">
                <Database className="w-5 h-5 text-[#059669]" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-bold text-[#0B2A20]">Standard Retail Store Preset</div>
                <p className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5">
                  15 verified SKUs, supplier concentration risk, loss leaders, and bank sanction models.
                </p>
              </div>
            </button>

            <button
              onClick={() => handleInitializeTwin('import')}
              className="w-full p-4 sm:p-5 rounded-2xl bg-white border border-[#E8E5DD] hover:border-[#059669] text-left transition-all flex items-start gap-3.5 shadow-xs cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F3F3ED] text-[#4B5563] flex items-center justify-center shrink-0 mt-0.5 border border-[#E8E5DD]">
                <Upload className="w-5 h-5 text-[#059669]" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-bold text-[#0B2A20]">Import Custom CSV / OCR Bills</div>
                <p className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5">
                  Upload your transaction spreadsheets or scan physical paper bills with on-device camera OCR.
                </p>
              </div>
            </button>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full text-center text-xs text-[#6B7280] hover:text-[#0B2A20] font-numeral py-1"
              >
                ← Back to Financial Baseline
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Confirmation State */}
        {step === 4 && (
          <div className="space-y-5 text-center py-2 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto border border-[#A7F3D0] shadow-md">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-[#0B2A20]">Digital Twin Calibrated!</h2>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                Your enterprise financial model is live with money, commerce, and behavior simulation engines active.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAFAF7] border border-[#E8E5DD] text-left space-y-2 text-xs font-numeral">
              <div className="flex justify-between pb-2 border-b border-[#E8E5DD]">
                <span className="text-[#6B7280]">Business Entity:</span>
                <span className="font-bold text-[#0B2A20]">{businessName || "My Business"}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-[#E8E5DD]">
                <span className="text-[#6B7280]">Industry Sector:</span>
                <span className="font-bold text-[#047857] capitalize">{category.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-[#E8E5DD]">
                <span className="text-[#6B7280]">Calibrated Cash Floor:</span>
                <span className="font-bold text-[#0B2A20]">₹{Number(initialCash || 245000).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Credit Cycle:</span>
                <span className="font-bold text-[#0B2A20]">{customerCreditDays}d cust. / {supplierTermsDays}d supp.</span>
              </div>
            </div>

            <button
              onClick={() => router.push('/dashboard')}
              className="w-full py-3.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <span>Open Executive Command Center</span>
              <ArrowRight className="w-4 h-4 text-[#10B981]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
