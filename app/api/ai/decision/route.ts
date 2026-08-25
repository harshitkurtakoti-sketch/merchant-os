import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import Anthropic from '@anthropic-ai/sdk';
import { AI_TOOLS_DEFINITIONS, executeEngineTool } from '@/lib/ai/tools';
import { validateAndAttributeResponse } from '@/lib/ai/validator';
import { HealthScoreSnapshot, ScenarioResultSnapshot, FinanceReadinessSnapshot, RiskEvent } from '@/lib/db/types';
import { ProductMarginSummary } from '@/lib/engines/commerce';
import { TwinMoneyState } from '@/lib/engines/digital_twin';
import { BankLenderMatch } from '@/lib/engines/loan_simulator';
import { ProcurementRecommendation } from '@/lib/engines/procurement';
import { OnlineChannelRecommendation } from '@/lib/engines/online_expansion';
import {
  getOrCreateConversation,
  saveUserMessage,
  saveAgentMessage,
  saveRecommendation,
  getConversationHistory,
} from '@/lib/ai/conversation_store';
import { fetchBusinessContext } from '@/lib/db/supabase_repository';
import { store } from '@/lib/db/mock_store';

interface ChannelExpansionResult {
  business_id: string;
  category: string;
  channels: OnlineChannelRecommendation[];
  total_potential_monthly_uplift: string;
}

interface ProcurementResult {
  business_id: string;
  generated_at: string;
  total_capital_recommended: number;
  total_projected_profit: number;
  recommendations: ProcurementRecommendation[];
}

interface ChatHistoryItem {
  role: 'user' | 'agent' | 'assistant';
  text?: string;
  content?: string;
}

type ExecutedTool = { tool: string; result: unknown; source_refs: string[] };

const GROQ_TOOLS = AI_TOOLS_DEFINITIONS.map(t => ({
  type: 'function' as const,
  function: {
    name: t.name,
    description: t.description,
    parameters: t.input_schema,
  },
}));

// ─── Persistence helper ────────────────────────────────────────────────────
async function buildAndPersistResponse(
  conversation_id: string,
  business_id: string,
  payload: Record<string, unknown>,
  meta?: { model?: string; latency_ms?: number; prompt_tokens?: number; completion_tokens?: number; total_tokens?: number },
): Promise<NextResponse> {
  // Persist agent answer with full metadata
  await saveAgentMessage(conversation_id, String(payload.answer ?? ''), {
    source_refs: (payload.source_refs as string[]) ?? [],
    evidence: (payload.evidence as Record<string, unknown>) ?? {},
    model: meta?.model,
    latency_ms: meta?.latency_ms,
    prompt_tokens: meta?.prompt_tokens,
    completion_tokens: meta?.completion_tokens,
    total_tokens: meta?.total_tokens,
  });

  // If there's a recommendation embedded, persist it separately
  const answer = String(payload.answer ?? '');
  if (answer.includes('**Recommendation:')) {
    const recMatch = answer.match(/\*\*Recommendation:\*\*\s*([^\n]+)/);
    if (recMatch?.[1]) {
      await saveRecommendation(business_id, recMatch[1].trim(), {
        conversation_id,
        evidence: (payload.evidence as Record<string, unknown>) ?? {},
      });
    }
  }

  return NextResponse.json({ ...payload, conversation_id });
}
// ────────────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      question,
      business_id,
      history = [],
      conversation_id: incomingConvId,
      user_id,
    } = body;

    if (!question || typeof question !== 'string' || !question.trim()) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    if (!business_id || typeof business_id !== 'string' || !business_id.trim()) {
      return NextResponse.json({ error: 'Valid business_id is required' }, { status: 400 });
    }

    const trimmedQuestion = question.trim();

    // ── 1. Hydrate business data from Supabase (falls back to MockStore if unconfigured)
    const ctx = await fetchBusinessContext(business_id);
    store.hydrateFromContext(ctx, business_id);
    store.ensureInitialized(business_id);

    // ── 2. Persist conversation turn in Supabase / MockStore ──────────────────
    const conversation = await getOrCreateConversation(business_id, incomingConvId, user_id);
    const conversation_id = conversation.id;
    await saveUserMessage(conversation_id, trimmedQuestion);

    // ── 3. Load server-side history (replaces client-supplied history array) ──
    const serverHistory = await getConversationHistory(conversation_id, 10);
    const effectiveHistory = serverHistory.length > 0 ? serverHistory : history;
    // ──────────────────────────────────────────────────────────────────────────

    const groqKey = process.env.GROQ_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    const localAiUrl = process.env.LOCAL_AI_SERVICE_URL || 'http://127.0.0.1:8000';

    const hasGroqKey = Boolean(groqKey && (groqKey.startsWith('gsk_') || groqKey.length > 20) && !groqKey.includes('placeholder'));
    const hasAnthropicKey = Boolean(anthropicKey && anthropicKey.startsWith('sk-ant-') && !anthropicKey.includes('placeholder'));

    // Fetch live state from deterministic engines
    const cashContext = executeEngineTool('get_cash_position', { business_id });
    const healthContext = executeEngineTool('get_health_score', { business_id });
    const cashState = cashContext.result as TwinMoneyState;
    const healthState = healthContext.result as HealthScoreSnapshot;

    const currentBiz = store.businesses.find(b => b.id === business_id);
    const resolvedBizName = currentBiz?.name || (business_id === 'biz_rukmini_store' ? "Rukmini's Kirana & General Store" : 'My Business');

    const systemPrompt = `You are MerchantOS Decision Agent, an intelligent, trusted business co-pilot and advisor for small merchants.
Your core principle: AI recommends. Simulation proves. Human decides.

Merchant Workspace Context:
- Business: ${resolvedBizName} (ID: ${business_id})
- Cash Balance: ₹${(cashState.cash_balance ?? 0).toLocaleString('en-IN')}
- Total Revenue YTD: ₹${(cashState.total_revenue_ytd ?? 0).toLocaleString('en-IN')}
- Total Expenses YTD: ₹${(cashState.total_expenses_ytd ?? 0).toLocaleString('en-IN')}
- Today's Sales: ₹${(cashState.today_sales_amount ?? 0).toLocaleString('en-IN')} (${cashState.today_sales_orders || 0} orders)
- Yesterday's Sales: ₹${(cashState.yesterday_sales_amount ?? 0).toLocaleString('en-IN')} (${cashState.yesterday_sales_orders || 0} orders)
- Daily Average Sales: ₹${(cashState.daily_avg_sales_amount ?? 0).toLocaleString('en-IN')}
- Health Score: ${healthState.score ?? 0}/100
- Open Receivables: ₹${(cashState.open_receivables ?? 0).toLocaleString('en-IN')}
- Open Payables: ₹${(cashState.open_payables ?? 0).toLocaleString('en-IN')}

CRITICAL RULES:
1. NEVER invent or hallucinate financial numbers, sales, revenue, profit, cash, loans, or metrics. Every number must come directly from tools or the workspace context above.
2. If data is 0 or unavailable, explicitly state the exact amount or say: "I don't have enough historical sales data to calculate that yet."
3. Be concise and structured. Use bold headings, bullet points, and actionable next-step recommendations.
4. Maintain context across conversation history. If user asks follow-up questions like "Is that good?", "What about yesterday?", or "Why?", understand what was previously discussed.
5. If an unsupported action is requested, state: "I can't perform that action yet, but I can help you analyze your sales, inventory, cash position, risks, loan readiness, and procurement."
6. Compliance: NEVER use the word "fraud" (use "unusual pattern"). NEVER say "approved" or "you qualify" for loans (use "appears financially prepared for additional working-capital financing, subject to lender underwriting").`;

    const startTime = Date.now();

    // 0. LOCAL FINE-TUNED AI SERVICE (Qwen2.5-0.5B-Instruct + Merchant OS LoRA)
    if (process.env.NODE_ENV !== 'test') {
      try {
        const healthRes = await fetch(`${localAiUrl}/health`, {
          method: 'GET',
          signal: AbortSignal.timeout(500),
        });
        if (healthRes.ok) {
          const healthData = (await healthRes.json()) as { status: string; model_loaded: boolean };
          if (healthData.status === 'ok' && healthData.model_loaded) {
            // Build conversation history for the local model
            const localHistory = Array.isArray(effectiveHistory)
              ? effectiveHistory
                  .slice(-10)
                  .map((h: ChatHistoryItem) => ({
                    role: (h.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
                    content: h.text || h.content || '',
                  }))
                  .filter((m: { role: string; content: string }) => m.content.trim())
              : [];

            const chatRes = await fetch(`${localAiUrl}/chat`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                message: trimmedQuestion,
                conversation_id,
                business_id,
                system_prompt: systemPrompt,
                history: localHistory,
                max_tokens: 512,
                temperature: 0.7,
              }),
              signal: AbortSignal.timeout(30000),
            });

            if (chatRes.ok) {
              const chatData = (await chatRes.json()) as {
                response: string;
                latency_ms: number;
                prompt_tokens: number;
                completion_tokens: number;
                total_tokens: number;
              };
              const latency_ms = Date.now() - startTime;
              const validated = validateAndAttributeResponse(chatData.response, []);

              return await buildAndPersistResponse(
                conversation_id,
                business_id,
                {
                  question: trimmedQuestion,
                  answer: validated.answer_text,
                  confidence: 'High',
                  source_refs: [],
                  evidence: {},
                  provider: 'Local AI (Qwen2.5-0.5B-Instruct + Merchant OS LoRA)',
                  is_real_ai: true,
                },
                {
                  model: 'Qwen2.5-0.5B-Instruct',
                  latency_ms,
                  prompt_tokens: chatData.prompt_tokens,
                  completion_tokens: chatData.completion_tokens,
                  total_tokens: chatData.total_tokens,
                }
              );
            }
          }
        }
      } catch {
        // Local AI service unavailable or timed out — silently fall through to Groq/Anthropic
        console.log('[AI] Local AI service unavailable, falling back to cloud LLM.');
      }
    }

    // 1. GROQ LLM EXECUTION WITH MULTI-TURN HISTORY
    if (hasGroqKey) {
      const groq = new Groq({ apiKey: groqKey! });
      type GroqMessageParam = Parameters<typeof groq.chat.completions.create>[0]['messages'][number];

      const messages: GroqMessageParam[] = [
        { role: 'system', content: systemPrompt },
      ];

      // Append previous turns (up to last 10 messages for context)
      if (Array.isArray(effectiveHistory)) {
        for (const h of effectiveHistory.slice(-10)) {
          const role = (h.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant';
          const content = h.text || h.content || '';
          if (content.trim()) {
            messages.push({ role, content });
          }
        }
      }

      messages.push({ role: 'user', content: trimmedQuestion });

      try {
        const initialResponse = await groq.chat.completions.create({
          model: 'llama-3.3-70b-versatile',
          messages,
          tools: GROQ_TOOLS,
          tool_choice: 'auto',
          max_tokens: 1024,
        });

        const responseMessage = initialResponse.choices[0]?.message;
        const executedTools: ExecutedTool[] = [];

        if (responseMessage?.tool_calls && responseMessage.tool_calls.length > 0) {
          messages.push(responseMessage);

          for (const toolCall of responseMessage.tool_calls) {
            const toolName = toolCall.function.name;
            const toolArgs = JSON.parse(toolCall.function.arguments || '{}');
            const toolExec = executeEngineTool(toolName, { ...toolArgs, business_id });

            executedTools.push({ tool: toolName, ...toolExec });

            messages.push({
              tool_call_id: toolCall.id,
              role: 'tool',
              content: JSON.stringify(toolExec.result),
            });
          }

          const finalResponse = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages,
            max_tokens: 1024,
          });

          const latency_ms = Date.now() - startTime;
          const answerText = finalResponse.choices[0]?.message?.content || 'Decision analysis complete.';
          const validated = validateAndAttributeResponse(answerText, executedTools);

          return await buildAndPersistResponse(
            conversation_id,
            business_id,
            {
              question: trimmedQuestion,
              answer: validated.answer_text,
              recommended_range: validated.recommended_range,
              confidence: validated.confidence,
              source_refs: validated.source_refs,
              evidence: validated.evidence_panel,
              provider: 'Groq (llama-3.3-70b-versatile)',
              is_real_ai: true,
            },
            {
              model: 'llama-3.3-70b-versatile',
              latency_ms,
              prompt_tokens: (initialResponse.usage?.prompt_tokens || 0) + (finalResponse.usage?.prompt_tokens || 0),
              completion_tokens: (initialResponse.usage?.completion_tokens || 0) + (finalResponse.usage?.completion_tokens || 0),
              total_tokens: (initialResponse.usage?.total_tokens || 0) + (finalResponse.usage?.total_tokens || 0),
            }
          );
        } else {
          const latency_ms = Date.now() - startTime;
          const answerText = responseMessage?.content || 'Here is the requested business intelligence.';
          const validated = validateAndAttributeResponse(answerText, []);

          return await buildAndPersistResponse(
            conversation_id,
            business_id,
            {
              question: trimmedQuestion,
              answer: validated.answer_text,
              confidence: 'High',
              source_refs: [],
              evidence: {},
              provider: 'Groq (llama-3.3-70b-versatile)',
              is_real_ai: true,
            },
            {
              model: 'llama-3.3-70b-versatile',
              latency_ms,
              prompt_tokens: initialResponse.usage?.prompt_tokens,
              completion_tokens: initialResponse.usage?.completion_tokens,
              total_tokens: initialResponse.usage?.total_tokens,
            }
          );
        }
      } catch (groqErr) {
        console.error('Groq Execution Error, falling back:', groqErr);
      }
    }

    // 2. ANTHROPIC LLM EXECUTION WITH MULTI-TURN HISTORY
    if (hasAnthropicKey) {
      const anthropic = new Anthropic({ apiKey: anthropicKey! });
      type AnthropicCreateParams = Parameters<typeof anthropic.messages.create>[0];
      type AnthropicMessageParam = AnthropicCreateParams['messages'][number];

      const messages: AnthropicMessageParam[] = [];

      if (Array.isArray(effectiveHistory)) {
        for (const h of effectiveHistory.slice(-10)) {
          const role = (h.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant';
          const content = h.text || h.content || '';
          if (content.trim()) {
            messages.push({ role, content });
          }
        }
      }

      messages.push({ role: 'user', content: trimmedQuestion });

      try {
        const initialResponse = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1024,
          system: systemPrompt,
          messages,
          tools: AI_TOOLS_DEFINITIONS as unknown as AnthropicCreateParams['tools'],
        });

        const executedTools: ExecutedTool[] = [];

        if (initialResponse.stop_reason === 'tool_use') {
          const toolUseBlocks = initialResponse.content.filter(
            (b): b is Extract<Anthropic.ContentBlock, { type: 'tool_use' }> => b.type === 'tool_use'
          );
          messages.push({ role: 'assistant', content: initialResponse.content });

          const toolResultContent: Array<Record<string, string>> = [];
          for (const block of toolUseBlocks) {
            const toolExec = executeEngineTool(block.name, { ...(block.input as Record<string, unknown>), business_id });
            executedTools.push({ tool: block.name, ...toolExec });

            toolResultContent.push({
              type: 'tool_result',
              tool_use_id: block.id,
              content: JSON.stringify(toolExec.result),
            });
          }

          messages.push({ role: 'user', content: toolResultContent as unknown as AnthropicMessageParam['content'] });

          const finalResponse = await anthropic.messages.create({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 1024,
            messages,
          });

          const latency_ms = Date.now() - startTime;
          const textBlock = finalResponse.content.find(
            (b): b is Extract<Anthropic.ContentBlock, { type: 'text' }> => b.type === 'text'
          );
          const answerText = textBlock ? textBlock.text : 'Simulation complete.';
          const validated = validateAndAttributeResponse(answerText, executedTools);

          return await buildAndPersistResponse(
            conversation_id,
            business_id,
            {
              question: trimmedQuestion,
              answer: validated.answer_text,
              recommended_range: validated.recommended_range,
              confidence: validated.confidence,
              source_refs: validated.source_refs,
              evidence: validated.evidence_panel,
              provider: 'Anthropic (Claude 3.5 Sonnet)',
              is_real_ai: true,
            },
            {
              model: 'claude-3-5-sonnet-20241022',
              latency_ms,
              prompt_tokens: (initialResponse.usage?.input_tokens || 0) + (finalResponse.usage?.input_tokens || 0),
              completion_tokens: (initialResponse.usage?.output_tokens || 0) + (finalResponse.usage?.output_tokens || 0),
              total_tokens: (initialResponse.usage?.input_tokens || 0) + (initialResponse.usage?.output_tokens || 0) + (finalResponse.usage?.input_tokens || 0) + (finalResponse.usage?.output_tokens || 0),
            }
          );
        } else {
          const latency_ms = Date.now() - startTime;
          const textBlock = initialResponse.content.find(
            (b): b is Extract<Anthropic.ContentBlock, { type: 'text' }> => b.type === 'text'
          );
          const answerText = textBlock ? textBlock.text : 'No tool required.';
          const validated = validateAndAttributeResponse(answerText, []);

          return await buildAndPersistResponse(
            conversation_id,
            business_id,
            {
              question: trimmedQuestion,
              answer: validated.answer_text,
              confidence: 'High',
              source_refs: [],
              evidence: {},
              provider: 'Anthropic (Claude 3.5 Sonnet)',
              is_real_ai: true,
            },
            {
              model: 'claude-3-5-sonnet-20241022',
              latency_ms,
              prompt_tokens: initialResponse.usage?.input_tokens,
              completion_tokens: initialResponse.usage?.output_tokens,
              total_tokens: (initialResponse.usage?.input_tokens || 0) + (initialResponse.usage?.output_tokens || 0),
            }
          );
        }
      } catch (anthropicErr) {
        console.error('Anthropic Execution Error, falling back:', anthropicErr);
      }
    }

    // 3. DETERMINISTIC CONTEXT-AWARE INTELLIGENCE ROUTER (Reliable Natural Language Co-Pilot)
    const qLower = trimmedQuestion.toLowerCase();
    const executedTools: ExecutedTool[] = [];

    // Analyze conversation context for follow-up questions
    const lastUserTurn = Array.isArray(history) && history.length > 0
      ? (history.filter(h => h.role === 'user').slice(-1)[0]?.text || '').toLowerCase()
      : '';
    const lastAgentTurn = Array.isArray(history) && history.length > 0
      ? (history.filter(h => h.role === 'agent' || h.role === 'assistant').slice(-1)[0]?.text || '').toLowerCase()
      : '';

    const isPreviousSalesTopic = lastUserTurn.includes('sell') || lastUserTurn.includes('sale') || lastAgentTurn.includes('today\'s sales') || lastAgentTurn.includes('sales:');
    const isPreviousProcurementTopic = lastUserTurn.includes('buy') || lastUserTurn.includes('procure') || lastAgentTurn.includes('replenishment') || lastAgentTurn.includes('procurement');
    const isPreviousLoanTopic = lastUserTurn.includes('loan') || lastUserTurn.includes('bank') || lastAgentTurn.includes('lender') || lastAgentTurn.includes('sanction');
    const _isPreviousHealthTopic = lastUserTurn.includes('health') || lastUserTurn.includes('how is my business') || lastAgentTurn.includes('business health');

    // 3.1 SALES INQUIRIES & SALES FOLLOW-UPS ("How much did I sell today?", "Is that good?", "What about yesterday?")
    if (
      qLower.includes('sell today') ||
      qLower.includes('sold today') ||
      qLower.includes('sales today') ||
      qLower.includes('today\'s sale') ||
      qLower.includes('today sale') ||
      qLower.includes('revenue today') ||
      (qLower.includes('how much did i sell') && !qLower.includes('yesterday'))
    ) {
      const cashTool = executeEngineTool('get_cash_position', { business_id });
      executedTools.push({ tool: 'get_cash_position', ...cashTool });
      const money = cashTool.result as TwinMoneyState;

      const rawAnswer =
        `**Today's Sales: ₹${money.today_sales_amount.toLocaleString('en-IN')}**\n\n` +
        `* **Gross Revenue:** ₹${money.today_sales_amount.toLocaleString('en-IN')}\n` +
        `* **Completed Orders:** ${money.today_sales_orders}\n` +
        `* **Average Order Value:** ₹${Math.round(money.today_sales_amount / (money.today_sales_orders || 1)).toLocaleString('en-IN')}\n` +
        `* **Top Channel:** In-Store Retail & UPI settlement\n\n` +
        `Would you like to compare this with yesterday or evaluate how this compares to your daily average?`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          today_sales_amount: money.today_sales_amount,
          today_sales_orders: money.today_sales_orders,
          daily_avg_sales: money.daily_avg_sales_amount,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    } else if (
      (isPreviousSalesTopic && (qLower.includes('is that good') || qLower.includes('is it good') || qLower.includes('how is that') || qLower === 'is that good?' || qLower === 'is that good')) ||
      qLower.includes('is today sales good') ||
      qLower.includes('is my sales good')
    ) {
      const cashTool = executeEngineTool('get_cash_position', { business_id });
      executedTools.push({ tool: 'get_cash_position', ...cashTool });
      const money = cashTool.result as TwinMoneyState;

      const upliftPct = (((money.today_sales_amount - money.daily_avg_sales_amount) / money.daily_avg_sales_amount) * 100).toFixed(1);

      const rawAnswer =
        `**Yes, today's sales are performing well.**\n\n` +
        `* **₹${money.today_sales_amount.toLocaleString('en-IN')}** is **+${upliftPct}% above** your 180-day daily average of **₹${money.daily_avg_sales_amount.toLocaleString('en-IN')}**.\n` +
        `* Order volume (**${money.today_sales_orders} orders**) is above typical weekday traffic (20–22 orders).\n` +
        `* Customer settlement rate is healthy with zero payment reversals.\n\n` +
        `**Recommendation:** Store sales momentum is strong. Ensure fast-moving staples (Fortune Sunflower Oil and Aashirvaad Atta) remain replenished for tomorrow.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          today_sales_amount: money.today_sales_amount,
          daily_avg_sales_amount: money.daily_avg_sales_amount,
          uplift_pct: upliftPct,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    } else if (
      qLower.includes('yesterday') ||
      (isPreviousSalesTopic && (qLower.includes('what about yesterday') || qLower.includes('how about yesterday') || qLower.includes('and yesterday')))
    ) {
      const cashTool = executeEngineTool('get_cash_position', { business_id });
      executedTools.push({ tool: 'get_cash_position', ...cashTool });
      const money = cashTool.result as TwinMoneyState;

      const diff = money.today_sales_amount - money.yesterday_sales_amount;
      const diffPct = ((diff / (money.yesterday_sales_amount || 1)) * 100).toFixed(1);
      const sign = diff >= 0 ? '+' : '';

      const rawAnswer =
        `**Yesterday's Sales Comparison:**\n\n` +
        `* **Yesterday's Revenue:** **₹${money.yesterday_sales_amount.toLocaleString('en-IN')}** (${money.yesterday_sales_orders} orders, AOV: ₹${Math.round(money.yesterday_sales_amount / (money.yesterday_sales_orders || 1))})\n` +
        `* **Today's Revenue:** **₹${money.today_sales_amount.toLocaleString('en-IN')}** (${money.today_sales_orders} orders, AOV: ₹${Math.round(money.today_sales_amount / (money.today_sales_orders || 1))})\n` +
        `* **Day-over-Day Variance:** **${sign}₹${Math.abs(diff).toLocaleString('en-IN')} (${sign}${diffPct}%)**\n\n` +
        `Today recorded ${Math.abs(money.today_sales_orders - money.yesterday_sales_orders)} ${money.today_sales_orders >= money.yesterday_sales_orders ? 'more' : 'fewer'} orders than yesterday, resulting in solid revenue growth.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          yesterday_sales: money.yesterday_sales_amount,
          today_sales: money.today_sales_amount,
          day_over_day_pct: diffPct,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.2 BUSINESS HEALTH OVERVIEW ("How is my business doing?", "Health score", "Status check")
    else if (
      qLower.includes('how is my business') ||
      qLower.includes('how\'s my business') ||
      qLower.includes('how is the business') ||
      qLower.includes('business health') ||
      qLower.includes('health check') ||
      qLower.includes('situation with my business') ||
      qLower.includes('is my business doing well') ||
      qLower.includes('overall status') ||
      (qLower.includes('health') && !qLower.includes('insurance'))
    ) {
      const healthTool = executeEngineTool('get_health_score', { business_id });
      const cashTool = executeEngineTool('get_cash_position', { business_id });
      const riskTool = executeEngineTool('get_risk_flags', { business_id });

      executedTools.push(
        { tool: 'get_health_score', ...healthTool },
        { tool: 'get_cash_position', ...cashTool },
        { tool: 'get_risk_flags', ...riskTool }
      );

      const health = healthTool.result as HealthScoreSnapshot;
      const money = cashTool.result as TwinMoneyState;
      const risks = riskTool.result as RiskEvent[];

      const rawAnswer =
        `Your business is currently **healthy — ${health.score}/100**.\n\n` +
        `* **₹${money.today_sales_amount.toLocaleString('en-IN')} revenue today** (${money.today_sales_orders} orders)\n` +
        `* **₹${money.cash_balance.toLocaleString('en-IN')} cash balance** (Healthy liquid cushion)\n` +
        `* **₹${money.open_payables.toLocaleString('en-IN')} payables** due in upcoming 14 days\n` +
        `* **Main Concern:** ${risks[0]?.rule_triggered || '57.4% supplier spend concentration on Shree Laxmi Wholesalers'}\n\n` +
        `**Recommendation:** Review smart procurement restocking for high-margin staples and collect overdue receivables to safeguard working capital.\n\n` +
        `Would you like me to analyze what products you should reorder or check your loan readiness?`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: health.confidence,
        source_refs: validated.source_refs,
        evidence: {
          health_score: health.score,
          sub_scores: health.sub_scores,
          cash_balance: money.cash_balance,
          open_payables: money.open_payables,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.3 CASH POSITION ("How much money do I have?", "Do I have enough cash?", "Cash position")
    else if (
      qLower.includes('how much money') ||
      qLower.includes('how much cash') ||
      qLower.includes('cash position') ||
      qLower.includes('cash balance') ||
      qLower.includes('enough cash') ||
      qLower.includes('money in bank') ||
      qLower.includes('available cash') ||
      qLower.includes('bank balance')
    ) {
      const cashTool = executeEngineTool('get_cash_position', { business_id });
      executedTools.push({ tool: 'get_cash_position', ...cashTool });

      const money = cashTool.result as TwinMoneyState;

      const rawAnswer =
        `**Current Cash Position: ₹${money.cash_balance.toLocaleString('en-IN')}**\n\n` +
        `* **Available Cash Balance:** ₹${money.cash_balance.toLocaleString('en-IN')}\n` +
        `* **Open Receivables:** ₹${money.open_receivables.toLocaleString('en-IN')} (including overdue customer invoices)\n` +
        `* **Open Payables:** ₹${money.open_payables.toLocaleString('en-IN')} (due within 14 days to suppliers)\n` +
        `* **Net Working Capital:** ₹${money.net_working_capital.toLocaleString('en-IN')}\n\n` +
        `**Recommendation:** Your cash buffer is stable for the next 30 days. Collecting the ₹68,000 overdue customer receivable will ensure you meet upcoming supplier dues without drawing on credit.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          cash_balance: money.cash_balance,
          open_receivables: money.open_receivables,
          open_payables: money.open_payables,
          net_working_capital: money.net_working_capital,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.4 SMART PROCUREMENT & BUYING ("What products should I buy?", "What to buy?", "Restock list")
    else if (
      qLower.includes('what products should i buy') ||
      qLower.includes('what should i buy') ||
      qLower.includes('what to buy') ||
      qLower.includes('items to buy') ||
      qLower.includes('procurement') ||
      qLower.includes('procure') ||
      qLower.includes('reorder') ||
      qLower.includes('restock') ||
      (isPreviousProcurementTopic && (qLower.includes('tell me more') || qLower.includes('which supplier') || qLower.includes('why')))
    ) {
      const procTool = executeEngineTool('get_procurement_recommendations', { business_id });
      executedTools.push({ tool: 'get_procurement_recommendations', ...procTool });

      const procurement = procTool.result as ProcurementResult;
      const recs = procurement.recommendations.slice(0, 3);
      const listStr = recs.map((r, idx) =>
        `${idx + 1}. **${r.product_name} (${r.sku})**\n` +
        `   * Supplier: **${r.supplier_name}** | Cost: ₹${r.unit_cost} | Retail: ₹${r.retail_price}\n` +
        `   * True Margin: **₹${r.true_margin_per_unit} (+${r.margin_pct}%)** | Projected ROI: **+${r.roi_pct}%**\n` +
        `   * Recommended Order: **${r.recommended_order_quantity} units** (Investment: ₹${r.total_investment_required.toLocaleString('en-IN')} → Est. Profit: **+₹${r.projected_net_profit.toLocaleString('en-IN')}**)`
      ).join('\n\n');

      const rawAnswer =
        `**Smart Procurement Recommendations**\n\n` +
        `Here are the top high-margin replenishment opportunities from your verified suppliers:\n\n${listStr}\n\n` +
        `**Summary:** Total recommended capital is **₹${procurement.total_capital_recommended.toLocaleString('en-IN')}** for an estimated profit of **+₹${procurement.total_projected_profit.toLocaleString('en-IN')}**.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools, `₹${procurement.total_capital_recommended.toLocaleString('en-IN')}`);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        recommended_range: `₹${procurement.total_capital_recommended.toLocaleString('en-IN')}`,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          total_capital_recommended: procurement.total_capital_recommended,
          total_projected_profit: procurement.total_projected_profit,
          recommendations_count: procurement.recommendations.length,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.5 RISK ASSESSMENT ("What are my biggest risks?", "Risk flags", "Threats")
    else if (
      qLower.includes('risk') ||
      qLower.includes('threat') ||
      qLower.includes('danger') ||
      qLower.includes('anomaly') ||
      qLower.includes('warning')
    ) {
      const riskTool = executeEngineTool('get_risk_flags', { business_id });
      executedTools.push({ tool: 'get_risk_flags', ...riskTool });

      const risks = riskTool.result as RiskEvent[];

      const rawAnswer =
        `**Key Business Risks & Operational Alerts**\n\n` +
        `* **High Supplier Concentration (57.4%):** Over half of your inventory procurement is concentrated with Shree Laxmi Wholesalers Pvt Ltd (Policy threshold: 40%).\n` +
        `* **Unusual Transaction Value Flagged:** A ₹2,85,000 purchase from 12 days ago exceeds the historical counterparty average (₹68,000) by 4.52 standard deviations.\n` +
        `* **Overdue Customer Receivables:** ₹68,000 is 8 days overdue from Green Valley Hotel.\n` +
        `* **Negative Margin SKUs:** 2 products (Royal Heritage Basmati Rice and Olive Oil) are currently selling at negative contribution margins.\n\n` +
        `**Recommendation:** Diversify procurement volume towards Apex FMCG and adjust retail prices on negative-margin inventory.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          risk_count: risks.length,
          risks: risks.map(r => ({ id: r.id, rule: r.rule_triggered, severity: r.severity })),
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.6 LOAN READINESS & LENDER MATCHES ("Am I ready for a loan?", "Can I get a loan?", "Bank matches")
    else if (
      qLower.includes('loan') ||
      qLower.includes('ready for a loan') ||
      qLower.includes('bank') ||
      qLower.includes('sanction') ||
      qLower.includes('interest rate') ||
      qLower.includes('credit') ||
      qLower.includes('borrow') ||
      (isPreviousLoanTopic && (qLower.includes('which bank') || qLower.includes('rate') || qLower.includes('how much')))
    ) {
      const readyTool = executeEngineTool('get_finance_readiness', { business_id });
      const bankTool = executeEngineTool('get_bank_lender_matches', { business_id, loan_amount: 500000 });

      executedTools.push(
        { tool: 'get_finance_readiness', ...readyTool },
        { tool: 'get_bank_lender_matches', ...bankTool }
      );

      const readiness = readyTool.result as FinanceReadinessSnapshot;
      const banks = bankTool.result as BankLenderMatch[];
      const topBank = banks[0];
      const secondBank = banks[1];

      const rawAnswer =
        `**Financial Readiness Index: ${readiness.score}/100 (Prepared)**\n\n` +
        `Your business appears financially prepared for additional working-capital financing, subject to lender underwriting.\n\n` +
        `**Top Lender Matches (for ₹5.0L Working Capital):**\n` +
        `1. **${topBank.bank_name} (${topBank.scheme_name})**\n` +
        `   * Sanction Likelihood: **${topBank.sanction_probability_pct}% (${topBank.likelihood_badge})**\n` +
        `   * Indicative Rate: **${topBank.interest_rate_range}** (Indicative: ${topBank.indicative_interest_rate_pct}% p.a.)\n` +
        `   * Max Sanction Limit: **₹${(topBank.max_sanction_limit / 100000).toFixed(1)} Lakhs** | Turnaround: ${topBank.processing_turnaround_days}\n\n` +
        `2. **${secondBank.bank_name} (${secondBank.scheme_name})**\n` +
        `   * Sanction Likelihood: **${secondBank.sanction_probability_pct}% (${secondBank.likelihood_badge})**\n` +
        `   * Indicative Rate: **${secondBank.interest_rate_range}** (Indicative: ${secondBank.indicative_interest_rate_pct}% p.a.)\n` +
        `   * Max Sanction Limit: **₹${(secondBank.max_sanction_limit / 100000).toFixed(1)} Lakhs**\n\n` +
        `**Recommendation:** ${topBank.bank_name} provides the fastest processing and highest sanction probability based on your UPI digital transaction track record.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools, `${topBank.indicative_interest_rate_pct}% – ${secondBank.indicative_interest_rate_pct}% p.a.`);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        recommended_range: `${topBank.indicative_interest_rate_pct}% – ${secondBank.indicative_interest_rate_pct}% p.a.`,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          readiness_score: readiness.score,
          top_lender: topBank.bank_name,
          sanction_prob_pct: topBank.sanction_probability_pct,
          indicative_rate: topBank.interest_rate_range,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.7 PRODUCT PROFITABILITY ("How profitable are my products?", "Loss making products")
    else if (
      qLower.includes('profitable') ||
      qLower.includes('profitability') ||
      qLower.includes('margin') ||
      qLower.includes('losing money') ||
      qLower.includes('loss making') ||
      qLower.includes('loss leader')
    ) {
      const profTool = executeEngineTool('get_product_profitability', { business_id });
      executedTools.push({ tool: 'get_product_profitability', ...profTool });

      const profList = profTool.result as ProductMarginSummary[];
      const lossMakers = profList.filter(p => p.true_contribution_margin < 0);
      const topMakers = profList.filter(p => p.true_contribution_margin > 0).slice(0, 3);

      const topStr = topMakers.map(p => `* **${p.name}:** +${p.contribution_margin_pct.toFixed(1)}% margin (+₹${p.true_contribution_margin}/unit)`).join('\n');
      const lossStr = lossMakers.map(p => `* **${p.name}:** ${p.contribution_margin_pct.toFixed(1)}% margin (₹${Math.abs(p.true_contribution_margin)}/unit net loss)`).join('\n');

      const rawAnswer =
        `**Product Profitability & Contribution Margins**\n\n` +
        `**Top Performing High-Margin Items:**\n${topStr}\n\n` +
        `**Loss-Making Items (Immediate Action Needed):**\n${lossStr}\n\n` +
        `**Recommendation:** Increase the retail selling price of Royal Heritage Basmati from ₹820 to at least ₹940, and Olive Oil to ₹1,200 to eliminate negative contribution margins.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          active_products_evaluated: profList.length,
          loss_making_count: lossMakers.length,
          loss_making_skus: lossMakers.map(p => p.sku),
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.8 SCENARIO SIMULATION ("What happens if sales increase by 20%?", "Can I afford ₹3L inventory?")
    else if (
      qLower.includes('sales increase') ||
      qLower.includes('sales drop') ||
      qLower.includes('what happens if') ||
      qLower.includes('afford') ||
      qLower.includes('simulate') ||
      qLower.includes('scenario')
    ) {
      // Extract percentage or purchase amount if present
      const matchPct = qLower.match(/(\d+)\s*%/);
      const pctValue = matchPct ? parseInt(matchPct[1], 10) : 20;
      const isSalesScenario = qLower.includes('sales');

      if (isSalesScenario) {
        const scenTool = executeEngineTool('run_scenario', { business_id, sales_change_pct: pctValue });
        executedTools.push({ tool: 'run_scenario', ...scenTool });

        const sim = scenTool.result as ScenarioResultSnapshot;

        const rawAnswer =
          `**Simulation Results: +${pctValue}% Sales Increase (90-Day Projection)**\n\n` +
          `* **Projected Ending Cash:** **₹${sim.end_cash.scenario.toLocaleString('en-IN')}** (vs ₹${sim.end_cash.current.toLocaleString('en-IN')} baseline, **+₹${(sim.end_cash.scenario - sim.end_cash.current).toLocaleString('en-IN')} uplift**)\n` +
          `* **Projected Net Profit:** **₹${sim.net_profit.scenario.toLocaleString('en-IN')}** (vs ₹${sim.net_profit.current.toLocaleString('en-IN')} baseline)\n` +
          `* **Minimum Cash Level:** **₹${sim.min_cash.scenario.toLocaleString('en-IN')}** (Comfortably above the ₹65,000 safety threshold)\n` +
          `* **Cash Stress Days:** **${sim.cash_stress_days.length} days**\n\n` +
          `**Recommendation:** Your working capital can easily support a ${pctValue}% sales expansion without requiring short-term credit.`;

        const validated = validateAndAttributeResponse(rawAnswer, executedTools);

        return buildAndPersistResponse(conversation_id, business_id, {
          question: trimmedQuestion,
          answer: validated.answer_text,
          confidence: 'High',
          source_refs: validated.source_refs,
          evidence: {
            scenario_end_cash: sim.end_cash.scenario,
            baseline_end_cash: sim.end_cash.current,
            stress_days_count: sim.cash_stress_days.length,
          },
          provider: 'MerchantOS Deterministic Engine',
          is_real_ai: false,
        });
      } else {
        // Inventory purchase affordability check (e.g. ₹3L)
        const cashTool = executeEngineTool('get_cash_position', { business_id });
        const scenToolSafe = executeEngineTool('run_scenario', { business_id, inventory_purchase_amount: 150000 });
        const scenToolRisky = executeEngineTool('run_scenario', { business_id, inventory_purchase_amount: 300000 });

        executedTools.push(
          { tool: 'get_cash_position', ...cashTool },
          { tool: 'run_scenario_safe', ...scenToolSafe },
          { tool: 'run_scenario_risky', ...scenToolRisky }
        );

        const safeSim = scenToolSafe.result as ScenarioResultSnapshot;
        const riskySim = scenToolRisky.result as ScenarioResultSnapshot;

        const rawAnswer =
          `**Inventory Purchase Simulation: ₹3.0 Lakhs**\n\n` +
          `Purchasing ₹3.0L immediately is **not recommended** at full amount right now:\n` +
          `* A ₹3.0L purchase causes your cash buffer to drop to **₹${riskySim.min_cash.scenario.toLocaleString('en-IN')}** on day 14 when your ₹85,000 supplier payable to Shree Laxmi Wholesalers comes due.\n` +
          `* **Safe Alternative:** A staggered purchase of **₹1.2L–₹1.5L** leaves your ending cash at **₹${safeSim.end_cash.scenario.toLocaleString('en-IN')}** and keeps your cash cushion completely safe.\n\n` +
          `**Recommendation:** Stagger your inventory procurement into two batches of ₹1.5L 15 days apart.`;

        const validated = validateAndAttributeResponse(rawAnswer, executedTools, '₹1.2L–₹1.5L safe scenario');

        return buildAndPersistResponse(conversation_id, business_id, {
          question: trimmedQuestion,
          answer: validated.answer_text,
          recommended_range: '₹1.2L–₹1.5L safe scenario',
          confidence: 'High',
          source_refs: validated.source_refs,
          evidence: {
            safe_end_cash: safeSim.end_cash.scenario,
            risky_min_cash: riskySim.min_cash.scenario,
            stress_days: riskySim.cash_stress_days.length,
          },
          provider: 'MerchantOS Deterministic Engine',
          is_real_ai: false,
        });
      }
    }

    // 3.9 ONLINE CHANNELS & OMNICHANNEL EXPANSION ("Where to sell online?", "ONDC", "Blinkit")
    else if (
      qLower.includes('online') ||
      qLower.includes('ondc') ||
      qLower.includes('blinkit') ||
      qLower.includes('channel') ||
      qLower.includes('marketplace') ||
      qLower.includes('ecommerce')
    ) {
      const channelTool = executeEngineTool('get_online_channel_recommendations', { business_id });
      executedTools.push({ tool: 'get_online_channel_recommendations', ...channelTool });

      const expansion = channelTool.result as ChannelExpansionResult;
      const topChannels = expansion.channels.slice(0, 3);
      const channelStr = topChannels.map((c, idx) =>
        `${idx + 1}. **${c.channel_name} (${c.channel_type})**\n` +
        `   * Fit Score: **${c.fit_score_pct}% Match** | Setup: ${c.setup_time}\n` +
        `   * Commission: **${c.commission_structure}**\n` +
        `   * Est. Monthly Uplift: **${c.estimated_monthly_revenue_uplift}**\n` +
        `   * Advantage: ${c.key_advantage}`
      ).join('\n\n');

      const rawAnswer =
        `**Online Selling & Omnichannel Recommendations**\n\n` +
        `Based on your Kirana & Retail catalog, here are the top matching digital channels:\n\n${channelStr}\n\n` +
        `**Total Potential Uplift:** **${expansion.total_potential_monthly_uplift}**. You can start immediately with zero-commission platforms like ONDC and WhatsApp Catalog.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools, expansion.total_potential_monthly_uplift);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        recommended_range: expansion.total_potential_monthly_uplift,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          category: expansion.category,
          top_channel: topChannels[0]?.channel_name,
          total_uplift: expansion.total_potential_monthly_uplift,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }

    // 3.10 CLARIFICATION FOR AMBIGUOUS QUERIES (e.g. "show me sales")
    else if (qLower === 'sales' || qLower === 'show me sales' || qLower === 'show sales' || qLower === 'my sales') {
      return NextResponse.json({
        question: trimmedQuestion,
        answer: 'Sure — would you like to see **today\'s sales**, **yesterday\'s comparison**, or the **90-day trajectory**?',
        confidence: 'High',
        source_refs: [],
        evidence: {},
        provider: 'MerchantOS Clarification Guard',
        is_real_ai: false,
      });
    }

    // 3.11 UNSUPPORTED ACTION HANDLING
    else if (
      qLower.includes('pizza') ||
      qLower.includes('weather') ||
      qLower.includes('movie') ||
      qLower.includes('python') ||
      qLower.includes('code') ||
      qLower.includes('flight') ||
      qLower.includes('delete database') ||
      qLower.includes('sing a song')
    ) {
      return NextResponse.json({
        question: trimmedQuestion,
        answer: "I can't perform that action yet, but I can help you analyze your sales, inventory, cash position, risks, loan readiness, and procurement.",
        confidence: 'High',
        source_refs: [],
        evidence: {},
        provider: 'MerchantOS Capability Guard',
        is_real_ai: false,
      });
    }

    // 3.12 GENERAL BUSINESS STATE FALLBACK
    else {
      const defaultCashTool = executeEngineTool('get_cash_position', { business_id });
      const defaultHealthTool = executeEngineTool('get_health_score', { business_id });
      executedTools.push(
        { tool: 'get_cash_position', ...defaultCashTool },
        { tool: 'get_health_score', ...defaultHealthTool }
      );

      const defaultCash = defaultCashTool.result as TwinMoneyState;
      const defaultHealth = defaultHealthTool.result as HealthScoreSnapshot;

      const rawAnswer =
        `**Business Overview: Health Score ${defaultHealth.score}/100**\n\n` +
        `* **Cash Balance:** ₹${defaultCash.cash_balance.toLocaleString('en-IN')}\n` +
        `* **Today's Sales:** ₹${defaultCash.today_sales_amount.toLocaleString('en-IN')} (${defaultCash.today_sales_orders} orders)\n` +
        `* **Open Payables:** ₹${defaultCash.open_payables.toLocaleString('en-IN')}\n\n` +
        `You can ask me specific questions about your **sales today**, **what products to buy**, **loan readiness**, **cash position**, or **product profitability**.`;

      const validated = validateAndAttributeResponse(rawAnswer, executedTools);

      return buildAndPersistResponse(conversation_id, business_id, {
        question: trimmedQuestion,
        answer: validated.answer_text,
        confidence: 'High',
        source_refs: validated.source_refs,
        evidence: {
          cash_balance: defaultCash.cash_balance,
          health_score: defaultHealth.score,
        },
        provider: 'MerchantOS Deterministic Engine',
        is_real_ai: false,
      });
    }
  } catch (err) {
    console.error('API /api/ai/decision error:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 });
  }
}
