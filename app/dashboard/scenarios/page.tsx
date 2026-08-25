'use client';

import { useEffect, useState, useCallback } from 'react';
import { Layers, RefreshCw, AlertTriangle } from 'lucide-react';
import type { ScenarioResultSnapshot } from '@/lib/db/types';
import { useBusiness } from '@/components/AuthContext';

export default function ScenariosPage() {
  const { businessId } = useBusiness();
  const [salesPct, setSalesPct] = useState(0);
  const [pricePct, setPricePct] = useState(0);
  const [inventoryPurchase, setInventoryPurchase] = useState(0);
  const [discountPct, setDiscountPct] = useState(0);
  const [mktgSpend, setMktgSpend] = useState(0);
  const [opexPct, setOpexPct] = useState(0);

  const [res, setRes] = useState<ScenarioResultSnapshot | null>(null);

  const runSimulation = useCallback(() => {
    if (!businessId) return;
    fetch(`/api/business/${businessId}/scenarios/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sales_change_pct: salesPct,
        price_change_pct: pricePct,
        inventory_purchase_amount: inventoryPurchase,
        discount_depth_pct: discountPct,
        marketing_spend: mktgSpend,
        opex_change_pct: opexPct,
      }),
    })
      .then(r => r.json())
      .then(d => {
        if (d && !d.error) {
          setRes(d.result || d);
        }
      })
      .catch(console.error);
  }, [businessId, salesPct, pricePct, inventoryPurchase, discountPct, mktgSpend, opexPct]);

  useEffect(() => {
    runSimulation();
  }, [runSimulation]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Deterministic Decision Engine
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <Layers className="w-6 h-6 text-[#059669]" />
            Simulate a decision.
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Test business decisions deterministically before committing real capital.
          </p>
        </div>

        <button
          onClick={() => {
            setSalesPct(0);
            setPricePct(0);
            setInventoryPurchase(0);
            setDiscountPct(0);
            setMktgSpend(0);
            setOpexPct(0);
          }}
          className="px-4 py-2 rounded-xl bg-white hover:bg-[#F3F3ED] border border-[#DCD8CD] text-xs text-[#4B5563] hover:text-[#0B2A20] font-numeral font-bold transition-all flex items-center gap-1.5 self-start sm:self-auto shadow-2xs"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reset Parameters
        </button>
      </div>

      {/* Decision Parameter Sliders */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
          <h2 className="text-xs font-numeral uppercase tracking-widest text-[#6B7280] font-bold">
            Adjustable Decision Assumptions
          </h2>
          <span className="text-[10px] text-[#059669] font-numeral font-bold">Live Propagated Math</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Sales Volume Change</span>
              <span className={`font-numeral font-bold ${salesPct >= 0 ? 'text-[#047857]' : 'text-[#DC2626]'}`}>
                {salesPct > 0 ? `+${salesPct}%` : `${salesPct}%`}
              </span>
            </div>
            <input type="range" min="-50" max="50" value={salesPct} onChange={e => setSalesPct(Number(e.target.value))} className="w-full" />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Inventory Purchase</span>
              <span className="font-numeral font-bold text-[#0B2A20]">₹{inventoryPurchase.toLocaleString('en-IN')}</span>
            </div>
            <input type="range" min="0" max="500000" step="25000" value={inventoryPurchase} onChange={e => setInventoryPurchase(Number(e.target.value))} className="w-full" />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Price Adjustment</span>
              <span className={`font-numeral font-bold ${pricePct >= 0 ? 'text-[#047857]' : 'text-[#DC2626]'}`}>
                {pricePct > 0 ? `+${pricePct}%` : `${pricePct}%`}
              </span>
            </div>
            <input type="range" min="-20" max="30" value={pricePct} onChange={e => setPricePct(Number(e.target.value))} className="w-full" />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Discount Depth</span>
              <span className="font-numeral font-bold text-[#D97706]">{discountPct}%</span>
            </div>
            <input type="range" min="0" max="30" value={discountPct} onChange={e => setDiscountPct(Number(e.target.value))} className="w-full" />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Marketing Spend</span>
              <span className="font-numeral font-bold text-[#0B2A20]">₹{mktgSpend.toLocaleString('en-IN')}</span>
            </div>
            <input type="range" min="0" max="100000" step="5000" value={mktgSpend} onChange={e => setMktgSpend(Number(e.target.value))} className="w-full" />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Operating Expense Delta</span>
              <span className="font-numeral font-bold text-[#0B2A20]">{opexPct > 0 ? `+${opexPct}%` : `${opexPct}%`}</span>
            </div>
            <input type="range" min="-20" max="40" value={opexPct} onChange={e => setOpexPct(Number(e.target.value))} className="w-full" />
          </div>
        </div>
      </div>

      {/* Warning Alert Banner */}
      {res?.warning_notes && res.warning_notes.length > 0 && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-1.5 shadow-xs">
          {res.warning_notes.map((w, i) => (
            <div key={i} className="text-xs font-semibold text-[#DC2626] flex items-center gap-2 font-numeral">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Propagated Impact Matrix Table */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#E8E5DD] pb-3">
          <div>
            <span className="text-xs font-numeral uppercase tracking-widest text-[#0B2A20] font-bold">
              Deterministic Propagated Impact Matrix
            </span>
            <div className="text-[10px] text-[#6B7280] mt-0.5">Propagated across 90 days of balance sheet states</div>
          </div>

          <span className={`text-xs px-3 py-1 rounded-full font-numeral font-bold uppercase tracking-wider ${
            res?.risk_level === 'High' ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]' :
            res?.risk_level === 'Medium' ? 'bg-[#FEF9EE] text-[#D97706] border border-[#F7E5B5]' :
            'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
          }`}>
            Risk Level: {res?.risk_level || 'Low'}
          </span>
        </div>

        <div className="overflow-x-auto -mx-1 sm:mx-0">
          <table className="w-full text-xs text-left min-w-[540px]">
            <thead>
              <tr className="border-b border-[#E8E5DD] text-[#6B7280] font-numeral uppercase text-[10px]">
                <th className="py-3 px-4">Financial Metric</th>
                <th className="py-3 px-4">Current State</th>
                <th className="py-3 px-4">Simulated State</th>
                <th className="py-3 px-4">Difference</th>
                <th className="py-3 px-4">% Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E5DD]/60 font-numeral">
              {res && [
                { label: 'Revenue (Quarterly)', data: res.revenue },
                { label: 'Gross Profit', data: res.gross_profit },
                { label: 'Net Profit', data: res.net_profit },
                { label: 'Ending Cash (90d)', data: res.end_cash },
                { label: 'Minimum Cash Dip', data: res.min_cash },
                { label: 'Inventory Capital', data: res.inventory_val },
                { label: 'Receivables', data: res.receivables },
                { label: 'Payables', data: res.payables },
                { label: 'Net Contribution Margin', data: res.margin_pct, isPct: true },
              ].map((row, idx) => (
                <tr key={idx} className="hover:bg-[#FAFAF7] transition-colors">
                  <td className="py-3.5 px-4 font-sans font-bold text-[#0B2A20]">{row.label}</td>
                  <td className="py-3.5 px-4 text-[#6B7280]">
                    {row.isPct ? `${row.data.current}%` : `₹${row.data.current.toLocaleString('en-IN')}`}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-[#0B2A20]">
                    {row.isPct ? `${row.data.scenario}%` : `₹${row.data.scenario.toLocaleString('en-IN')}`}
                  </td>
                  <td className={`py-3.5 px-4 font-bold ${row.data.diff >= 0 ? 'text-[#047857]' : 'text-[#DC2626]'}`}>
                    {row.data.diff > 0 ? `+${row.data.diff.toLocaleString('en-IN')}` : row.data.diff.toLocaleString('en-IN')}
                  </td>
                  <td className={`py-3.5 px-4 font-bold ${row.data.pct_change >= 0 ? 'text-[#047857]' : 'text-[#DC2626]'}`}>
                    {row.data.pct_change > 0 ? `+${row.data.pct_change}%` : `${row.data.pct_change}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
