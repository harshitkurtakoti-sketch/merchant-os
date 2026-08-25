'use client';

import { useEffect, useState, useCallback } from 'react';
import { Calculator, AlertTriangle, Building, CheckCircle2, Sparkles, Clock, ShieldCheck } from 'lucide-react';
import type { LoanScenarioResult, BankLenderMatch } from '@/lib/engines/loan_simulator';
import { useBusiness } from '@/components/AuthContext';

export default function LoanSimulatorPage() {
  const { businessId } = useBusiness();
  const [amount, setAmount] = useState(500000);
  const [interest, setInterest] = useState(14.0);
  const [tenure, setTenure] = useState(12);
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [simRes, setSimRes] = useState<{
    monthly_emi: number;
    total_interest_payable: number;
    scenarios: LoanScenarioResult[];
    bank_matches: BankLenderMatch[];
  } | null>(null);

  const runSim = useCallback(() => {
    if (!businessId) return;
    fetch(`/api/business/${businessId}/loan-simulator`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Number(amount),
        interest: Number(interest),
        tenure: Number(tenure),
      }),
    })
      .then(r => r.json())
      .then(d => { if (d && !d.error) setSimRes(d); })
      .catch(console.error);
  }, [businessId, amount, interest, tenure]);

  useEffect(() => {
    runSim();
  }, [runSim]);

  const handleApplyBankRate = (bank: BankLenderMatch) => {
    setInterest(bank.indicative_interest_rate_pct);
    setSelectedBank(bank.bank_name);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Debt &amp; Liquidity Underwriting Engine
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <Calculator className="w-6 h-6 text-[#059669]" />
            Loan Simulator
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Simulate how working capital debt impacts your cash flow and discover potentially suitable institutional lenders.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-numeral text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-1.5 rounded-xl">
          <span className="text-[10px] uppercase font-bold tracking-wider">INDICATIVE / NON-BINDING</span>
        </div>
      </div>

      {/* Compliance Disclaimer */}
      <div className="p-4 rounded-xl bg-white border border-[#E8E5DD] flex items-start gap-3 shadow-xs">
        <ShieldCheck className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
        <div className="text-xs text-[#4B5563] leading-relaxed">
          <strong className="text-[#0B2A20]">FinTech Compliance Notice:</strong> MerchantOS is a financial decision terminal, not a direct lender. All rate matches and probabilities are indicative estimations based on your digital twin. Rates, eligibility and final approval are subject to each lender&apos;s current terms and credit assessment.
        </div>
      </div>

      {/* Parameters Panel */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
          <h2 className="text-xs font-numeral uppercase tracking-widest text-[#0B2A20] font-bold">
            Simulated Facility Assumptions
          </h2>
          {selectedBank && (
            <span className="text-[11px] bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] px-3 py-0.5 rounded-full font-numeral font-bold">
              Rate Matched: {selectedBank}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Facility Amount</span>
              <span className="font-numeral font-bold text-[#0B2A20]">₹{amount.toLocaleString('en-IN')}</span>
            </div>
            <input
              type="range"
              min="100000"
              max="2000000"
              step="50000"
              value={amount}
              onChange={e => setAmount(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Annual Interest Rate</span>
              <span className="font-numeral font-bold text-[#D97706]">{interest}% p.a.</span>
            </div>
            <input
              type="range"
              min="8"
              max="24"
              step="0.25"
              value={interest}
              onChange={e => { setInterest(Number(e.target.value)); setSelectedBank(null); }}
              className="w-full"
            />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Tenure</span>
              <span className="font-numeral font-bold text-[#0B2A20]">{tenure} Months</span>
            </div>
            <input
              type="range"
              min="6"
              max="36"
              step="6"
              value={tenure}
              onChange={e => setTenure(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {simRes && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E8E5DD] text-xs font-numeral">
            <div className="flex items-center gap-2">
              <span className="text-[#6B7280]">Monthly Repayment (EMI):</span>
              <span className="font-bold text-[#0B2A20] text-sm">₹{simRes.monthly_emi.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#6B7280]">Total Interest Payable:</span>
              <span className="font-bold text-[#047857]">₹{simRes.total_interest_payable.toLocaleString('en-IN')}</span>
            </div>
          </div>
        )}
      </div>

      {/* 3 Capital Allocation Projections */}
      {simRes?.scenarios && (
        <div className="space-y-4">
          <h3 className="text-xs font-numeral uppercase tracking-widest text-[#6B7280] font-bold">
            3 Capital Allocation Cash Projections
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {simRes.scenarios.map((sc: LoanScenarioResult, idx: number) => (
              <div key={idx} className="p-6 rounded-2xl bg-white border border-[#E8E5DD] hover:border-[#059669] transition-all flex flex-col justify-between space-y-4 shadow-2xs">
                <div>
                  <span className="text-[9px] font-numeral font-bold text-[#059669] uppercase tracking-wider bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded">
                    Scenario {idx + 1}
                  </span>
                  <h4 className="font-display text-xl font-bold text-[#0B2A20] mt-2.5">{sc.scenario_name}</h4>
                  <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">{sc.description}</p>

                  {sc.warning_flag && (
                    <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] font-medium mt-3 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                      <span>{sc.warning_flag}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 pt-4 border-t border-[#E8E5DD] text-xs font-numeral">
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Monthly EMI:</span>
                    <span className="font-bold text-[#0B2A20]">₹{sc.monthly_emi.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Cash Flow Pressure:</span>
                    <span className={`font-bold ${sc.repayment_pressure_pct > 40 ? 'text-[#DC2626]' : 'text-[#047857]'}`}>
                      {sc.repayment_pressure_pct}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Est. Break-Even:</span>
                    <span className="font-bold text-[#0B2A20]">Month {sc.break_even_month}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">End Cash Delta:</span>
                    <span className="font-bold text-[#047857]">
                      +₹{sc.base_case.end_cash.diff.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bank Sanction & Interest Rate Matcher */}
      {simRes?.bank_matches && simRes.bank_matches.length > 0 && (
        <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E5DD] pb-4">
            <div>
              <h3 className="font-display text-xl sm:text-2xl text-[#0B2A20] flex items-center gap-2">
                <Building className="w-5 h-5 text-[#059669]" /> Indicative Bank Facility Matcher
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Matched against your 81/100 Financial Readiness Index, positive operating margins, and verified cash buffer.
              </p>
            </div>
            <span className="text-[10px] text-[#047857] font-numeral font-bold bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 rounded-full self-start sm:self-auto">
              5 Lenders Matched
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {simRes.bank_matches.map((bank, idx) => (
              <div
                key={idx}
                className={`p-5 rounded-xl border transition-all flex flex-col justify-between space-y-4 shadow-2xs ${
                  selectedBank === bank.bank_name
                    ? 'border-[#059669] bg-[#ECFDF5]/50'
                    : 'border-[#E8E5DD] bg-[#FAFAF7] hover:border-[#059669]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#0B2A20]">{bank.bank_name}</div>
                      <div className="text-[10px] text-[#6B7280] font-numeral">{bank.scheme_name}</div>
                    </div>
                    <span className="text-[10px] px-2.5 py-0.5 rounded font-numeral font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] shrink-0">
                      {bank.sanction_probability_pct}% Likelihood
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[#E8E5DD] text-xs font-numeral">
                    <div className="p-2.5 rounded-lg bg-white border border-[#E8E5DD]">
                      <div className="text-[9px] text-[#6B7280] uppercase">Indicative Rate</div>
                      <div className="font-bold text-[#0B2A20] text-xs mt-0.5">{bank.interest_rate_range}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-[#E8E5DD]">
                      <div className="text-[9px] text-[#6B7280] uppercase">Max Sanction</div>
                      <div className="font-bold text-[#0B2A20] text-xs mt-0.5">₹{(bank.max_sanction_limit / 100000).toFixed(1)} Lakhs</div>
                    </div>
                  </div>

                  <div className="mt-3 text-[11px] text-[#6B7280] flex items-center gap-1.5 font-numeral">
                    <Clock className="w-3.5 h-3.5 text-[#6B7280]" />
                    Processing Turnaround: <strong className="text-[#0B2A20]">{bank.processing_turnaround_days}</strong>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#E8E5DD] text-[11px] space-y-1.5 text-[#6B7280]">
                    <div className="font-bold text-[#0B2A20] text-[10px] font-numeral uppercase">Underwriting Drivers:</div>
                    {bank.approval_drivers.slice(0, 2).map((d, dIdx) => (
                      <div key={dIdx} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                        <span className="truncate">{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleApplyBankRate(bank)}
                  className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    selectedBank === bank.bank_name
                      ? 'bg-[#0B2A20] text-[#FAFAF7]'
                      : 'bg-white border border-[#DCD8CD] text-[#0B2A20] hover:border-[#059669] hover:text-[#059669]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {selectedBank === bank.bank_name ? 'Active in Simulation' : `Test ${bank.indicative_interest_rate_pct}% Rate in Simulator`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
