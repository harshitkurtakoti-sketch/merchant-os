'use client';

import { useEffect, useState, useCallback } from 'react';
import { ResponsiveContainer, XAxis, YAxis, Tooltip, Area, ComposedChart, ReferenceLine } from 'recharts';
import { LineChart as LineIcon, AlertTriangle, RefreshCw, Sliders } from 'lucide-react';
import type { ForecastPoint } from '@/lib/db/types';
import { useBusiness } from '@/components/AuthContext';

interface TimeMachineForecast {
  horizon_days: number;
  safety_threshold: number;
  has_cash_stress: boolean;
  cash_stress_dates: string[];
  points: ForecastPoint[];
}

export default function TimeMachinePage() {
  const { businessId } = useBusiness();
  const [horizon, setHorizon] = useState(90);
  const [salesDelta, setSalesDelta] = useState(0);
  const [inventoryPurchase, setInventoryPurchase] = useState(0);
  const [priceDelta, setPriceDelta] = useState(0);
  const [forecast, setForecast] = useState<TimeMachineForecast | null>(null);

  const fetchForecast = useCallback(() => {
    if (!businessId) return;
    fetch(`/api/business/${businessId}/time-machine`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        horizon_days: horizon,
        assumptions: {
          sales_change_pct: salesDelta,
          inventory_purchase_amount: inventoryPurchase,
          price_change_pct: priceDelta,
        },
      }),
    })
      .then(r => r.json())
      .then(d => { if (d && !d.error) setForecast(d); })
      .catch(console.error);
  }, [businessId, horizon, salesDelta, inventoryPurchase, priceDelta]);

  useEffect(() => {
    fetchForecast();
  }, [fetchForecast]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Institutional Cash Trajectory Engine
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <LineIcon className="w-6 h-6 text-[#059669] shrink-0" />
            Financial Time Machine
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Simulate future cash trajectories. Move assumption sliders to see cash-stress dips recompute live.
          </p>
        </div>

        {/* Horizon Selector */}
        <div className="flex items-center gap-1.5 bg-white border border-[#E8E5DD] p-1 rounded-xl self-start md:self-auto overflow-x-auto max-w-full shadow-2xs">
          {[30, 60, 90, 180].map(h => (
            <button
              key={h}
              onClick={() => setHorizon(h)}
              className={`px-3 py-1.5 rounded-lg text-xs font-numeral font-bold transition-all shrink-0 ${
                horizon === h
                  ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#0B2A20]'
              }`}
            >
              {h} Days
            </button>
          ))}
        </div>
      </div>

      {/* Cash Stress Alert */}
      {forecast?.has_cash_stress && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-3.5 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-bold text-[#DC2626]">Cash Stress Warning Detected</div>
            <div className="text-xs text-[#4B5563]">
              Under these parameters, projected liquidity drops below your safety floor (₹{forecast.safety_threshold.toLocaleString('en-IN')}) on {forecast.cash_stress_dates.length} days within the {horizon}-day horizon.
            </div>
          </div>
        </div>
      )}

      {/* Chart Canvas */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 border-b border-[#E8E5DD] pb-3">
          <span className="text-xs font-numeral uppercase tracking-widest text-[#0B2A20] font-bold">
            Projected Cash Trajectory (₹ INR)
          </span>
          <span className="text-xs text-[#6B7280] font-numeral">
            Safety Floor: <strong className="text-[#DC2626]">₹{forecast?.safety_threshold?.toLocaleString('en-IN')}</strong>
          </span>
        </div>

        <div className="h-72 sm:h-96 w-full pt-4">
          {forecast?.points ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecast.points} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldCashGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  stroke="#DCD8CD"
                  tick={{ fill: '#6B7280', fontSize: 10, fontFamily: 'monospace' }}
                  tickLine={false}
                />
                <YAxis
                  stroke="#DCD8CD"
                  tick={{ fill: '#6B7280', fontSize: 10, fontFamily: 'monospace' }}
                  tickLine={false}
                  tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B2A20',
                    borderColor: '#1B4537',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#FAFAF7',
                    fontFamily: 'monospace',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)',
                  }}
                  formatter={(val: unknown) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Cash']}
                  labelStyle={{ color: '#10B981', fontWeight: 'bold' }}
                />
                <ReferenceLine
                  y={forecast.safety_threshold}
                  stroke="#DC2626"
                  strokeDasharray="4 4"
                  label={{ value: 'Safety Floor', fill: '#DC2626', fontSize: 10, fontFamily: 'monospace', position: 'insideTopLeft' }}
                />
                <Area type="monotone" dataKey="upper_bound" stroke="none" fill="#059669" fillOpacity={0.05} />
                <Area type="monotone" dataKey="projected_cash" stroke="#059669" strokeWidth={2.5} fill="url(#emeraldCashGrad)" />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-[#6B7280] text-xs font-numeral">
              Generating trajectory simulations...
            </div>
          )}
        </div>
      </div>

      {/* Sliders */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
          <div className="flex items-center gap-2 text-xs font-numeral uppercase tracking-widest text-[#0B2A20] font-bold">
            <Sliders className="w-4 h-4 text-[#059669] shrink-0" />
            Interactive Time Machine Controls
          </div>
          <button
            onClick={() => {
              setSalesDelta(0);
              setInventoryPurchase(0);
              setPriceDelta(0);
            }}
            className="text-xs text-[#6B7280] hover:text-[#0B2A20] font-numeral flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Sales Change</span>
              <span className={`font-numeral font-bold ${salesDelta >= 0 ? 'text-[#047857]' : 'text-[#DC2626]'}`}>
                {salesDelta > 0 ? `+${salesDelta}%` : `${salesDelta}%`}
              </span>
            </div>
            <input
              type="range"
              min="-50"
              max="50"
              value={salesDelta}
              onChange={e => setSalesDelta(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Inventory Purchase</span>
              <span className="font-numeral font-bold text-[#0B2A20]">₹{inventoryPurchase.toLocaleString('en-IN')}</span>
            </div>
            <input
              type="range"
              min="0"
              max="500000"
              step="25000"
              value={inventoryPurchase}
              onChange={e => setInventoryPurchase(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
            <div className="flex justify-between text-xs">
              <span className="text-[#4B5563] font-medium">Price Delta</span>
              <span className={`font-numeral font-bold ${priceDelta >= 0 ? 'text-[#047857]' : 'text-[#DC2626]'}`}>
                {priceDelta > 0 ? `+${priceDelta}%` : `${priceDelta}%`}
              </span>
            </div>
            <input
              type="range"
              min="-20"
              max="30"
              value={priceDelta}
              onChange={e => setPriceDelta(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
