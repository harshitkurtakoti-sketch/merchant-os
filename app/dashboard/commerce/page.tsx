'use client';

import { useEffect, useState } from 'react';
import { ShoppingBag, Sparkles, ArrowRight, AlertTriangle, Globe } from 'lucide-react';
import Link from 'next/link';
import type { ProductMarginSummary } from '@/lib/engines/commerce';
import type { ProcurementRecommendation } from '@/lib/engines/procurement';
import type { OnlineChannelRecommendation } from '@/lib/engines/online_expansion';
import { useBusiness } from '@/components/AuthContext';

export default function CommerceIntelligencePage() {
  const { businessId } = useBusiness();
  const [products, setProducts] = useState<ProductMarginSummary[]>([]);
  const [procurement, setProcurement] = useState<{
    total_capital_recommended: number;
    total_projected_profit: number;
    recommendations: ProcurementRecommendation[];
  } | null>(null);
  const [onlineData, setOnlineData] = useState<{
    business_name: string;
    category: string;
    total_potential_monthly_uplift: string;
    channels: OnlineChannelRecommendation[];
  } | null>(null);

  useEffect(() => {
    if (!businessId) return;

    fetch(`/api/business/${businessId}/commerce/profitability`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setProducts(d.products || []); })
      .catch(console.error);

    fetch(`/api/business/${businessId}/procurement`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setProcurement(d); })
      .catch(console.error);

    fetch(`/api/business/${businessId}/online-channels`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setOnlineData(d); })
      .catch(console.error);
  }, [businessId]);

  const losingProducts = products.filter(p => p.is_losing_money);

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Omnichannel Unit Economics &amp; Restocking
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <ShoppingBag className="w-6 h-6 text-[#059669]" />
            Commerce Intelligence
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Expose true contribution margins, smart restocking batches, and category-tailored platforms to expand online.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-numeral text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-1.5 rounded-xl font-bold">
          <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
          <span>Catalog Synchronized</span>
        </div>
      </div>

      {/* Online Expansion Channels */}
      {onlineData && (
        <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E8E5DD]">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-[#FAFAF7] text-[#059669] border border-[#E8E5DD] px-2.5 py-0.5 rounded font-numeral font-bold uppercase tracking-wider">
                  Category: Retail / Kirana &amp; Staples
                </span>
                <span className="text-xs text-[#6B7280] font-numeral">Hyperlocal &amp; Digital Expansion</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl text-[#0B2A20] mt-1.5 flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#059669]" /> Recommended Platforms to Sell Online
              </h2>
            </div>

            <div className="text-xs sm:text-right font-numeral">
              <div className="text-[10px] text-[#6B7280] uppercase">Est. Monthly Online Uplift</div>
              <div className="font-numeral text-xl font-bold text-[#047857]">{onlineData.total_potential_monthly_uplift}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {onlineData.channels.map((ch, idx) => (
              <div
                key={idx}
                className="p-5 rounded-xl border border-[#E8E5DD] bg-[#FAFAF7] hover:border-[#059669] transition-all flex flex-col justify-between space-y-3.5 shadow-2xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#0B2A20] flex items-center gap-1.5">
                        {ch.channel_name}
                      </div>
                      <div className="text-[10px] text-[#6B7280] font-numeral">{ch.channel_type}</div>
                    </div>
                    <span className="text-[10px] px-2.5 py-0.5 rounded font-numeral font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] shrink-0">
                      {ch.fit_score_pct}% Fit Score
                    </span>
                  </div>

                  <p className="text-xs text-[#4B5563] leading-relaxed">{ch.key_advantage}</p>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E8E5DD] text-xs font-numeral">
                    <div className="p-2.5 rounded-lg bg-white border border-[#E8E5DD]">
                      <div className="text-[9px] text-[#6B7280] uppercase">Commission Fee</div>
                      <div className="font-bold text-[#0B2A20] text-xs mt-0.5">{ch.commission_structure}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-[#E8E5DD]">
                      <div className="text-[9px] text-[#6B7280] uppercase">Monthly Uplift</div>
                      <div className="font-bold text-[#047857] text-xs mt-0.5">{ch.estimated_monthly_revenue_uplift}</div>
                    </div>
                  </div>

                  {ch.suitable_skus && ch.suitable_skus.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[9px] font-numeral font-bold text-[#6B7280] uppercase tracking-wider">
                        High-Converting Catalog Matches:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ch.suitable_skus.map((sku, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[10px] bg-white border border-[#DCD8CD] text-[#0B2A20] px-2 py-0.5 rounded font-medium font-numeral"
                          >
                            {sku.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#E8E5DD] flex items-center justify-between">
                  <span className="text-[10px] text-[#6B7280] font-numeral">Setup Time: {ch.setup_time}</span>
                  <Link
                    href={`/dashboard/agent?q=${encodeURIComponent(`How do I start onboarding my products on ${ch.channel_name}?`)}`}
                    className="text-xs text-[#059669] hover:text-[#047857] font-bold flex items-center gap-1 transition-colors font-numeral"
                  >
                    <span>Guide Onboarding</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Smart Purchasing & Restocking Advisor */}
      {procurement && (
        <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E8E5DD]">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-numeral font-bold text-[#059669] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Working Capital Restock Engine
              </div>
              <h2 className="font-display text-xl sm:text-2xl text-[#0B2A20] mt-1">
                What can you buy safely?
              </h2>
            </div>
            <div className="text-xs sm:text-right font-numeral">
              <div className="text-[10px] text-[#6B7280] uppercase">Safe Restock Capital Allocated</div>
              <div className="font-numeral text-xl font-bold text-[#0B2A20]">
                ₹{procurement.total_capital_recommended.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {procurement.recommendations.map(rec => (
              <div key={rec.product_id} className="p-4 rounded-xl border border-[#E8E5DD] bg-[#FAFAF7] space-y-3 shadow-2xs">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-xs text-[#0B2A20]">{rec.product_name}</div>
                    <div className="text-[10px] text-[#6B7280] font-numeral">{rec.supplier_name}</div>
                  </div>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded font-numeral font-bold uppercase ${
                      rec.priority_score === 'HIGH_PRIORITY'
                        ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                        : 'bg-[#FEF9EE] text-[#D97706] border border-[#F7E5B5]'
                    }`}
                  >
                    {rec.priority_score.replace('_', ' ')}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-[#E8E5DD] flex items-center justify-between text-xs font-numeral">
                  <span className="text-[#6B7280]">Order {rec.recommended_order_quantity} units</span>
                  <span className="font-bold text-[#0B2A20]">₹{rec.total_investment_required.toLocaleString('en-IN')}</span>
                </div>

                <div className="text-[11px] text-[#4B5563] leading-relaxed">
                  {rec.buying_rationale}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Negative Margin Alert */}
      {losingProducts.length > 0 && (
        <div className="p-5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] space-y-2 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-[#DC2626] uppercase tracking-wider font-numeral">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" /> Negative Margin Products Detected ({losingProducts.length})
          </div>
          <p className="text-xs text-[#6B7280]">
            The following SKUs lose money on every unit sold once true packing costs, wastage, and gateway commissions are calculated:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {losingProducts.map(p => (
              <span key={p.product_id} className="text-xs bg-white border border-[#FECACA] text-[#DC2626] px-3 py-1 rounded-lg font-numeral font-bold">
                {p.name} ({p.contribution_margin_pct.toFixed(1)}% margin)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* True SKU Margin Table */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
          <div>
            <h2 className="text-xs font-numeral uppercase tracking-widest text-[#0B2A20] font-bold">
              True SKU Unit Contribution Margins
            </h2>
            <p className="text-[10px] text-[#6B7280] mt-0.5">
              Ranked from highest gross profit generators to negative margin drainers.
            </p>
          </div>
          <span className="text-[10px] bg-[#FAFAF7] border border-[#E8E5DD] text-[#059669] px-3 py-1 rounded-lg font-numeral font-bold">
            {products.length} SKUs Audited
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-xl -mx-0.5">
          <div className="min-w-[640px]">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#E8E5DD] text-[#6B7280] font-numeral uppercase text-[10px]">
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Retail Price</th>
                  <th className="py-3 px-4">Cost Price</th>
                  <th className="py-3 px-4">Contribution Margin / Unit</th>
                  <th className="py-3 px-4">Margin %</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E5DD]/60 font-numeral">
                {products.map(p => (
                  <tr key={p.product_id} className="hover:bg-[#FAFAF7] transition-colors">
                    <td className="py-3.5 px-4 font-sans font-bold text-[#0B2A20]">{p.name}</td>
                    <td className="py-3.5 px-4 text-[#6B7280]">{p.category}</td>
                    <td className="py-3.5 px-4 text-[#0B2A20]">₹{p.selling_price}</td>
                    <td className="py-3.5 px-4 text-[#6B7280]">₹{p.cost_price}</td>
                    <td className={`py-3.5 px-4 font-bold ${p.true_contribution_margin >= 0 ? 'text-[#047857]' : 'text-[#DC2626]'}`}>
                      ₹{p.true_contribution_margin.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded font-bold ${
                          p.is_losing_money
                            ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                            : p.contribution_margin_pct >= 20
                            ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                            : 'text-[#0B2A20]'
                        }`}
                      >
                        {p.contribution_margin_pct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {p.is_losing_money ? (
                        <span className="text-[10px] text-[#DC2626] font-bold">Losing Money</span>
                      ) : (
                        <span className="text-[10px] text-[#047857] font-bold">Profitable</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
