'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, ShieldAlert, FileText } from 'lucide-react';
import type { RiskEvent } from '@/lib/db/types';

import { useBusiness } from '@/components/AuthContext';

export default function RiskGraphPage() {
  const { businessId } = useBusiness();
  const [events, setEvents] = useState<RiskEvent[]>([]);

  useEffect(() => {
    if (!businessId) return;
    fetch(`/api/business/${businessId}/risk`)
      .then(r => r.json())
      .then(d => { if (d && !d.error) setEvents(d.risk_events || []); })
      .catch(console.error);
  }, [businessId]);

  const handleReview = (id: string) => {
    setEvents(prev => prev.map(e => e.id === id ? { ...e, status: 'reviewed' } : e));
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Statistical Anomaly Intelligence
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-[#D97706]" />
            Risk Graph
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Surfaces concentration and anomaly signals with clear mathematical evidence backing.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-numeral text-[#D97706] bg-[#FEF9EE] border border-[#F7E5B5] px-3.5 py-1.5 rounded-xl font-bold">
          <span className="w-2 h-2 rounded-full bg-[#D97706] animate-pulse" />
          <span>{events.length} Signals Monitored</span>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {events.map((e, idx) => (
          <div
            key={idx}
            className={`p-6 sm:p-7 rounded-2xl border transition-all shadow-sm ${
              e.status === 'reviewed'
                ? 'bg-[#FAFAF7] border-[#E8E5DD] opacity-60'
                : 'bg-white border-[#E8E5DD] hover:border-[#D97706]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8E5DD] pb-4 mb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#FEF9EE] border border-[#F7E5B5] text-[#D97706] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-display text-lg font-bold text-[#0B2A20]">{e.rule_triggered}</span>
                    <span className={`text-[9px] px-2.5 py-0.5 rounded font-numeral font-bold uppercase ${
                      e.severity === 'critical'
                        ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                        : 'bg-[#FEF9EE] text-[#D97706] border border-[#F7E5B5]'
                    }`}>
                      {e.severity} Severity
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7280] font-numeral mt-0.5">Entity: {e.entity_type.toUpperCase()}</div>
                </div>
              </div>

              {e.status !== 'reviewed' ? (
                <button
                  onClick={() => handleReview(e.id)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-[#F3F3ED] border border-[#DCD8CD] hover:border-[#059669] text-[#0B2A20] font-bold text-xs transition-all flex items-center gap-1.5 self-start sm:self-auto font-numeral shadow-2xs"
                >
                  <CheckCircle className="w-4 h-4 text-[#059669]" /> Acknowledge Risk
                </button>
              ) : (
                <span className="text-xs font-numeral font-bold text-[#047857] bg-[#ECFDF5] px-3 py-1 rounded-full border border-[#A7F3D0]">
                  Reviewed &amp; Acknowledged
                </span>
              )}
            </div>

            {/* Mathematical Evidence */}
            <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] text-xs space-y-3 font-numeral">
              <div className="font-bold text-[#0B2A20] flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#059669]" />
                <span>Audit Evidence &amp; Statistical Baseline Comparison:</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Object.entries(e.evidence).map(([k, v], i) => (
                  <div key={i} className="p-3 rounded-lg bg-white border border-[#E8E5DD]">
                    <div className="text-[10px] text-[#6B7280] uppercase">{k.replace('_', ' ')}</div>
                    <div className="text-[#0B2A20] font-bold mt-1 truncate">{String(v)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
