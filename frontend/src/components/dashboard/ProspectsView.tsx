import { useAutoAnimate } from '@formkit/auto-animate/react';
import {
  ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, ChevronLeft, ChevronRight, Download, Loader2, MinusCircle, RotateCcw, Search, Users,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppStatus } from '../../lib/app-context';
import { api } from '../../lib/api';
import { demoProspects, demoProspectsCsv } from '../../lib/demo';
import type { ProspectListResponse, ProspectRow } from '../../lib/types';
import { cn, downloadBlob, fmtCompactMoney, titleCase } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { PeepTile } from '../ui/OpenPeeps';
import { useToast } from '../ui/Toast';
import { PageHeader } from './PageHeader';

const DEFAULT_INDUSTRIES = ['healthcare', 'hospitality', 'logistics', 'manufacturing', 'retail', 'saas'];
const DEFAULT_SIZES = ['micro', 'small', 'mid', 'enterprise'];
const LIMIT = 12;
const SORT_OPTIONS = [
  { id: 'score', label: 'Propensity score' }, { id: 'company', label: 'Company name' }, { id: 'industry', label: 'Industry' },
  { id: 'spend', label: 'Monthly spend' }, { id: 'employees', label: 'Employees' }, { id: 'acquisition', label: 'Acquisition label' },
];
const tooltipStyle = { backgroundColor: 'rgba(11,16,38,0.96)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, fontSize: 11.5, color: '#e2e8f0' };

function bandTone(band: string): 'emerald' | 'cyan' | 'neutral' {
  if (band === 'high') return 'emerald';
  if (band === 'medium') return 'cyan';
  return 'neutral';
}

function SortHeader({ label, column, sort, order, onSort, align = 'left', className }: {
  label: string; column: string; sort: string; order: 'asc' | 'desc'; onSort: (column: string) => void; align?: 'left' | 'right'; className?: string;
}) {
  const active = sort === column;
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-4 py-3 font-medium', align === 'right' ? 'text-right' : 'text-left', className)}>
      <button type="button" onClick={() => onSort(column)} className={cn('focus-ring inline-flex items-center gap-1 rounded-md font-mono text-[13.5px] uppercase tracking-[0.14em] transition hover:text-white', align === 'right' && 'flex-row-reverse', active ? 'text-cyan-200' : 'text-muted')}>
        {label}<Icon className="h-3 w-3" aria-hidden="true" />
      </button>
    </th>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 7 }).map((_, i) => (
        <tr key={i} className="border-b border-white/[0.04]">
          <td className="px-5 py-3.5"><Skeleton className="h-4 w-44" /><Skeleton className="mt-2 h-3 w-16" /></td>
          <td className="hidden px-4 py-3.5 md:table-cell"><Skeleton className="h-4 w-20" /></td>
          <td className="hidden px-4 py-3.5 lg:table-cell"><Skeleton className="h-4 w-16" /></td>
          <td className="px-4 py-3.5"><Skeleton className="ml-auto h-4 w-16" /></td>
          <td className="px-4 py-3.5"><Skeleton className="ml-auto h-4 w-10" /></td>
          <td className="px-4 py-3.5"><Skeleton className="h-2 w-24 rounded-full" /><Skeleton className="mt-2 ml-auto h-3 w-10" /></td>
          <td className="px-4 py-3.5"><Skeleton className="h-5 w-16 rounded-full" /></td>
          <td className="hidden px-4 py-3.5 xl:table-cell"><Skeleton className="h-4 w-28" /></td>
        </tr>
      ))}
    </>
  );
}

function BandBadge({ band }: { band: string }) {
  return <Badge tone={bandTone(band)} dot>{band}</Badge>;
}

export function ProspectsView() {
  const { demo } = useAppStatus();
  const toast = useToast();
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [minScore, setMinScore] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('score');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<ProspectListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [tbodyRef] = useAutoAnimate<HTMLTableSectionElement>({ duration: 220, easing: 'ease-out' });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) { setSearch(next); setOffset(0); }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput, search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = { industry, company_size: companySize, min_score: minScore, search, sort, order, limit: LIMIT, offset };
    async function load() {
      let result: ProspectListResponse;
      try {
        result = demo ? await Promise.resolve(demoProspects(params)) : await api.prospects(params);
      } catch (error) {
        if (!cancelled) {
          toast({ title: 'Prospect request failed', description: `${(error as Error).message} Showing bundled sample prospects.`, variant: 'error' });
        }
        result = demoProspects(params);
      }
      if (!cancelled) { setData(result); setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, industry, companySize, minScore, search, sort, order, offset]);

  const industries = data?.facets.industries?.length ? data.facets.industries : DEFAULT_INDUSTRIES;
  const sizes = data?.facets.company_sizes?.length ? data.facets.company_sizes : DEFAULT_SIZES;
  const rows = data?.rows ?? [];
  const filtered = data?.filtered ?? 0;
  const total = data?.total ?? 500;
  const model = data?.model ?? {};
  const hasActiveFilters = Boolean(industry || companySize || minScore > 0 || search || sort !== 'score' || order !== 'desc');

  function handleSort(column: string) {
    if (sort === column) setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSort(column); setOrder(column === 'company' || column === 'industry' ? 'asc' : 'desc'); }
    setOffset(0);
  }

  function resetFilters() {
    setIndustry(''); setCompanySize(''); setMinScore(0); setSearchInput(''); setSearch(''); setSort('score'); setOrder('desc'); setOffset(0);
  }

  async function exportCsv() {
    setExporting(true);
    const params = { industry, company_size: companySize, min_score: minScore, search, sort, order };
    try {
      let csv: string;
      if (demo) {
        csv = demoProspectsCsv(demoProspects({ ...params, limit: 500, offset: 0 }).rows);
      } else {
        csv = await api.prospectsCsv(params);
      }
      downloadBlob('synthetic_prospects.csv', csv);
      toast({ title: 'CSV exported', description: `${filtered} synthetic prospect rows.`, variant: 'success' });
    } catch (error) {
      toast({ title: 'CSV export failed', description: (error as Error).message, variant: 'error' });
    } finally {
      setExporting(false);
    }
  }

  const start = filtered === 0 ? 0 : offset + 1;
  const end = Math.min(offset + LIMIT, filtered);
  const page = Math.floor(offset / LIMIT) + 1;
  const pages = Math.max(1, Math.ceil(filtered / LIMIT));

  return (
    <div>
      <PageHeader
        eyebrow="Prospects"
        title="Prioritise accounts by acquisition propensity."
        description="500 synthetic prospects scored by a logistic model trained on the seeded data. Filter, sort and explain each score, then export the current view."
        actions={(
          <Badge tone="violet" dot>ROC-AUC {typeof model.roc_auc === 'number' ? model.roc_auc.toFixed(3) : '—'}</Badge>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="glass p-4 sm:p-5" aria-label="Prospect filters">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.15em] text-muted">
              <Search className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" /> Filter &amp; sort
            </p>
            <button type="button" onClick={resetFilters} disabled={!hasActiveFilters} className="focus-ring inline-flex items-center gap-1.5 rounded-lg text-[13.5px] font-medium text-muted transition hover:text-white disabled:cursor-not-allowed disabled:opacity-35">
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset view
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <label className="block">
              <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Search</span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Company or ID…" className="glass-input py-2 pl-9" aria-label="Search prospects by company name or ID" maxLength={100} />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Industry</span>
              <select className="glass-input py-2" value={industry} onChange={(event) => { setIndustry(event.target.value); setOffset(0); }}>
                <option value="">All industries</option>
                {industries.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Company size</span>
              <select className="glass-input py-2" value={companySize} onChange={(event) => { setCompanySize(event.target.value); setOffset(0); }}>
                <option value="">All sizes</option>
                {sizes.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center justify-between font-mono text-[12px] uppercase tracking-[0.14em] text-muted">
                <span>Min score</span><span className="text-cyan-200">{(minScore).toFixed(2)}</span>
              </span>
              <input type="range" min={0} max={1} step={0.05} value={minScore} onChange={(event) => { setMinScore(Number(event.target.value)); setOffset(0); }} className="mt-2.5 w-full accent-cyan-400" aria-label="Minimum propensity score" />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Sort by</span>
              <div className="flex gap-1.5">
                <select className="glass-input py-2" value={sort} onChange={(event) => { setSort(event.target.value); setOffset(0); }} aria-label="Sort prospects by">
                  {SORT_OPTIONS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                <button type="button" onClick={() => { setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc')); setOffset(0); }} aria-label={`Sort ${order === 'asc' ? 'descending' : 'ascending'}`} title={order === 'asc' ? 'Ascending' : 'Descending'} className="focus-ring inline-flex h-[38px] w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-text transition hover:bg-white/[0.08] hover:text-white">
                  {order === 'asc' ? <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              </div>
            </label>
            <div className="flex items-end">
              <Button variant="secondary" size="md" onClick={() => void exportCsv()} disabled={exporting || loading || filtered === 0} className="h-[38px] w-full py-0">
                {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Download className="h-3.5 w-3.5" aria-hidden="true" />}
                {exporting ? 'Exporting…' : 'Export CSV'}
              </Button>
            </div>
          </div>
        </section>

        <section className="glass p-4 sm:p-5" aria-labelledby="distribution-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 id="distribution-title" className="text-[14px] font-semibold text-white">Propensity distribution</h3>
              <p className="mt-0.5 font-mono text-[12.5px] text-muted">filtered cohort · n = {filtered}</p>
            </div>
            <div className="text-right font-mono text-[12.5px] text-muted">
              <p>AP {typeof model.average_precision === 'number' ? model.average_precision.toFixed(3) : '—'}</p>
              <p>Brier {typeof model.brier === 'number' ? model.brier.toFixed(3) : '—'}</p>
            </div>
          </div>
          <div className="mt-3 h-[150px] w-full" role="img" aria-label={`Histogram of propensity scores for ${filtered} filtered synthetic prospects. High-propensity accounts are concentrated above 0.65.`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.distribution ?? []} margin={{ top: 4, right: 0, left: -30, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="band" tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} tick={{ fill: '#94A3B8', fontSize: 11.5 }} interval={1} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11.5 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.035)' }} formatter={(value: number) => [`${value} prospects`, 'Count']} labelFormatter={(label) => `Score band ${label}`} />
                <Bar dataKey="count" fill="#22D3EE" radius={[3, 3, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 font-mono text-[12.5px] leading-relaxed text-muted">
            Bands: low &lt; 0.40 · medium 0.40–0.65 · high ≥ 0.65. Scores are decision support, not eligibility or credit decisions.
          </p>
        </section>
      </div>

      <section className="glass mt-4 overflow-hidden" aria-label="Prospect accounts">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <div>
              <h3 className="text-[15px] font-semibold text-white">Prospect accounts</h3>
              <p className="mt-0.5 font-mono text-[12.5px] text-muted">{filtered} of {total} synthetic prospects · page {page} of {pages}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {industry ? <Badge tone="cyan">{titleCase(industry)}</Badge> : null}
            {companySize ? <Badge tone="violet">{titleCase(companySize)}</Badge> : null}
            {minScore > 0 ? <Badge tone="emerald">score ≥ {minScore.toFixed(2)}</Badge> : null}
            {search ? <Badge tone="neutral">“{search}”</Badge> : null}
          </div>
        </div>

        <div className="overflow-x-auto" role="region" aria-label="Prospects table, scroll horizontally on small screens" tabIndex={0}>
          <table className="w-full min-w-[1120px] text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.015]">
                <SortHeader label="Company" column="company" sort={sort} order={order} onSort={handleSort} className="min-w-[220px] pl-5" />
                <SortHeader label="Industry" column="industry" sort={sort} order={order} onSort={handleSort} className="hidden md:table-cell" />
                <th scope="col" className="hidden px-4 py-3 text-left font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-muted lg:table-cell">Size</th>
                <SortHeader label="Monthly spend" column="spend" sort={sort} order={order} onSort={handleSort} align="right" />
                <SortHeader label="Employees" column="employees" sort={sort} order={order} onSort={handleSort} align="right" className="hidden xl:table-cell" />
                <SortHeader label="Propensity" column="score" sort={sort} order={order} onSort={handleSort} align="right" />
                <th scope="col" className="px-4 py-3 text-left font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-muted">Band</th>
                <th scope="col" className="hidden px-4 py-3 text-left font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-muted xl:table-cell">Top driver</th>
                <SortHeader label="Label" column="acquisition" sort={sort} order={order} onSort={handleSort} className="hidden pr-5 2xl:table-cell" />
              </tr>
            </thead>
            <tbody ref={tbodyRef} className={cn(loading && data ? 'opacity-60 transition-opacity' : 'transition-opacity')}>
              {!data && loading ? <SkeletonRows /> : null}
              {data && rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-14">
                    <div className="flex flex-col items-center text-center">
                      <PeepTile name="empty" size="lg" className="mb-4" />
                      <h3 className="text-[17px] font-semibold text-white">No prospects match these filters</h3>
                      <p className="mt-2 max-w-md text-[13.5px] text-muted">Lower the minimum score, clear the search or reset the view to see all 500 synthetic accounts.</p>
                      <Button variant="secondary" size="sm" onClick={resetFilters} className="mt-4"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset filters</Button>
                    </div>
                  </td>
                </tr>
              ) : null}
              {rows.map((row: ProspectRow) => (
                <tr key={row.prospect_id} className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
                  <td className="min-w-[220px] px-5 py-3.5">
                    <p className="font-medium text-text">{row.company_name}</p>
                    <p className="mt-0.5 font-mono text-[12.5px] text-muted">{row.prospect_id} · {row.years_in_business}y · {titleCase(row.current_card_usage)}</p>
                  </td>
                  <td className="hidden px-4 py-3.5 md:table-cell"><Badge tone="neutral">{titleCase(row.industry)}</Badge></td>
                  <td className="hidden px-4 py-3.5 text-text lg:table-cell">{titleCase(row.company_size)}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[12.5px] text-text">{fmtCompactMoney(row.monthly_spend_total)}<span className="block font-sans text-[13.5px] text-muted">per month</span></td>
                  <td className="hidden px-4 py-3.5 text-right font-mono text-[12.5px] text-text xl:table-cell">{row.employees}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2.5">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
                        <div className={cn('h-full rounded-full', row.propensity_band === 'high' ? 'bg-gradient-to-r from-emerald-400 to-cyan-300' : row.propensity_band === 'medium' ? 'bg-gradient-to-r from-blue-500 to-cyan-400' : 'bg-muted')} style={{ width: `${Math.max(3, row.propensity_score * 100)}%` }} />
                      </div>
                      <span className="w-10 text-right font-mono text-[12.5px] text-white">{row.propensity_score.toFixed(3)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5"><BandBadge band={row.propensity_band} /></td>
                  <td className="hidden px-4 py-3.5 xl:table-cell">
                    {row.top_drivers[0] ? (
                      <div>
                        <p className="max-w-[150px] truncate text-[13.5px] text-text">{row.top_drivers[0].feature}</p>
                        <p className="mt-0.5 font-mono text-[12.5px] text-success/80">+{row.top_drivers[0].impact.toFixed(2)}</p>
                      </div>
                    ) : <span className="text-muted">—</span>}
                  </td>
                  <td className="hidden px-4 py-3.5 pr-5 2xl:table-cell">
                    {row.acquisition ? (
                      <span className="inline-flex items-center gap-1.5 text-[13.5px] text-success"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Acquired</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[13.5px] text-muted"><MinusCircle className="h-3.5 w-3.5" aria-hidden="true" /> Not acquired</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-5 py-3.5">
          <p className="font-mono text-[12.5px] text-muted">Showing {start}–{end} of {filtered} · synthetic acquisition labels are not real outcomes</p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" className="h-8 px-2.5" onClick={() => setOffset(Math.max(0, offset - LIMIT))} disabled={offset === 0 || loading} aria-label="Previous page">
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Prev
            </Button>
            <span className="min-w-[54px] text-center font-mono text-[12.5px] text-muted">{page} / {pages}</span>
            <Button variant="secondary" size="sm" className="h-8 px-2.5" onClick={() => setOffset(offset + LIMIT)} disabled={offset + LIMIT >= filtered || loading} aria-label="Next page">
              Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
