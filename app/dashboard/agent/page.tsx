'use client';

import { useEffect, useState, Suspense, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Send, Sparkles, ChevronDown, ChevronUp, FileText, Bot, User, ShieldCheck, Zap } from 'lucide-react';
import { useBusiness } from '@/components/AuthContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  evidence?: Record<string, unknown> | null;
  confidence?: string;
  source_refs?: string[];
  recommended_range?: string;
}

const SUGGESTIONS = [
  'How is my business doing?',
  'How much did I sell today?',
  'What products should I buy?',
  'What are my biggest risks?',
  'Am I ready for a loan?',
  'How profitable are my products?',
  'What happens if my sales increase by 20%?',
  'How much cash do I have?',
];

function formatMarkdownText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    let formatted = line;
    const isBullet = formatted.startsWith('* ') || formatted.startsWith('- ');
    if (isBullet) formatted = formatted.substring(2);

    const parts = formatted.split(/(\*\*.*?\*\*)/g);
    const renderedParts = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx} className="font-bold text-[#0B2A20]">{part.slice(2, -2)}</strong>;
      }
      return part;
    });

    if (isBullet) {
      return (
        <li key={lineIdx} className="ml-4 list-disc text-[#4B5563] leading-relaxed my-0.5">
          {renderedParts}
        </li>
      );
    }
    if (line.trim() === '') return <div key={lineIdx} className="h-1.5" />;
    return <p key={lineIdx} className="leading-relaxed my-0.5">{renderedParts}</p>;
  });
}

function AgentPageContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const { businessId } = useBusiness();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'agent',
      text: 'Namaste! I am your **MerchantOS Decision Co-Pilot**.\n\nI can calculate your sales, forecast cash trajectories, analyze loss leaders, assess bank loan readiness, and evaluate smart procurement.\n\n*Ask me any business question below to begin.*',
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Only show suggestions until the first real user message
  const hasConversation = messages.some(m => m.role === 'user');

  // Auto-scroll to latest message
  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = useCallback(async (qText?: string) => {
    const query = (qText || input).trim();
    if (!query) return;

    const userMsgId = `usr_${Date.now()}`;
    const currentHistory = messages.map(m => ({ role: m.role, text: m.text }));

    setMessages(prev => [...prev, { id: userMsgId, role: 'user', text: query }]);
    if (!qText) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: query,
          business_id: businessId,
          history: [...currentHistory, { role: 'user', text: query }],
        }),
      });
      const data: {
        answer?: string;
        evidence?: Record<string, unknown> | null;
        confidence?: string;
        source_refs?: string[];
        recommended_range?: string;
      } = await res.json();

      setMessages(prev => [
        ...prev,
        {
          id: `agent_${Date.now()}`,
          role: 'agent',
          text: data.answer ?? 'Unable to process query at this time.',
          evidence: data.evidence,
          confidence: data.confidence,
          source_refs: data.source_refs,
          recommended_range: data.recommended_range,
        },
      ]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [
        ...prev,
        { id: `err_${Date.now()}`, role: 'agent', text: 'Something went wrong. Please try again.' },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, messages, businessId]);

  const initialQSentRef = useRef(false);
  useEffect(() => {
    if (initialQ && !initialQSentRef.current) {
      initialQSentRef.current = true;
      handleSend(initialQ);
    }
  }, [initialQ, handleSend]);

  return (
    <div className="flex flex-col h-[calc(100dvh-9.5rem)] md:h-[calc(100vh-6.5rem)] -mx-3.5 sm:-mx-7 -mt-3.5 sm:-mt-7 w-[calc(100%+1.75rem)] sm:w-[calc(100%+3.5rem)] font-sans overflow-hidden">

      {/* ── Compact Header ───────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E8E5DD] bg-white shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#0B2A20] flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-[#0B2A20] leading-tight">AI Co-Pilot</h1>
            <p className="text-[10px] text-[#9CA3AF] leading-tight hidden sm:block">Deterministic · Zero Hallucination</p>
          </div>
        </div>
        <span className="text-[9px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1">
          <ShieldCheck className="w-2.5 h-2.5" /> Verified
        </span>
      </div>

      {/* ── Message Stream ────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3 bg-[#FAFAF7]">

        {messages.map(m => (
          <div key={m.id} className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.role === 'agent' && (
              <div className="w-7 h-7 rounded-lg bg-[#0B2A20] text-white flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5 text-[#10B981]" />
              </div>
            )}

            <div
              className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[13px] space-y-2 ${
                m.role === 'user'
                  ? 'bg-[#0B2A20] text-[#FAFAF7] font-medium rounded-tr-sm'
                  : 'bg-white border border-[#E8E5DD] text-[#13221C] rounded-tl-sm shadow-xs'
              }`}
            >
              <div className="leading-relaxed">
                {m.role === 'user' ? m.text : formatMarkdownText(m.text)}
              </div>

              {m.recommended_range && (
                <div className="px-3 py-2 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] font-bold flex items-center gap-2 text-[12px] font-numeral">
                  <span className="text-[#D97706]">◆</span>
                  Recommended: {m.recommended_range}
                </div>
              )}

              {m.evidence && (
                <div className="pt-1.5 border-t border-[#E8E5DD]">
                  <button
                    onClick={() => setExpandedMsgId(expandedMsgId === m.id ? null : m.id)}
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#059669] hover:text-[#047857] transition-colors"
                  >
                    <FileText className="w-3 h-3" />
                    Proof &amp; Tools ({m.source_refs?.length || 0})
                    {expandedMsgId === m.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>

                  {expandedMsgId === m.id && (
                    <div className="mt-2 p-2.5 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] space-y-2 text-[11px]">
                      <div className="text-[10px] uppercase text-[#6B7280] font-bold tracking-wider">Engine Proof:</div>
                      <pre className="p-2 rounded-lg bg-white border border-[#E8E5DD] text-[#0B2A20] text-[10px] overflow-x-auto">
                        {JSON.stringify(m.evidence, null, 2)}
                      </pre>
                      <div className="flex flex-wrap gap-1">
                        {m.source_refs?.map((ref, rIdx) => (
                          <span key={rIdx} className="text-[9px] bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] px-1.5 py-0.5 rounded font-semibold">
                            {ref}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {m.role === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-[#F3F3ED] border border-[#E8E5DD] flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5 text-[#0B2A20]" />
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="flex justify-start items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#0B2A20] flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5 text-[#10B981]" />
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white border border-[#E8E5DD] text-[12px] text-[#6B7280] flex items-center gap-2 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#059669] animate-spin shrink-0" />
              <span className="animate-pulse">Analyzing your business data...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Suggestion Chips (only before first message) ─────────── */}
      {!hasConversation && (
        <div className="shrink-0 px-3 py-2 bg-white border-t border-[#E8E5DD]">
          <p className="text-[10px] text-[#9CA3AF] uppercase tracking-wider font-bold mb-1.5">Quick questions</p>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                onClick={() => handleSend(s)}
                disabled={loading}
                className="text-[12px] bg-[#FAFAF7] border border-[#E8E5DD] hover:border-[#059669] hover:bg-[#ECFDF5] text-[#374151] hover:text-[#047857] px-3 py-1.5 rounded-lg transition-colors font-medium whitespace-nowrap shrink-0"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Input Bar ────────────────────────────────────────────── */}
      <form
        onSubmit={e => { e.preventDefault(); handleSend(); }}
        className="shrink-0 flex items-center gap-2 px-3 py-2.5 bg-white border-t border-[#E8E5DD]"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask anything about your business..."
          className="flex-1 bg-[#F9F9F6] border border-[#DCD8CD] focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 rounded-xl px-4 py-2.5 text-[13px] text-[#0B2A20] placeholder-[#9CA3AF] transition-all outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-2.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] disabled:opacity-40 text-white font-bold text-[12px] uppercase tracking-wider transition-all flex items-center gap-1.5 shrink-0 active:scale-[0.97]"
        >
          <span className="hidden sm:inline">Send</span>
          <Send className="w-3.5 h-3.5 text-[#10B981]" />
        </button>
      </form>
    </div>
  );
}

export default function AgentPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen text-[#6B7280] text-xs animate-pulse">
        Loading Co-Pilot...
      </div>
    }>
      <AgentPageContent />
    </Suspense>
  );
}
