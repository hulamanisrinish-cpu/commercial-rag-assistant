import { motion } from 'motion/react';
import { ArrowUpRight, BarChart3, FileSearch, MessageSquareText, Sparkles, Target } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '../ui/Button';
import { SpotlightCard } from '../ui/Card';
import { PeepTile, type PeepName } from '../ui/OpenPeeps';
import { TextReveal } from '../ui/Text';

interface UseCase {
  index: string;
  title: string;
  role: string;
  copy: string;
  prompt: string;
  chips: string[];
  outcome: string;
  icon: ReactNode;
  peep: PeepName;
  glow: string;
  to: string;
  cta: string;
  accent: string;
}

const USE_CASES: UseCase[] = [
  {
    index: '01',
    title: 'Commercial card marketing',
    role: 'Campaign managers & offer owners',
    copy: 'Find the right offer for a prospect profile, see the eligibility guidance behind it and copy a pitch that cites only synthetic offer terms.',
    prompt: 'Which offer fits a small logistics company that spends heavily on fuel?',
    chips: ['logistics', 'small', 'fuel'],
    outcome: 'Ranked offers + cited pitch',
    icon: <Target className="h-4 w-4" aria-hidden="true" />,
    peep: 'analyst',
    glow: 'rgba(34,211,238,0.16)',
    to: '/dashboard/recommender',
    cta: 'Open recommender',
    accent: 'from-cyan-400/20 to-transparent text-cyan-200',
  },
  {
    index: '02',
    title: 'Partnerships & campaigns',
    role: 'Partner marketing teams',
    copy: 'Ask about campaign briefs, target segments and primary KPIs. Each answer points back to the exact campaign or merchant-category chunk.',
    prompt: 'What is the primary KPI for the Fuel the Fleet Q1 campaign?',
    chips: ['campaigns', 'merchant categories', 'KPIs'],
    outcome: 'Campaign brief Q&A',
    icon: <MessageSquareText className="h-4 w-4" aria-hidden="true" />,
    peep: 'strategist',
    glow: 'rgba(139,92,246,0.16)',
    to: '/dashboard/assistant',
    cta: 'Ask the assistant',
    accent: 'from-violet-500/20 to-transparent text-violet-200',
  },
  {
    index: '03',
    title: 'Product & benefits desk',
    role: 'Product marketers & servicing teams',
    copy: 'Explain benefits, exclusions and eligibility rules without inventing terms. Out-of-scope or real-brand questions trigger a clear refusal.',
    prompt: 'What does fuel purchase protection cover and what is the maximum per claim?',
    chips: ['benefits', 'policies', 'guardrails'],
    outcome: 'Grounded answers, safe refusals',
    icon: <FileSearch className="h-4 w-4" aria-hidden="true" />,
    peep: 'scientist',
    glow: 'rgba(52,211,153,0.14)',
    to: '/dashboard/corpus',
    cta: 'Inspect the corpus',
    accent: 'from-emerald-400/20 to-transparent text-success',
  },
  {
    index: '04',
    title: 'Data science review',
    role: 'ML engineers & reviewers',
    copy: 'Compare six retrieval configurations, fixed versus semantic chunking and a holdout-scored propensity model. Re-run the evaluation and check every number.',
    prompt: 'Where does reranking help, and what does it cost in latency?',
    chips: ['45 questions', '6 configs', 'holdout 100'],
    outcome: 'Reproducible evaluation report',
    icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
    peep: 'welcome',
    glow: 'rgba(37,99,235,0.18)',
    to: '/dashboard/evaluation',
    cta: 'Open evaluation',
    accent: 'from-blue-500/20 to-transparent text-blue-200',
  },
];

export function UseCases() {
  return (
    <section id="use-cases" aria-labelledby="use-cases-title" className="section-pad relative scroll-mt-24">
      <div className="container-x relative z-10">
        <div className="max-w-3xl">
          <p className="eyebrow">Use cases</p>
          <h2 id="use-cases-title" className="mt-4 text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            <TextReveal text="One corpus. Four commercial workflows." highlight={['Four', 'workflows.']} />
          </h2>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-muted">
            The same cited evidence base serves offer marketing, campaign planning, benefits questions and model review. Pick a workflow and open the matching dashboard view.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {USE_CASES.map((useCase, i) => (
            <motion.div
              key={useCase.index}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              <SpotlightCard glow={useCase.glow} className="group flex h-full flex-col p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <motion.div
                      whileHover={{ y: -4, rotate: -2 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    >
                      <PeepTile name={useCase.peep} size="sm" className="h-[68px] w-[68px]" />
                    </motion.div>
                    <div>
                      <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-muted">{useCase.role}</p>
                      <h3 className="mt-1.5 text-[19px] font-semibold tracking-[-0.02em] text-white">{useCase.title}</h3>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br ${useCase.accent}`}>{useCase.icon}</span>
                    <span className="font-mono text-[12.5px] tracking-[0.12em] text-muted">{useCase.index}</span>
                  </div>
                </div>

                <p className="mt-4 text-[14px] leading-relaxed text-muted">{useCase.copy}</p>

                <div className="mt-5 rounded-2xl border border-white/[0.08] bg-ink-0/45 p-4 transition-colors duration-300 group-hover:border-cyan-400/20">
                  <p className="flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.15em] text-cyan-300/80">
                    <Sparkles className="h-3 w-3" aria-hidden="true" /> Example prompt
                  </p>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-text">“{useCase.prompt}”</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-1.5">
                  {useCase.chips.map((chip) => (
                    <span key={chip} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[12.5px] text-text">{chip}</span>
                  ))}
                </div>

                <div className="mt-auto pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                  <p className="text-[13.5px] text-muted">
                    <span className="font-mono text-[12px] uppercase tracking-[0.13em] text-muted">Outcome · </span>
                    <span className="text-text">{useCase.outcome}</span>
                  </p>
                  <Link to={useCase.to} className={`focus-ring inline-flex items-center gap-1.5 rounded-lg text-[13.5px] font-medium transition-colors ${useCase.accent.split(' ').slice(2).join(' ')} hover:text-white`}>
                    {useCase.cta} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:flex-row sm:items-center sm:p-6">
          <p className="max-w-2xl text-[14px] leading-relaxed text-muted">
            Every workflow uses the same 100-document synthetic corpus, 500 synthetic prospects and 45 labelled evaluation questions. Nothing leaves this machine unless you deploy it.
          </p>
          <Link to="/dashboard" className={buttonVariants({ variant: 'secondary', size: 'md' })}>
            Open the dashboard <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
