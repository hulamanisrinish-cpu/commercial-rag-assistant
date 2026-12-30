import { useAutoAnimate } from '@formkit/auto-animate/react';
import {
  ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, FileText, Layers, Loader2, RefreshCw, RotateCcw, Search, X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppStatus } from '../../lib/app-context';
import { api } from '../../lib/api';
import { demoCorpus, demoCorpusDetail } from '../../lib/demo';
import type { ChunkPreview, CorpusCard, CorpusDetailResponse, CorpusListResponse } from '../../lib/types';
import { cn, sleep, titleCase } from '../../lib/utils';
import { Badge, type BadgeProps } from '../ui/Badge';
import { Button } from '../ui/Button';
import { MorphingDialog } from '../ui/Modal';
import { PeepTile } from '../ui/OpenPeeps';
import { Skeleton, SkeletonText } from '../ui/Skeleton';
import { AnimatedTabs, type TabItem } from '../ui/Tabs';
import { useToast } from '../ui/Toast';
import { PageHeader } from './PageHeader';

const LIMIT = 12;
const DEFAULT_DOC_TYPES = ['benefit', 'campaign', 'eligibility_rule', 'glossary', 'guide', 'industry', 'merchant_category', 'offer', 'policy', 'spend_category'];
const DEFAULT_INDUSTRIES = ['healthcare', 'hospitality', 'logistics', 'manufacturing', 'retail', 'saas'];
const DEFAULT_SPENDS = ['advertising', 'fuel', 'inventory', 'software', 'travel'];
const DEFAULT_SIZES = ['enterprise', 'micro', 'mid', 'small'];
const TYPE_TONE: Record<string, NonNullable<BadgeProps['tone']>> = {
  offer: 'cyan', benefit: 'emerald', campaign: 'violet', eligibility_rule: 'amber', policy: 'rose',
  guide: 'blue', industry: 'neutral', merchant_category: 'neutral', spend_category: 'neutral', glossary: 'neutral',
};

function metaText(key: 'industry' | 'spend_category' | 'company_size' | 'offer_type', value: string): string {
  if (key === 'industry') return value === 'all' ? 'All industries' : titleCase(value);
  if (key === 'spend_category') return value === 'all' || value === 'general' ? 'All spend' : titleCase(value);
  if (key === 'company_size') return value === 'all' ? 'All sizes' : titleCase(value);
  return value === 'general' ? 'General' : titleCase(value);
}

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="glass space-y-4 p-5" aria-hidden="true">
          <div className="flex items-center justify-between"><Skeleton className="h-5 w-24 rounded-full" /><Skeleton className="h-3 w-20" /></div>
          <Skeleton className="h-4 w-3/4" />
          <SkeletonText lines={3} />
          <div className="flex gap-2"><Skeleton className="h-5 w-20 rounded-full" /><Skeleton className="h-5 w-20 rounded-full" /><Skeleton className="h-5 w-16 rounded-full" /></div>
          <div className="flex items-center justify-between border-t border-white/[0.06] pt-3"><Skeleton className="h-3 w-28" /><Skeleton className="h-3 w-12" /></div>
        </div>
      ))}
    </>
  );
}

function ChunkList({ chunks, emptyText }: { chunks: ChunkPreview[]; emptyText: string }) {
  const [listRef] = useAutoAnimate<HTMLOListElement>({ duration: 220, easing: 'ease-out' });
  if (chunks.length === 0) return <p className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-5 text-[13.5px] text-muted">{emptyText}</p>;
  return (
    <ol ref={listRef} className="space-y-3">
      {chunks.map((chunk, index) => (
        <li key={chunk.chunk_id} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10 font-mono text-[12.5px] text-cyan-100">{index + 1}</span>
              <span className="truncate font-mono text-[12.5px] text-text">{chunk.chunk_id}</span>
              {chunk.heading ? <span className="truncate text-[13.5px] text-muted">· {chunk.heading}</span> : null}
            </div>
            <Badge tone="neutral">{chunk.tokens} tokens</Badge>
          </div>
          <p className="max-h-60 overflow-y-auto whitespace-pre-wrap px-4 py-3.5 text-[13.5px] leading-relaxed text-text">{chunk.text}</p>
        </li>
      ))}
    </ol>
  );
}

export function CorpusExplorer() {
  const { demo } = useAppStatus();
  const toast = useToast();
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [docType, setDocType] = useState('');
  const [industry, setIndustry] = useState('');
  const [spendCategory, setSpendCategory] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [offerType, setOfferType] = useState('');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<CorpusListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<CorpusCard | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detail, setDetail] = useState<CorpusDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [chunkTab, setChunkTab] = useState('document');
  const detailRequest = useRef(0);
  const [gridRef] = useAutoAnimate<HTMLDivElement>({ duration: 240, easing: 'ease-out' });
  const [modalBodyRef] = useAutoAnimate<HTMLDivElement>({ duration: 220, easing: 'ease-out' });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = qInput.trim();
      if (next !== q) { setQ(next); setOffset(0); }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [qInput, q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = { q, doc_type: docType, industry, spend_category: spendCategory, company_size: companySize, offer_type: offerType, limit: LIMIT, offset };
    async function load() {
      let result: CorpusListResponse;
      try {
        if (demo) {
          await sleep(220);
          result = demoCorpus(params);
        } else {
          result = await api.corpus(params);
        }
      } catch (error) {
        if (!cancelled) toast({ title: 'Corpus request failed', description: `${(error as Error).message} Showing the bundled synthetic corpus.`, variant: 'error' });
        result = demoCorpus(params);
      }
      if (!cancelled) { setData(result); setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, q, docType, industry, spendCategory, companySize, offerType, offset]);

  async function openDetail(card: CorpusCard) {
    const requestId = ++detailRequest.current;
    setSelected(card);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    setChunkTab('document');
    setModalOpen(true);
    try {
      let next: CorpusDetailResponse | null;
      if (demo) {
        await sleep(240);
        next = demoCorpusDetail(card.id);
      } else {
        next = await api.corpusDetail(card.id);
      }
      if (!next) throw new Error('This document has no detail record.');
      if (requestId === detailRequest.current) setDetail(next);
    } catch (error) {
      if (requestId === detailRequest.current) setDetailError((error as Error).message);
    } finally {
      if (requestId === detailRequest.current) setDetailLoading(false);
    }
  }

  function closeDetail() {
    setModalOpen(false);
    detailRequest.current += 1;
  }

  const facets = data?.facets;
  const docTypes = facets?.doc_types?.length ? facets.doc_types : DEFAULT_DOC_TYPES;
  const industries = facets?.industries?.length ? facets.industries : DEFAULT_INDUSTRIES;
  const spends = facets?.spend_categories?.length ? facets.spend_categories : DEFAULT_SPENDS;
  const sizes = facets?.company_sizes?.length ? facets.company_sizes : DEFAULT_SIZES;
  const offers = facets?.offer_types?.length ? facets.offer_types : DEFAULT_SPENDS;
  const docs = data?.documents ?? [];
  const total = data?.total ?? 100;
  const filtered = data?.filtered ?? 0;
  const hasActiveFilters = Boolean(q || docType || industry || spendCategory || companySize || offerType);
  const start = filtered === 0 ? 0 : offset + 1;
  const end = Math.min(offset + LIMIT, filtered);
  const page = Math.floor(offset / LIMIT) + 1;
  const pages = Math.max(1, Math.ceil(filtered / LIMIT));

  function resetFilters() {
    setQInput(''); setQ(''); setDocType(''); setIndustry(''); setSpendCategory(''); setCompanySize(''); setOfferType(''); setOffset(0);
  }

  const detailMeta = detail?.document.metadata;
  const modalTabs: TabItem[] = [
    { id: 'document', label: 'Document', icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'semantic', label: `Semantic · ${detail?.chunks_semantic.length ?? '—'}`, icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'fixed', label: `Fixed · ${detail?.chunks_fixed.length ?? '—'}`, icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Corpus Explorer"
        title="Inspect every source the assistant can cite."
        description="Browse the 100 synthetic commercial documents. Open any record to read the source text and compare how semantic chunking and fixed-size chunking split it."
        actions={(
          <Badge tone="cyan" dot>{data ? `${total} docs` : 'Loading corpus'}</Badge>
        )}
      />

      <section className="glass p-4 sm:p-5" aria-label="Corpus filters">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.15em] text-muted">
            <BookOpen className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" /> Browse &amp; filter
          </p>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[12.5px] text-muted">{filtered} of {total} documents</span>
            <button type="button" onClick={resetFilters} disabled={!hasActiveFilters} className="focus-ring inline-flex items-center gap-1.5 rounded-lg text-[13.5px] font-medium text-muted transition hover:text-white disabled:cursor-not-allowed disabled:opacity-35">
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <label className="block">
            <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Search</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input value={qInput} onChange={(event) => setQInput(event.target.value)} placeholder="Title, summary or doc ID…" maxLength={100} className="glass-input py-2 pl-9" aria-label="Search corpus documents" />
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Doc type</span>
            <select value={docType} onChange={(event) => { setDocType(event.target.value); setOffset(0); }} className="glass-input py-2">
              <option value="">All types</option>
              {docTypes.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Industry</span>
            <select value={industry} onChange={(event) => { setIndustry(event.target.value); setOffset(0); }} className="glass-input py-2">
              <option value="">All industries</option>
              {industries.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Spend category</span>
            <select value={spendCategory} onChange={(event) => { setSpendCategory(event.target.value); setOffset(0); }} className="glass-input py-2">
              <option value="">All spend</option>
              {spends.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Company size</span>
            <select value={companySize} onChange={(event) => { setCompanySize(event.target.value); setOffset(0); }} className="glass-input py-2">
              <option value="">All sizes</option>
              {sizes.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Offer type</span>
            <select value={offerType} onChange={(event) => { setOfferType(event.target.value); setOffset(0); }} className="glass-input py-2">
              <option value="">All offer types</option>
              {offers.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
            </select>
          </label>
        </div>
        {hasActiveFilters ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {q ? <Badge tone="cyan">search: “{q}”</Badge> : null}
            {docType ? <Badge tone="blue">{titleCase(docType)}</Badge> : null}
            {industry ? <Badge tone="emerald">{titleCase(industry)}</Badge> : null}
            {spendCategory ? <Badge tone="violet">{titleCase(spendCategory)}</Badge> : null}
            {companySize ? <Badge tone="neutral">{titleCase(companySize)}</Badge> : null}
            {offerType ? <Badge tone="amber">{titleCase(offerType)}</Badge> : null}
          </div>
        ) : null}
      </section>

      <div ref={gridRef} className={cn('mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3', loading && data ? 'opacity-60 transition-opacity' : 'transition-opacity')} aria-busy={loading}>
        {!data && loading ? <SkeletonCards /> : null}

        {data && docs.length === 0 ? (
          <div className="glass col-span-full flex flex-col items-center px-6 py-14 text-center">
            <PeepTile name="emptyAlt" size="lg" className="mb-4" />
            <h3 className="text-[18px] font-semibold text-white">No documents match these filters</h3>
            <p className="mt-2 max-w-md text-[13.5px] text-muted">Try a broader search term or clear one of the metadata filters.</p>
            <Button variant="secondary" size="sm" onClick={resetFilters} className="mt-4"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset filters</Button>
          </div>
        ) : null}

        {docs.map((doc) => (
          <button
            key={doc.id}
            type="button"
            onClick={() => void openDetail(doc)}
            className="glass focus-ring group flex h-full flex-col p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:bg-white/[0.055]"
            aria-label={`Open document ${doc.title}, ${doc.id}`}
          >
            <div className="flex items-center justify-between gap-3">
              <Badge tone={TYPE_TONE[doc.doc_type] ?? 'neutral'}>{titleCase(doc.doc_type)}</Badge>
              <span className="font-mono text-[12.5px] text-muted">{doc.id}</span>
            </div>
            <h3 className="mt-3.5 text-[15.5px] font-semibold leading-snug tracking-[-0.015em] text-text transition-colors group-hover:text-cyan-50">{doc.title}</h3>
            <p className="mt-2 line-clamp-3 flex-1 text-[13.5px] leading-relaxed text-muted">{doc.summary}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[12.5px] text-muted">{metaText('industry', doc.metadata.industry)}</span>
              <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[12.5px] text-muted">{metaText('spend_category', doc.metadata.spend_category)}</span>
              <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[12.5px] text-muted">{metaText('company_size', doc.metadata.company_size)}</span>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[12.5px] text-muted">
              <span>{doc.word_count} words · {doc.chunk_count} semantic chunks</span>
              <span className="inline-flex items-center gap-1 text-cyan-300/80 transition-colors group-hover:text-cyan-200">Open <ArrowUpRight className="h-3 w-3" aria-hidden="true" /></span>
            </div>
          </button>
        ))}
      </div>

      {data && filtered > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[12.5px] text-muted">Showing {start}–{end} of {filtered} synthetic documents · page {page} of {pages}</p>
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
      ) : null}

      <MorphingDialog
        open={modalOpen}
        onClose={closeDetail}
        title={detail?.document.title ?? selected?.title ?? 'Document'}
        eyebrow={detail?.document.id ?? selected?.id}
        maxWidth="max-w-4xl"
      >
        {detailLoading ? (
          <div className="space-y-4" aria-busy="true">
            <div className="flex flex-wrap gap-2"><Skeleton className="h-5 w-24 rounded-full" /><Skeleton className="h-5 w-28 rounded-full" /><Skeleton className="h-5 w-20 rounded-full" /></div>
            <SkeletonText lines={2} />
            <Skeleton className="h-10 w-full rounded-2xl" />
            <div className="space-y-3"><Skeleton className="h-32 w-full rounded-2xl" /><Skeleton className="h-32 w-full rounded-2xl" /></div>
          </div>
        ) : null}

        {!detailLoading && detailError ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <PeepTile name="emptyAlt" size="lg" className="mb-4" />
            <h3 className="text-[17px] font-semibold text-white">Could not open this document</h3>
            <p className="mt-2 max-w-md text-[13.5px] text-muted">{detailError}</p>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => selected ? void openDetail(selected) : closeDetail()}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again</Button>
              <Button variant="ghost" size="sm" onClick={closeDetail}><X className="h-3.5 w-3.5" aria-hidden="true" /> Close</Button>
            </div>
          </div>
        ) : null}

        {!detailLoading && !detailError && detail ? (
          <div ref={modalBodyRef} className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={TYPE_TONE[detail.document.doc_type] ?? 'neutral'}>{titleCase(detail.document.doc_type)}</Badge>
              {detailMeta ? <Badge tone="neutral">{metaText('industry', detailMeta.industry)}</Badge> : null}
              {detailMeta ? <Badge tone="neutral">{metaText('spend_category', detailMeta.spend_category)}</Badge> : null}
              {detailMeta ? <Badge tone="neutral">{metaText('company_size', detailMeta.company_size)}</Badge> : null}
              {detailMeta ? <Badge tone="neutral">{metaText('offer_type', detailMeta.offer_type)}</Badge> : null}
              {detailMeta ? <Badge tone={detailMeta.eligibility === 'general' || detailMeta.eligibility === 'all' ? 'neutral' : 'amber'}>eligibility: {titleCase(detailMeta.eligibility)}</Badge> : null}
            </div>

            <p className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.05] p-4 text-[14px] leading-relaxed text-text">{detail.document.summary}</p>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <AnimatedTabs tabs={modalTabs} active={chunkTab} onChange={setChunkTab} idPrefix="corpus-modal" ariaLabel="Document and chunk views" />
              <span className="font-mono text-[12.5px] text-muted">{detail.document.word_count} words · {detail.document.sections.length} sections · synthetic</span>
            </div>

            <div role="tabpanel" id={`corpus-modal-panel-${chunkTab}`} aria-labelledby={`corpus-modal-tab-${chunkTab}`} className="min-h-[220px]">
              {chunkTab === 'document' ? (
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
                  <p className="whitespace-pre-wrap text-[13.5px] leading-[1.8] text-text">{detail.document.body}</p>
                </div>
              ) : null}
              {chunkTab === 'semantic' ? (
                <div>
                  <p className="mb-3 text-[13.5px] leading-relaxed text-muted">One chunk per Markdown section with a title and heading prefix. This is the default index used by the retriever. Chunk IDs follow the pattern <span className="font-mono text-[12.5px] text-muted">{'<doc_id>::s<section>'}</span>.</p>
                  <ChunkList chunks={detail.chunks_semantic} emptyText="No semantic chunks were stored for this document." />
                </div>
              ) : null}
              {chunkTab === 'fixed' ? (
                <div>
                  <p className="mb-3 text-[13.5px] leading-relaxed text-muted">Fixed-size baseline: 900 characters with 120 characters of overlap, split by the LangChain recursive splitter. Headings may fall inside a chunk. Chunk IDs follow <span className="font-mono text-[12.5px] text-muted">{'<doc_id>::f<index>'}</span>.</p>
                  <ChunkList chunks={detail.chunks_fixed} emptyText="No fixed chunks were stored for this document." />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </MorphingDialog>
    </div>
  );
}
