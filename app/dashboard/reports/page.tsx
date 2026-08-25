'use client';

import { useEffect, useState } from 'react';
import { FileText, Download, Printer, HeartPulse, Award, ShoppingBag } from 'lucide-react';
import type { HealthScoreSnapshot, FinanceReadinessSnapshot } from '@/lib/db/types';
import type { ProductMarginSummary } from '@/lib/engines/commerce';
import { useBusiness } from '@/components/AuthContext';

export default function ReportsPage() {
  const { businessId, businessName } = useBusiness();
  const [health, setHealth] = useState<HealthScoreSnapshot | null>(null);
  const [readiness, setReadiness] = useState<FinanceReadinessSnapshot | null>(null);
  const [products, setProducts] = useState<ProductMarginSummary[]>([]);
  const [reportDate, setReportDate] = useState('');

  useEffect(() => {
    setReportDate(new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }));
  }, []);

  useEffect(() => {
    if (!businessId) return;

    fetch(`/api/business/${businessId}/financial-health`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setHealth(d); })
      .catch(console.error);

    fetch(`/api/business/${businessId}/finance-readiness`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setReadiness(d); })
      .catch(console.error);

    fetch(`/api/business/${businessId}/commerce/profitability`)
      .then(r => r.json())
      .then((d: { products?: ProductMarginSummary[]; error?: string }) => { if (d && !d.error) setProducts(d.products || []); })
      .catch(console.error);
  }, [businessId]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Metric,Value,Notes\n"
      + `Health Score,${health?.score ?? 'N/A'},Audited 180-Day History\n`
      + `Financing Readiness Score,${readiness?.score ?? 'N/A'},Appears Prepared\n`
      + `Active Products Analyzed,${products.length},Commerce Intelligence Engine\n`;
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${businessName.replace(/\s+/g, '_')}_Financial_Brief.csv`);
    document.body.appendChild(link);
    link.click();
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans print:p-0">
      {/* Header (Hidden in Print) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD] print:hidden">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Institutional Documentation
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <FileText className="w-6 h-6 text-[#059669]" />
            Reports &amp; PDF Brief
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Generate print-ready executive summaries of Health, Margins, and Credit Preparedness.
          </p>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F3F3ED] border border-[#DCD8CD] text-[#0B2A20] font-bold text-xs font-numeral shadow-2xs flex items-center gap-2 transition-all"
          >
            <Download className="w-4 h-4 text-[#059669]" /> Export CSV
          </button>
          <button
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs shadow-md flex items-center gap-2 transition-all uppercase font-numeral tracking-wider active:scale-[0.98]"
          >
            <Printer className="w-4 h-4 text-[#10B981]" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Executive Brief Card (Styled for Screen and Print) */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-6 sm:space-y-8 print:bg-white print:text-black print:border-none print:shadow-none">
        {/* Document Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E8E5DD] print:border-black/20 pb-5 gap-3">
          <div>
            <div className="text-[10px] font-numeral font-bold uppercase tracking-[0.2em] text-[#059669] print:text-black">
              MerchantOS Executive Financial Brief
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2A20] print:text-black mt-1">
              {businessName}
            </h2>
            <div className="text-xs text-[#6B7280] print:text-gray-600 mt-0.5 font-numeral">
              Report Generated: {reportDate || 'Synchronized'}
            </div>
          </div>
          <div className="sm:text-right self-start sm:self-auto">
            <span className="text-[10px] font-numeral font-bold text-[#047857] bg-[#ECFDF5] print:bg-gray-100 print:text-black px-3 py-1 rounded-full border border-[#A7F3D0] print:border-gray-300 inline-block">
              Audited Deterministic Twin State
            </span>
          </div>
        </div>

        {/* 2 Core Score Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="p-5 rounded-xl bg-[#FAFAF7] print:bg-gray-50 border border-[#E8E5DD] print:border-gray-200 space-y-2">
            <div className="flex items-center gap-2 text-xs font-numeral font-bold text-[#6B7280] uppercase">
              <HeartPulse className="w-4 h-4 text-[#C9922E] shrink-0" /> Business Health Score
            </div>
            <div className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] print:text-black">
              {health?.score ?? '—'} <span className="text-sm font-numeral text-[#6B7280]">/ 100</span>
            </div>
            <div className="text-xs text-[#047857] font-numeral font-semibold">
              {health ? `180-day window · ${health.confidence} confidence` : 'Waiting for health snapshot'}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#FAFAF7] print:bg-gray-50 border border-[#E8E5DD] print:border-gray-200 space-y-2">
            <div className="flex items-center gap-2 text-xs font-numeral font-bold text-[#6B7280] uppercase">
              <Award className="w-4 h-4 text-[#059669] shrink-0" /> Financing Readiness Index
            </div>
            <div className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] print:text-black">
              {readiness?.score ?? '—'} <span className="text-sm font-numeral text-[#6B7280]">/ 100</span>
            </div>
            <div className="text-xs text-[#047857] font-numeral font-semibold">
              {readiness ? (readiness.score >= 70 ? 'Prepared for debt underwriting' : 'Needs strengthening before underwriting') : 'Waiting for readiness snapshot'}
            </div>
          </div>
        </div>

        {/* SKU Margin Snapshot */}
        <div className="space-y-3">
          <h3 className="text-xs font-numeral uppercase tracking-widest text-[#0B2A20] print:text-black font-bold flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#059669] shrink-0" /> Top SKU Contribution Margin Snapshot
          </h3>
          <div className="w-full overflow-x-auto rounded-xl">
            <div className="min-w-[500px]">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DD] print:border-gray-200 text-[#6B7280] print:text-gray-600 font-numeral uppercase text-[10px]">
                    <th className="py-2.5 px-3">Product Name</th>
                    <th className="py-2.5 px-3">Retail Price</th>
                    <th className="py-2.5 px-3">Product Cost</th>
                    <th className="py-2.5 px-3">Contribution Margin</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E5DD]/60 print:divide-gray-100 font-numeral">
                  {products.slice(0, 5).map((p, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-sans font-bold text-[#0B2A20] print:text-black">{p.name}</td>
                      <td className="py-2.5 px-3 text-[#0B2A20] print:text-black">₹{p.selling_price}</td>
                      <td className="py-2.5 px-3 text-[#6B7280] print:text-gray-700">₹{p.cost_price}</td>
                      <td className={`py-2.5 px-3 font-bold ${p.true_contribution_margin >= 0 ? 'text-[#047857] print:text-emerald-700' : 'text-[#DC2626] print:text-red-700'}`}>
                        ₹{p.true_contribution_margin.toFixed(1)} ({p.contribution_margin_pct.toFixed(1)}%)
                      </td>
                      <td className="py-2.5 px-3 font-bold">
                        {p.is_losing_money ? (
                          <span className="text-[#DC2626] print:text-red-700">Loss Leader</span>
                        ) : (
                          <span className="text-[#047857] print:text-emerald-700">Profitable</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* FinTech & Underwriting Disclosure */}
        <div className="pt-6 border-t border-[#E8E5DD] print:border-gray-200 text-[10px] text-[#6B7280] print:text-gray-600 space-y-1">
          <p className="font-bold text-[#0B2A20] print:text-black">FinTech &amp; Underwriting Disclosure:</p>
          <p>
            This report is generated deterministically by MerchantOS based on verified merchant transactions and simulated cash models. MerchantOS is a financial decision terminal and does not issue binding credit approvals or financial guarantees.
          </p>
        </div>
      </div>
    </div>
  );
}
