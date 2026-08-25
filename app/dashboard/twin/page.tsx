'use client';

import { useEffect, useState } from 'react';
import {
  Cpu,
  IndianRupee,
  ShoppingBag,
  Activity,
  Sliders,
  CheckCircle2,
  X,
  Sparkles
} from 'lucide-react';
import type { DigitalTwinSnapshot } from '@/lib/engines/digital_twin';
import { useBusiness } from '@/components/AuthContext';

export default function DigitalTwinPage() {
  const { businessId } = useBusiness();
  const [twin, setTwin] = useState<DigitalTwinSnapshot | null>(null);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Calibration Form State
  const [cashAdj, setCashAdj] = useState('0');
  const [customerDelay, setCustomerDelay] = useState('14');
  const [supplierTerms, setSupplierTerms] = useState('30');

  useEffect(() => {
    if (!businessId) return;
    fetch(`/api/business/${businessId}/digital-twin`)
      .then((r) => r.json())
      .then((data) => {
        if (data && !data.error) {
          setTwin(data);
          if (data?.behavior) {
            setCustomerDelay(String(data.behavior.average_customer_payment_delay_days || 14));
            setSupplierTerms(String(data.behavior.average_supplier_payment_terms_days || 30));
          }
        }
      })
      .catch(console.error);
  }, [businessId]);

  const handleSaveCalibration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/business/${businessId}/digital-twin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cash_adjustment: Number(cashAdj),
          customer_delay_days: Number(customerDelay),
          supplier_terms_days: Number(supplierTerms),
        }),
      });
      const data = await res.json();
      if (data.twin) {
        setTwin(data.twin);
        setSavedMsg('Twin state re-calibrated & engines updated!');
        setTimeout(() => {
          setSavedMsg('');
          setIsCalibrating(false);
        }, 1200);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (!twin) {
    return (
      <div className="p-12 text-center text-[#6B7280] animate-pulse text-xs font-numeral">
        Loading Digital Twin Operating State...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Deterministic Business Simulation Core
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <Cpu className="w-6 h-6 text-[#059669]" />
            Digital Twin
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Living state representation of Money, Commerce, and Behavior models.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs bg-white border border-[#E8E5DD] px-3.5 py-1.5 rounded-xl text-[#6B7280] font-numeral font-semibold">
            State v{twin.version}
          </span>
          <button
            onClick={() => setIsCalibrating(true)}
            className="px-4 py-2 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs shadow-md flex items-center gap-1.5 transition-all active:scale-[0.98]"
          >
            <Sliders className="w-3.5 h-3.5 text-[#10B981]" /> Calibrate Twin
          </button>
        </div>
      </div>

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        {/* Money Model */}
        <div className="p-6 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4 hover:border-[#059669] transition-all">
          <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
            <div className="flex items-center gap-2 text-xs font-numeral font-bold text-[#059669] uppercase tracking-wider">
              <IndianRupee className="w-4 h-4 text-[#059669] shrink-0" /> Money Model
            </div>
            <span className="text-[9px] font-numeral font-bold text-[#047857] bg-[#ECFDF5] px-2 py-0.5 rounded border border-[#A7F3D0] uppercase">
              Synchronized
            </span>
          </div>

          <div className="space-y-2.5 text-xs font-numeral">
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Cash Balance:</span>
              <span className="font-bold text-[#0B2A20]">₹{twin.money.cash_balance.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Revenue (YTD):</span>
              <span className="font-bold text-[#0B2A20]">₹{twin.money.total_revenue_ytd.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Open Receivables:</span>
              <span className="font-bold text-[#047857]">₹{twin.money.open_receivables.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Open Payables:</span>
              <span className="font-bold text-[#DC2626]">₹{twin.money.open_payables.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#059669]/40">
              <span className="text-[#059669] font-bold">Net Working Capital:</span>
              <span className="font-bold text-[#0B2A20]">₹{twin.money.net_working_capital.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Commerce Model */}
        <div className="p-6 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4 hover:border-[#059669] transition-all">
          <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
            <div className="flex items-center gap-2 text-xs font-numeral font-bold text-[#059669] uppercase tracking-wider">
              <ShoppingBag className="w-4 h-4 text-[#059669] shrink-0" /> Commerce Model
            </div>
            <span className="text-[9px] font-numeral font-bold text-[#047857] bg-[#ECFDF5] px-2 py-0.5 rounded border border-[#A7F3D0] uppercase">
              Synchronized
            </span>
          </div>

          <div className="space-y-2.5 text-xs font-numeral">
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Active SKUs:</span>
              <span className="font-bold text-[#0B2A20]">{twin.commerce.active_skus_count} SKUs</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Inventory Value:</span>
              <span className="font-bold text-[#0B2A20]">₹{twin.commerce.total_inventory_value.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Top Supplier Spend:</span>
              <span className="font-bold text-[#D97706]">{twin.commerce.top_supplier_spend_pct}%</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Overstocked Items:</span>
              <span className="font-bold text-[#D97706]">{twin.commerce.overstocked_skus_count} SKUs</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] text-xs">
              <span className="text-[#6B7280] block text-[10px] uppercase">Key Supplier</span>
              <span className="font-bold text-[#0B2A20] truncate block mt-0.5">{twin.commerce.top_supplier_name}</span>
            </div>
          </div>
        </div>

        {/* Behavior Model */}
        <div className="p-6 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4 hover:border-[#059669] transition-all">
          <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
            <div className="flex items-center gap-2 text-xs font-numeral font-bold text-[#059669] uppercase tracking-wider">
              <Activity className="w-4 h-4 text-[#059669] shrink-0" /> Behavior Model
            </div>
            <span className="text-[9px] font-numeral font-bold text-[#047857] bg-[#ECFDF5] px-2 py-0.5 rounded border border-[#A7F3D0] uppercase">
              Synchronized
            </span>
          </div>

          <div className="space-y-2.5 text-xs font-numeral">
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Cust. Payment Delay:</span>
              <span className="font-bold text-[#0B2A20]">{twin.behavior.average_customer_payment_delay_days} Days</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Supplier Credit Terms:</span>
              <span className="font-bold text-[#0B2A20]">{twin.behavior.average_supplier_payment_terms_days} Days</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <span className="text-[#6B7280]">Order Return Rate:</span>
              <span className="font-bold text-[#0B2A20]">{twin.behavior.order_return_rate_pct}%</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] text-xs font-sans">
              <div className="font-bold text-[#059669] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#059669]" /> Continuous Calibration
              </div>
              <div className="text-[11px] text-[#6B7280] mt-1 leading-relaxed">
                Every imported bill &amp; entry recalculates the twin state in real-time.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Calibration Modal */}
      {isCalibrating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans overflow-y-auto">
          <div className="bg-white border border-[#E8E5DD] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5 my-auto animate-in fade-in zoom-in-95 duration-150 text-[#13221C]">
            <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
              <div className="flex items-center gap-2 font-display text-lg font-bold text-[#0B2A20]">
                <Sliders className="w-4 h-4 text-[#059669]" /> Calibrate Digital Twin
              </div>
              <button
                onClick={() => setIsCalibrating(false)}
                className="p-1 rounded-lg text-[#6B7280] hover:text-[#0B2A20] hover:bg-[#F3F3ED] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {savedMsg && (
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs font-bold flex items-center gap-2 font-numeral">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" /> {savedMsg}
              </div>
            )}

            <form onSubmit={handleSaveCalibration} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#4B5563] font-bold mb-1.5">
                  Cash Balance Manual Adjustment (₹)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={cashAdj}
                  onChange={(e) => setCashAdj(e.target.value)}
                  placeholder="e.g. +50000 or -20000"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-4 py-3 text-[#0B2A20] font-numeral font-bold focus:outline-none"
                />
                <p className="text-[10px] text-[#6B7280] mt-1 font-numeral">Offset adjustment to match bank statement</p>
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1.5">
                  Customer Credit Payment Delay (Days)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={customerDelay}
                  onChange={(e) => setCustomerDelay(e.target.value)}
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-4 py-3 text-[#0B2A20] font-numeral font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[#4B5563] font-bold mb-1.5">
                  Supplier Credit Payment Terms (Days)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={supplierTerms}
                  onChange={(e) => setSupplierTerms(e.target.value)}
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-4 py-3 text-[#0B2A20] font-numeral font-bold focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsCalibrating(false)}
                  className="px-4 py-3 rounded-xl bg-[#F3F3ED] hover:bg-[#E8E5DD] text-[#4B5563] font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold text-xs transition-all shadow-md flex items-center justify-center gap-1.5 font-numeral active:scale-[0.98]"
                >
                  {saving ? 'Re-calibrating...' : 'Save & Recompute Twin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
