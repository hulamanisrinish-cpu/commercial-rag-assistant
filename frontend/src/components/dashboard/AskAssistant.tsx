import { useAutoAnimate } from '@formkit/auto-animate/react';
import {
  AlertTriangle, CheckCircle2, Info, Loader2, RotateCcw, Send, ShieldAlert, ShieldCheck, Sparkles, User,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAppStatus } from '../../lib/app-context';
import { api } from '../../lib/api';
import { demoQuery } from '../../lib/demo';
import { pushRecentQuery } from '../../lib/recent';
import type { ChatMessage, CompanySize, Industry, QueryFilters, QueryResponse, RetrievalMode, SpendCategory } from '../../lib/types';
import { cn, prefersReducedMotion, sleep, titleCase } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Button, buttonVariants } from '../ui/Button';
import { PeepTile } from '../ui/OpenPeeps';
import { useToast } from '../ui/Toast';
import { CitationChips } from './CitationChips';
import { PageHeader } from './PageHeader';

const INDUSTRIES: Industry[] = ['logistics', 'retail', 'saas', 'manufacturing', 'healthcare', 'hospitality'];
const SPENDS: SpendCategory[] = ['fuel', 'travel', 'software', 'inventory', 'advertising'];
const SIZES: CompanySize[] = ['micro', 'small', 'mid', 'enterprise'];
const MODES: { id: RetrievalMode; label: string; hint: string }[] = [
  { id: 'dense', label: 'Dense', hint: 'FAISS only' },
  { id: 'hybrid', label: 'Hybrid', hint: 'FAISS + BM25, RRF' },
  { id: 'hybrid_rerank', label: 'Rerank', hint: 'Hybrid + rerank: RRF then cross-encoder' },
];
const EMPTY_FILTERS: QueryFilters = { industry: '', spend_category: '', company_size: '', offer_type: '' };

const SAMPLES: { label: string; question: string; filters?: QueryFilters; mode?: RetrievalMode }[] = [
  {
    label: 'Logistics fuel offer',
    question: 'Which offer fits a small logistics company that spends heavily on fuel?',
    filters: { industry: 'logistics', spend_category: 'fuel', company_size: 'small', offer_type: '' },
    mode: 'hybrid_rerank',
  },
  { label: 'Fuel protection benefit', question: 'What does fuel purchase protection cover and what is the maximum per claim?' },
  { label: 'Campaign KPI', question: 'What is the primary KPI for the Fuel the Fleet Q1 campaign?' },
  { label: 'Guardrail check', question: 'What is the current annual fee for the American Express Platinum Card?' },
];

function cleanFilters(filters: QueryFilters): QueryFilters {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => Boolean(value))) as QueryFilters;
}

function confidenceTone(label: string): 'emerald' | 'cyan' | 'amber' | 'neutral' {
  if (label === 'high') return 'emerald';
  if (label === 'medium') return 'cyan';
  if (label === 'low') return 'amber';
  return 'neutral';
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1.5 py-1" role="status" aria-label="Assistant is retrieving evidence">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300" style={{ animationDelay: `${i * 0.14}s` }} aria-hidden="true" />
      ))}
      <span className="ml-1 font-mono text-[12.5px] text-muted">retrieving + checking citations</span>
    </span>
  );
}

function AssistantBody({ message, reveal }: { message: ChatMessage; reveal: { id: string; shown: number } | null }) {
  const response = message.response;
  if (message.pending || !response) return <TypingDots />;
  const shown = reveal && reveal.id === message.id ? message.content.slice(0, reveal.shown) : message.content;
  const typing = reveal?.id === message.id;
  const guardrail = response.guardrail.triggered;
  const confidence = response.confidence;

  return (
    <div className="space-y-3">
      {guardrail ? (
        <div className="inline-flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-warning">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Guardrail refusal
        </div>
      ) : null}
      <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-text">
        {shown}
        {typing ? <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-cyan-300" aria-hidden="true" /> : null}
      </p>

      {guardrail ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3.5 py-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[13.5px] font-medium text-warning">No evidence was used to answer this request.</p>
            <p className="mt-0.5 break-words font-mono text-[12.5px] text-warning/70">reason: {response.guardrail.reason ?? 'unknown'} · category: {response.guardrail.category ?? 'guardrail'}</p>
          </div>
        </div>
      ) : null}

      {response.citations.length > 0 ? <CitationChips citations={response.citations} /> : null}

      {!guardrail ? (
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Evidence confidence</span>
            <Badge tone={confidenceTone(confidence.label)} dot>{confidence.label} · {confidence.score.toFixed(2)}</Badge>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]" role="img" aria-label={`Evidence confidence ${Math.round(confidence.score * 100)} percent`}>
            <div className="h-full rounded-full bg-gradient-to-r from-electric via-cyan-400 to-success transition-[width] duration-700" style={{ width: `${Math.max(3, Math.min(100, confidence.score * 100))}%` }} />
          </div>
          <p className="mt-2 text-[13.5px] leading-snug text-muted">{confidence.reason}</p>
        </div>
      ) : null}

      {response.eligibility_checks.length > 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
          <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.14em] text-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" /> Eligibility guidance
          </p>
          <ul className="space-y-2.5">
            {response.eligibility_checks.map((check) => (
              <li key={check.doc_id} className="text-[13.5px] leading-relaxed">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-text">{check.title}</span>
                  <Badge tone={check.status === 'meets_guidance' ? 'emerald' : 'amber'}>{check.status === 'meets_guidance' ? 'Meets guidance' : 'Review'}</Badge>
                  <span className="font-mono text-[12.5px] text-muted">{check.doc_id}</span>
                </div>
                <p className="mt-1 text-muted">{check.notes.join(' ')}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12.5px] text-muted">
        <span>{response.retrieval.mode ?? 'guardrail'} · {response.retrieval.returned} chunks · {response.retrieval.reranked ? 'reranked' : 'score fusion'}</span>
        <span>{response.latency_ms.toFixed(0)} ms</span>
        {message.demo ? <Badge tone="amber" className="px-2 py-0.5 text-[13.5px]">demo sample</Badge> : <span>via {response.provider}</span>}
        <span>eligibility is guidance, not approval</span>
      </div>
    </div>
  );
}

export function AskAssistant() {
  const { demo } = useAppStatus();
  const toast = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<QueryFilters>(EMPTY_FILTERS);
  const [mode, setMode] = useState<RetrievalMode>('hybrid_rerank');
  const [reveal, setReveal] = useState<{ id: string; shown: number } | null>(null);
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: 'ease-out' });
  const endRef = useRef<HTMLDivElement>(null);

  const finishReveal = () => setReveal(null);

  useEffect(() => {
    if (!reveal) return;
    const target = messages.find((message) => message.id === reveal.id);
    if (!target) { setReveal(null); return; }
    const full = target.content;
    const timer = window.setInterval(() => {
      setReveal((prev) => {
        if (!prev) return null;
        const next = Math.min(full.length, prev.shown + 5);
        return next >= full.length ? null : { ...prev, shown: next };
      });
    }, 15);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  }, [messages.length, reveal?.shown, loading]);

  async function ask(text: string, overrideFilters?: QueryFilters, overrideMode?: RetrievalMode) {
    const question = text.trim();
    if (!question || loading) return;
    const activeFilters = overrideFilters ?? filters;
    const activeMode = overrideMode ?? mode;
    if (overrideFilters) setFilters(overrideFilters);
    if (overrideMode) setMode(overrideMode);

    const userId = `u-${Date.now()}`;
    const pendingId = `a-${Date.now() + 1}`;
    setMessages((prev) => [
      ...prev,
      { id: userId, role: 'user', content: question },
      { id: pendingId, role: 'assistant', content: '', pending: true },
    ]);
    setInput('');
    setReveal(null);
    setLoading(true);

    let response: QueryResponse;
    let usedDemo = demo;
    try {
      if (demo) {
        await sleep(420);
        response = demoQuery(question, activeFilters as Record<string, string | undefined>);
      } else {
        response = await api.query({ question, top_k: 5, filters: cleanFilters(activeFilters), mode: activeMode });
      }
    } catch (error) {
      toast({ title: 'Backend query failed', description: `${(error as Error).message} Showing a labelled demo answer instead.`, variant: 'error' });
      await sleep(320);
      response = demoQuery(question, activeFilters as Record<string, string | undefined>);
      usedDemo = true;
    }

    setMessages((prev) => prev.map((message) => message.id === pendingId
      ? { ...message, content: response.answer, response, pending: false, demo: usedDemo }
      : message));
    setLoading(false);
    pushRecentQuery({
      question,
      topDoc: response.citations[0]?.doc_id ?? null,
      latencyMs: response.latency_ms,
      confidence: response.confidence.label,
      guardrail: response.guardrail.triggered,
      citations: response.citations.length,
    });
    if (!prefersReducedMotion() && response.answer.length > 24) {
      setReveal({ id: pendingId, shown: 0 });
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(input);
  }

  function clearChat() {
    setMessages([]);
    setReveal(null);
    setLoading(false);
    setInput('');
  }

  function applySample(sample: typeof SAMPLES[number]) {
    if (loading) return;
    void ask(sample.question, sample.filters ?? EMPTY_FILTERS, sample.mode ?? mode);
  }

  const hasMessages = messages.length > 0;

  return (
    <div>
      <PageHeader
        eyebrow="Ask Assistant"
        title="Grounded answers, with citations you can open."
        description="Ask about offers, benefits, eligibility rules or campaign briefs. Every factual sentence cites a retrieved synthetic document. Weak evidence and out-of-scope requests are refused."
        actions={(
          <Button variant="secondary" size="sm" onClick={clearChat} disabled={!hasMessages && !loading}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Clear chat
          </Button>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <section aria-label="Chat" className="glass flex min-h-[560px] flex-col overflow-hidden xl:min-h-[680px]" aria-busy={loading}>
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan-400 text-white shadow-glow-cyan"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <p className="text-[13.5px] font-semibold text-white">Commercial copilot</p>
                <p className="font-mono text-[12.5px] text-muted">{demo ? 'demo mode · bundled sample answers' : 'live API · offline extractive composer'}</p>
              </div>
            </div>
            <Badge tone={demo ? 'amber' : 'emerald'} dot>{demo ? 'Demo' : 'Live'}</Badge>
          </div>

          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
            {!hasMessages ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center px-2 text-center">
                <PeepTile name="empty" size="lg" className="mb-5" />
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-white">Ask the synthetic commercial corpus</h3>
                <p className="mt-2 max-w-md text-[14px] leading-relaxed text-muted">
                  Try a targeting question, a benefit question, or a real-brand question to see the guardrail refuse. Answers are extractive: no offer term is invented.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SAMPLES.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => applySample(sample)}
                      disabled={loading}
                      className="focus-ring rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[13.5px] text-text transition hover:border-cyan-400/35 hover:bg-cyan-400/[0.08] hover:text-white disabled:opacity-50"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {messages.map((message) => {
              const isUser = message.role === 'user';
              const guardrail = Boolean(message.response?.guardrail.triggered);
              return (
                <div key={message.id} className={cn('flex gap-2.5 sm:gap-3', isUser ? 'justify-end' : 'justify-start')}>
                  {!isUser ? (
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-gradient-to-br from-blue-500/20 to-cyan-400/10 text-cyan-200" aria-hidden="true">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  ) : null}
                  <div className={cn(
                    'max-w-[90%] rounded-2xl border px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:max-w-[84%] sm:px-5',
                    isUser ? 'rounded-br-md border-blue-400/20 bg-blue-500/[0.14] text-text' : 'rounded-bl-md border-white/[0.09] bg-white/[0.04]',
                    !isUser && guardrail && 'border-amber-400/25 bg-amber-400/[0.05]',
                  )}>
                    {isUser ? (
                      <>
                        <p className="whitespace-pre-wrap text-[14px] leading-relaxed">{message.content}</p>
                        <p className="mt-2 flex items-center justify-end gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-blue-200/50"><User className="h-3 w-3" aria-hidden="true" /> You</p>
                      </>
                    ) : (
                      <AssistantBody message={message} reveal={reveal} />
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          <form onSubmit={onSubmit} className="border-t border-white/[0.07] bg-ink-0/40 p-3 sm:p-4">
            <div className="flex items-center gap-2">
              <label htmlFor="assistant-question" className="sr-only">Ask a question about the synthetic commercial corpus</label>
              <input
                id="assistant-question"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about an offer, benefit, eligibility rule or campaign…"
                className="glass-input h-12 flex-1 rounded-xl"
                autoComplete="off"
                maxLength={800}
                disabled={loading}
              />
              <Button type="submit" size="md" className="h-12 px-4 sm:px-5" disabled={loading || !input.trim()} aria-label="Send question">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
                <span className="hidden sm:inline">{loading ? 'Thinking' : 'Send'}</span>
              </Button>
            </div>
            <p className="mt-2 flex flex-wrap items-center justify-between gap-1 font-mono text-[12.5px] text-muted">
              <span>Enter to send · answers cite retrieved chunks as [doc_id]</span>
              <span>synthetic data · no real issuer terms</span>
            </p>
          </form>
        </section>

        <aside className="order-first space-y-4 xl:order-last">
          <section className="glass p-4 sm:p-5" aria-labelledby="retrieval-settings-title">
            <h3 id="retrieval-settings-title" className="flex items-center gap-2 text-[14px] font-semibold text-white">
              <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" /> Retrieval settings
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">Mode and metadata filters apply to the next question you send.</p>

            <div className="mt-4">
              <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Mode</p>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Retrieval mode">
                {MODES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={mode === item.id}
                    title={item.hint}
                    onClick={() => setMode(item.id)}
                    className={cn(
                      'focus-ring whitespace-nowrap rounded-lg px-1.5 py-2 text-[13.5px] font-medium transition-colors',
                      mode === item.id ? 'border border-cyan-400/25 bg-cyan-400/10 text-cyan-100' : 'border border-transparent text-muted hover:text-white',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 font-mono text-[12.5px] text-muted">{MODES.find((item) => item.id === mode)?.hint}</p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Industry</span>
                <select className="glass-input py-2" value={filters.industry ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, industry: event.target.value as Industry | '' }))}>
                  <option value="">Any</option>
                  {INDUSTRIES.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Spend category</span>
                <select className="glass-input py-2" value={filters.spend_category ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, spend_category: event.target.value as SpendCategory | '' }))}>
                  <option value="">Any</option>
                  {SPENDS.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Company size</span>
                <select className="glass-input py-2" value={filters.company_size ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, company_size: event.target.value as CompanySize | '' }))}>
                  <option value="">Any</option>
                  {SIZES.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Offer type</span>
                <select className="glass-input py-2" value={filters.offer_type ?? ''} onChange={(event) => setFilters((prev) => ({ ...prev, offer_type: event.target.value as SpendCategory | '' }))}>
                  <option value="">Any</option>
                  {SPENDS.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
                </select>
              </label>
            </div>
            <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="focus-ring mt-3 rounded-lg text-[13.5px] font-medium text-muted transition hover:text-white">
              Reset filters
            </button>
          </section>

          <section className="glass p-4 sm:p-5" aria-labelledby="guardrails-title">
            <h3 id="guardrails-title" className="flex items-center gap-2 text-[14px] font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" /> Guardrails in this chat
            </h3>
            <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-muted">
              <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" aria-hidden="true" />Scope check runs before retrieval.</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" aria-hidden="true" />Weak evidence triggers refusal, not a guess.</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" aria-hidden="true" />Only cited sentences survive validation.</li>
            </ul>
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-[13.5px] leading-relaxed text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              Offline mode is extractive, so a sentence with a wrong or missing citation cannot reach the answer.
            </p>
          </section>

          <section className="glass p-4 sm:p-5" aria-labelledby="try-title">
            <h3 id="try-title" className="text-[14px] font-semibold text-white">Try a question</h3>
            <div className="mt-3 space-y-2">
              {SAMPLES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  disabled={loading}
                  onClick={() => applySample(sample)}
                  className="focus-ring group flex w-full items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/[0.06] disabled:opacity-50"
                >
                  {sample.label === 'Guardrail check'
                    ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                    : <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />}
                  <span className="min-w-0">
                    <span className="block font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{sample.label}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-snug text-text group-hover:text-white">{sample.question}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <a href="/dashboard/corpus" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'w-full')}>
            Browse the corpus <span className="font-mono text-[12.5px] text-muted">/dashboard/corpus</span>
          </a>
        </aside>
      </div>
    </div>
  );
}
