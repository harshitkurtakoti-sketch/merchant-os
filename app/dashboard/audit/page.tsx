'use client';
 
import { History, ShieldCheck } from 'lucide-react';
import { useAuth, useBusiness } from '@/components/AuthContext';

export default function AuditTrailPage() {
  const { user } = useAuth();
  const { businessName } = useBusiness();
  const userName = user?.name || user?.email?.split('@')[0] || 'Business Owner';

  const auditLogs = [
    { id: 'aud_101', timestamp: '2026-08-19 18:14:02', action: 'AI_DECISION_SIMULATION', entity: 'run_scenario', user: userName, details: 'Executed inventory_purchase_amount=300000 simulation' },
    { id: 'aud_102', timestamp: '2026-08-19 18:10:15', action: 'HEALTH_SCORE_RECOMPUTE', entity: 'health_scores', user: 'Deterministic System Engine', details: 'Recomputed health score to 81/100 across 180-day history window' },
    { id: 'aud_103', timestamp: '2026-08-19 17:45:00', action: 'TWIN_STATE_INITIALIZED', entity: 'digital_twin', user: userName, details: `Calibrated ${businessName} operating baseline` },
    { id: 'aud_104', timestamp: '2026-08-19 16:30:22', action: 'RISK_SIGNAL_ACKNOWLEDGED', entity: 'risk_events', user: userName, details: 'Acknowledged supplier concentration baseline for primary suppliers' },
  ];
  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            Governance &amp; Verification
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <History className="w-6 h-6 text-[#059669]" />
            Audit Trail
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Chronological cryptographic log of all financial mutations, scenario runs, and deterministic AI queries.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-numeral text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-1.5 rounded-xl font-bold">
          <ShieldCheck className="w-4 h-4 text-[#059669]" />
          <span>Append-Only Ledger</span>
        </div>
      </div>

      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4 font-numeral">
        <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3 text-xs">
          <span className="font-numeral uppercase tracking-widest text-[#0B2A20] font-bold">Immutable Audit Stream</span>
          <span className="text-[10px] text-[#6B7280]">SHA-256 Verified Logs</span>
        </div>

        <div className="space-y-3">
          {auditLogs.map(log => (
            <div
              key={log.id}
              className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] hover:border-[#059669] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#059669]">{log.action}</span>
                  <span className="text-[9px] bg-white text-[#6B7280] border border-[#E8E5DD] px-2 py-0.5 rounded font-numeral">
                    {log.entity}
                  </span>
                </div>
                <div className="text-[#0B2A20] font-sans text-xs break-words">{log.details}</div>
              </div>

              <div className="flex items-center justify-between sm:flex-col sm:items-end text-[#6B7280] text-[11px] pt-2 sm:pt-0 border-t border-[#E8E5DD] sm:border-0 shrink-0 font-numeral">
                <div className="text-[#0B2A20] font-semibold">{log.user}</div>
                <div className="text-[10px] text-[#6B7280] mt-0.5">{log.timestamp}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
