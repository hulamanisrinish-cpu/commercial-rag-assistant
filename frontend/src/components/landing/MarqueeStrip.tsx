import { Marquee } from '../ui/Marquee';

const STACK = [
  'LangChain', 'FAISS', 'FastAPI', 'React', 'RAGAS', 'sentence-transformers', 'GSAP', 'Motion',
  'BM25 + RRF', 'scikit-learn', 'Recharts', 'Anime.js', 'React Spring', 'Vite',
];

export function MarqueeStrip() {
  return (
    <section aria-label="Technology stack" className="relative border-y border-white/[0.07] bg-white/[0.02] py-8">
      <div className="container-x mb-5 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-muted">Built on a local-first RAG stack</p>
        <p className="font-mono text-[12.5px] text-muted">Every component runs offline after the first model download</p>
      </div>
      <Marquee items={STACK} />
    </section>
  );
}
