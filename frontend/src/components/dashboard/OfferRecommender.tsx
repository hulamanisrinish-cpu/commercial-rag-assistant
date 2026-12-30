import { animated, useSpring } from '@react-spring/web';
import {
  AlertTriangle, BadgeCheck, Check, CheckCircle2, ChevronRight, Copy, Loader2, RefreshCw, Sparkles, Target, XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAppStatus } from '../../lib/app-context';
import { api } from '../../lib/api';
import { demoRecommend } from '../../lib/demo';
import type { CardUsage, CompanySize, Driver, Industry, MonthlySpend, RecommendRequest, RecommendResponse, Recommendation, SpendCategory } from '../../lib/types';
import { cn, sleep, titleCase } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Button, buttonVariants } from '../ui/Button';
import { Skeleton, SkeletonText } from '../ui/Skeleton';
import { PeepTile } from '../ui/OpenPeeps';
import { useToast } from '../ui/Toast';
import { CitationChips } from './CitationChips';
import { PageHeader } from './PageHeader';

const INDUSTRIES: Industry[] = ['logistics', 'retail', 'saas', 'manufacturing', 'healthcare', 'hospitality'];
const SIZES: CompanySize[] = ['micro', 'small', 'mid', 'enterprise'];
const SPENDS: { key: keyof MonthlySpend; label: string }[] = [
  { key: 'fuel', label: 'Fuel' }, { key: 'travel', label: 'Travel' }, { key: 'software', label: 'Software' },
  { key: 'inventory', label: 'Inventory' }, { key: 'advertising', label: 'Advertising' },
];
const USAGES: { id: CardUsage; label: string }[] = [
  { id: 'none', label: 'No card' }, { id: 'competitor', label: 'Competitor' }, { id: 'own_partial', label: 'Own · partial' }, { id: 'own_primary', label: 'Own · primary' },
];

const DEFAULT_PROFILE: RecommendRequest = {
  industry: 'logistics', company_size: 'small',
  monthly_spend: { fuel: 28000, travel: 6000, software: 3000, inventory: 12000, advertising: 2000 },
  years_in_business: 6, current_card_usage: 'competitor', digital_engagement_score: 72,
};

function eligibilityTone(status: string): 'emerald' | 'amber' | 'rose' {
  if (status === 'eligible') return 'emerald';
  if (status === 'review') return 'amber';
  return 'rose';
}

function scoreTone(score: number): string {
  if (score >= 0.65) return 'text-success border-emerald-400/25 bg-emerald-400/10';
  if (score >= 0.4) return 'text-cyan-200 border-cyan-400/25 bg-cyan-400/10';
  return 'text-text border-white/10 bg-white/[0.05]';
}

function MetricBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[12.5px] text-muted">
        <span>{label}</span><span className="text-text">{value.toFixed(2)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full bg-gradient-to-r from-blue-500/80 via-cyan-400/80 to-violet-400/80" style={{ width: `${Math.max(3, Math.min(100, value * 100))}%` }} />
      </div>
    </div>
  );
}

function OfferResultCard({ rec, onCopy }: { rec: Recommendation; onCopy: (text: string, title: string) => void }) {
  const bar = useSpring({ from: { width: 0 }, to: { width: rec.match_score * 100 }, config: { mass: 1, tension: 160, friction: 24 } });
  const width = bar.width.to((value) => `${Math.max(2, Math.min(100, value))}%`);
  const isTop = rec.rank === 1;
  return (
    <article className={cn('glass relative overflow-hidden p-5 sm:p-6', isTop && 'border-cyan-400/25')}>
      {isTop ? <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent" /> : null}
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-electric/[0.12] blur-3xl" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-mono text-[13.5px]',
            isTop ? 'border-cyan-400/35 bg-cyan-400/10 text-cyan-100' : 'border-white/10 bg-white/[0.04] text-text',
          )}>
            #{rec.rank}
          </span>
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.15em] text-muted">{titleCase(rec.offer_type)} offer</p>
            <h3 className="mt-0.5 text-[18px] font-semibold leading-tight tracking-[-0.02em] text-white">{rec.title}</h3>
          </div>
        </div>
        <Badge tone={eligibilityTone(rec.eligibility.status)} dot className="mt-1 shrink-0">
          {rec.eligibility.status === 'not_eligible' ? 'Not eligible' : titleCase(rec.eligibility.status)}
        </Badge>
      </div>

      <p className="relative mt-3.5 text-[13.5px] leading-relaxed text-muted">{rec.summary}</p>

      <div className="relative mt-5 grid gap-4 sm:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="flex items-end justify-between gap-3">
            <span className="font-mono text-[12px] uppercase tracking-[0.15em] text-muted">Match score</span>
            <span className="font-mono text-[24px] leading-none tracking-[-0.03em] text-white">{Math.round(rec.match_score * 100)}<span className="ml-0.5 text-sm text-muted">%</span></span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/[0.06]" role="img" aria-label={`Match score ${Math.round(rec.match_score * 100)} percent`}>
            <animated.div style={{ width }} className={cn('h-full rounded-full', isTop ? 'bg-gradient-to-r from-electric via-cyan-400 to-success' : 'bg-gradient-to-r from-blue-600/80 via-cyan-500/70 to-violet-500/70')} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3">
            <MetricBar label="Spend fit" value={rec.spend_fit} />
            <MetricBar label="Industry fit" value={rec.industry_fit} />
            <MetricBar label="Size fit" value={rec.size_fit} />
            <MetricBar label="Retrieval" value={rec.retrieval_relevance} />
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
          <p className="flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.15em] text-muted">
            {rec.eligibility.status === 'eligible' ? <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              : rec.eligibility.status === 'review' ? <AlertTriangle className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                : <XCircle className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />}
            Eligibility guidance
          </p>
          <ul className="mt-2.5 space-y-2">
            {rec.eligibility.reasons.map((reason) => (
              <li key={reason} className="flex gap-2 text-[13.5px] leading-relaxed text-text">
                <ChevronRight className="mt-0.5 h-3 w-3 shrink-0 text-muted" aria-hidden="true" />{reason}
              </li>
            ))}
          </ul>
          <p className="mt-3 font-mono text-[12.5px] leading-relaxed text-muted">Guidance only · final eligibility is subject to review</p>
        </div>
      </div>

      <div className="relative mt-5 rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[0.06] via-transparent to-violet-500/[0.05] p-4">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.15em] text-cyan-200/80">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Personalised pitch
          </p>
          <Button variant="secondary" size="sm" onClick={() => onCopy(rec.pitch, rec.title)} className="h-8 px-3 text-[13.5px]">
            <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy pitch
          </Button>
        </div>
        <p className="text-[13.5px] leading-relaxed text-text">{rec.pitch}</p>
        <div className="mt-3">
          <CitationChips citations={rec.citations} />
        </div>
      </div>
    </article>
  );
}

export function OfferRecommender() {
  const { demo, checking } = useAppStatus();
  const toast = useToast();
  const [profile, setProfile] = useState<RecommendRequest>(DEFAULT_PROFILE);
  const [result, setResult] = useState<RecommendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const started = useRef(false);

  function setSpend(key: keyof MonthlySpend, value: number) {
    setProfile((prev) => ({ ...prev, monthly_spend: { ...prev.monthly_spend, [key]: Math.max(0, value) } }));
  }

  async function run(next: RecommendRequest) {
    const total = Object.values(next.monthly_spend).reduce((a, b) => a + b, 0);
    if (total <= 0) {
      setFormError('Add a monthly spend above $0 in at least one category so the match score has something to rank.');
      return;
    }
    setFormError(null);
    setLoading(true);
    setError(null);
    let payload: RecommendResponse;
    try {
      if (demo) {
        await sleep(380);
        payload = demoRecommend(next);
      } else {
        payload = await api.recommend(next);
      }
    } catch (err) {
      toast({ title: 'Backend request failed', description: `${(err as Error).message} Showing a labelled demo recommendation.`, variant: 'error' });
      await sleep(300);
      payload = demoRecommend(next);
    }
    setResult(payload);
    setLoading(false);
  }

  useEffect(() => {
    if (checking || started.current) return;
    started.current = true;
    void run(DEFAULT_PROFILE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checking]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(profile);
  }

  async function copyPitch(text: string, title: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Pitch copied', description: `${title} · synthetic example, review before use.`, variant: 'success' });
    } catch {
      toast({ title: 'Clipboard unavailable', description: 'Select the pitch text and copy it manually.', variant: 'error' });
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Offer Recommender"
        title="Rank offers, check eligibility, draft the pitch."
        description="Enter a prospect profile. The recommender blends spend fit, industry fit, company size and retrieval relevance, then writes a pitch from cited offer sentences only."
        actions={(
          <Badge tone="cyan" dot>4-part match score</Badge>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[370px_minmax(0,1fr)]">
        <form onSubmit={onSubmit} className="glass h-fit p-5 sm:p-6 xl:sticky xl:top-24" aria-labelledby="profile-form-title">
          <h3 id="profile-form-title" className="text-[15px] font-semibold text-white">Prospect profile</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">All fields feed the match score and the propensity model. Nothing is stored.</p>

          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Industry</span>
                <select className="glass-input py-2.5" value={profile.industry} onChange={(event) => setProfile((prev) => ({ ...prev, industry: event.target.value as Industry }))}>
                  {INDUSTRIES.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Years in business</span>
                <input type="number" min={0} max={200} value={profile.years_in_business} onChange={(event) => setProfile((prev) => ({ ...prev, years_in_business: Math.max(0, Math.min(200, Number(event.target.value) || 0)) }))} className="glass-input py-2.5 font-mono" />
              </label>
            </div>

            <fieldset>
              <legend className="mb-1.5 font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Company size</legend>
              <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                {SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={profile.company_size === size}
                    onClick={() => setProfile((prev) => ({ ...prev, company_size: size }))}
                    className={cn(
                      'focus-ring rounded-lg px-1 py-2 text-[13.5px] font-medium transition-colors',
                      profile.company_size === size ? 'border border-cyan-400/25 bg-cyan-400/10 text-cyan-100' : 'border border-transparent text-muted hover:text-white',
                    )}
                  >
                    {titleCase(size)}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1.5 font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Monthly spend by category (USD)</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {SPENDS.map((item) => (
                  <label key={item.key} className={cn('relative block', item.key === 'advertising' && 'col-span-2 sm:col-span-1')}>
                    <span className="mb-1 block text-[13.5px] text-muted">{item.label}</span>
                    <span className="pointer-events-none absolute bottom-[11px] left-3 font-mono text-[12.5px] text-muted">$</span>
                    <input
                      type="number" min={0} step={500} inputMode="numeric"
                      value={profile.monthly_spend[item.key]}
                      onChange={(event) => setSpend(item.key, Number(event.target.value) || 0)}
                      className="glass-input py-2 pl-7 font-mono text-[12.5px]"
                      aria-label={`${item.label} monthly spend in dollars`}
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className="mb-1.5 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.14em] text-muted">
                <span>Digital engagement</span><span className="text-cyan-200">{profile.digital_engagement_score}/100</span>
              </span>
              <input
                type="range" min={0} max={100} step={1}
                value={profile.digital_engagement_score}
                onChange={(event) => setProfile((prev) => ({ ...prev, digital_engagement_score: Number(event.target.value) }))}
                className="w-full accent-cyan-400"
                aria-label="Digital engagement score from 0 to 100"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Current card usage</span>
              <select className="glass-input py-2.5" value={profile.current_card_usage} onChange={(event) => setProfile((prev) => ({ ...prev, current_card_usage: event.target.value as CardUsage }))}>
                {USAGES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
          </div>

          {formError ? (
            <p role="alert" className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/[0.08] px-3.5 py-3 text-[13px] leading-relaxed text-rose-200">
              {formError}
            </p>
          ) : null}
          <Button type="submit" size="md" className="mt-5 w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
            {loading ? 'Scoring offers…' : 'Recommend offers'}
          </Button>
          <button
            type="button"
            onClick={() => { setProfile(DEFAULT_PROFILE); setFormError(null); }}
            className="focus-ring mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[13.5px] text-muted transition hover:text-text"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" /> Reset to sample logistics profile
          </button>
          <p className="mt-3 font-mono text-[12.5px] leading-relaxed text-muted">Match = 40% spend + 25% industry + 15% size + 20% retrieval relevance. Eligibility is checked separately and can lower the rank.</p>
        </form>

        <section aria-label="Recommendations" aria-busy={loading} className="min-w-0 space-y-4">
          {loading ? (
            <>
              <div className="glass flex items-center gap-4 p-5">
                <Skeleton className="h-16 w-16 rounded-2xl" />
                <div className="flex-1"><Skeleton className="h-4 w-48" /><SkeletonText lines={2} className="mt-3" /></div>
              </div>
              {[0, 1].map((i) => (
                <div key={i} className="glass space-y-4 p-6">
                  <div className="flex items-center justify-between"><Skeleton className="h-9 w-9 rounded-xl" /><Skeleton className="h-5 w-24 rounded-full" /></div>
                  <Skeleton className="h-5 w-2/3" />
                  <SkeletonText lines={2} />
                  <Skeleton className="h-2.5 w-full rounded-full" />
                  <div className="grid grid-cols-2 gap-3"><Skeleton className="h-16" /><Skeleton className="h-16" /></div>
                  <Skeleton className="h-24 w-full rounded-2xl" />
                </div>
              ))}
            </>
          ) : null}

          {!loading && error && !result ? (
            <div className="glass flex flex-col items-center px-6 py-14 text-center">
              <PeepTile name="emptyAlt" size="lg" className="mb-4" />
              <h3 className="text-[18px] font-semibold text-white">Could not score this profile</h3>
              <p className="mt-2 max-w-md text-[13.5px] text-muted">{error}</p>
              <Button className="mt-5" onClick={() => void run(profile)}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again</Button>
            </div>
          ) : null}

          {!loading && !result && !error ? (
            <div className="glass flex flex-col items-center px-6 py-16 text-center">
              <PeepTile name="strategist" size="lg" className="mb-4" />
              <h3 className="text-[18px] font-semibold text-white">Tell us about the prospect</h3>
              <p className="mt-2 max-w-md text-[13.5px] text-muted">Fill in the profile on the left to see ranked offer cards, eligibility badges and a grounded pitch.</p>
            </div>
          ) : null}

          {!loading && result ? (
            <>
              <div className="glass relative overflow-hidden p-5 sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" />
                <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <PeepTile name="strategist" size="md" className="h-20 w-20" />
                    <div>
                      <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-cyan-300/80">Recommendation brief</p>
                      <h3 className="mt-1.5 text-[19px] font-semibold tracking-[-0.02em] text-white">{result.profile_summary}</h3>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {result.propensity_drivers.slice(0, 3).map((driver: Driver) => (
                          <span key={driver.feature} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[12.5px] text-text">
                            {driver.feature} <span className="text-success">+{driver.impact.toFixed(2)}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
                    <div className="text-right">
                      <p className="font-mono text-[12px] uppercase tracking-[0.15em] text-muted">Propensity score</p>
                      <p className="mt-1 font-mono text-[30px] leading-none tracking-[-0.03em] text-white">{result.propensity_score.toFixed(3)}</p>
                    </div>
                    <span className={cn('rounded-full border px-2.5 py-1 font-mono text-[13.5px] uppercase tracking-[0.1em]', scoreTone(result.propensity_score))}>
                      {result.propensity_band} propensity
                    </span>
                  </div>
                </div>
                <p className="relative mt-4 flex items-center gap-1.5 font-mono text-[12.5px] text-muted">
                  <Target className="h-3.5 w-3.5" aria-hidden="true" />
                  {result.provider === 'demo-sample' ? 'demo heuristic score · bundled sample recommendations' : 'scored by the trained propensity model'} · {result.recommendations.length} ranked offers · {result.latency_ms.toFixed(0)} ms
                </p>
              </div>

              {result.recommendations.length === 0 ? (
                <div className="glass flex flex-col items-center px-6 py-14 text-center">
                  <PeepTile name="empty" size="lg" className="mb-4" />
                  <h3 className="text-[18px] font-semibold text-white">No offers matched this profile</h3>
                  <p className="mt-2 max-w-md text-[13.5px] text-muted">Try a different industry or increase spend in one of the five categories.</p>
                </div>
              ) : null}

              {result.recommendations.map((rec) => (
                <OfferResultCard key={`${rec.doc_id}-${result.profile_summary}`} rec={rec} onCopy={(text, title) => void copyPitch(text, title)} />
              ))}

              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:flex-row sm:items-center">
                <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-muted">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  Analyst review is required before outreach. Pitches use cited offer text only and never promise approval.
                </p>
                <a href="/dashboard/prospects" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'shrink-0 text-cyan-200')}>
                  Score prospects <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
