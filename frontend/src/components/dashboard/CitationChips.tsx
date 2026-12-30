import { useAutoAnimate } from '@formkit/auto-animate/react';
import { ExternalLink, FileText } from 'lucide-react';
import { useState } from 'react';
import type { Citation } from '../../lib/types';
import { titleCase } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { MorphingDialog } from '../ui/Modal';

export function CitationChips({ citations, compact = false }: { citations: Citation[]; compact?: boolean }) {
  const [selected, setSelected] = useState<Citation | null>(null);
  const [listRef] = useAutoAnimate<HTMLDivElement>({ duration: 180 });
  if (!citations.length) return null;

  return (
    <>
      <div ref={listRef} className="flex flex-wrap items-center gap-1.5" aria-label="Citations">
        {!compact ? <span className="mr-1 font-mono text-[12px] uppercase tracking-[0.14em] text-muted">Sources</span> : null}
        {citations.map((citation) => (
          <button
            key={citation.chunk_id}
            type="button"
            onClick={() => setSelected(citation)}
            className="focus-ring group inline-flex max-w-full items-center gap-1.5 rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] px-2 py-1 font-mono text-[12.5px] text-cyan-100 transition hover:border-cyan-300/45 hover:bg-cyan-400/[0.12]"
            aria-label={`Open source ${citation.doc_id}, ${citation.title}`}
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" aria-hidden="true" />
            <span className="truncate">{citation.doc_id}</span>
            <span className="hidden max-w-[150px] truncate text-cyan-200/60 sm:inline">· {citation.title}</span>
          </button>
        ))}
      </div>

      <MorphingDialog
        open={selected !== null}
        onClose={() => setSelected(null)}
        eyebrow={selected ? `${titleCase(selected.doc_type)} · ${selected.chunk_id}` : undefined}
        title={selected?.title ?? ''}
        layoutId={selected ? `citation-${selected.chunk_id}` : undefined}
        maxWidth="max-w-2xl"
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="cyan">{selected.doc_id}</Badge>
              <Badge tone="neutral">{titleCase(selected.doc_type)}</Badge>
              {selected.heading ? <Badge tone="violet">{selected.heading}</Badge> : null}
              <span className="ml-auto font-mono text-[12.5px] text-muted">relevance <span className="text-cyan-200">{selected.score.toFixed(3)}</span></span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.16em] text-muted">Retrieved chunk (cited excerpt)</p>
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-text">{selected.snippet}</p>
            </div>
            <div>
              <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.16em] text-muted">Metadata</p>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Object.entries(selected.metadata).map(([key, value]) => (
                  <div key={key} className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2">
                    <dt className="font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{key.replace(/_/g, ' ')}</dt>
                    <dd className="mt-0.5 truncate text-[13.5px] text-text">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-muted">
              <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Citation chips map to a retrieved chunk id. The answer generator may only use terms that appear in retrieved chunks.
            </p>
            <a href={`/dashboard/corpus`} className="focus-ring inline-flex items-center gap-1.5 rounded-lg text-[13.5px] font-medium text-cyan-300 transition hover:text-cyan-200">
              Open Corpus Explorer <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        ) : null}
      </MorphingDialog>
    </>
  );
}
