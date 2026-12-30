/** Subtle decorative section wash (Aceternity style) used behind landing sections. */
export function Spotlights() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[min(1000px,95vw)] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{ background: 'radial-gradient(ellipse at center, rgba(37,99,235,0.13), transparent 65%)' }}
      />
      <div className="noise-overlay pointer-events-none absolute inset-0" aria-hidden="true" />
    </>
  );
}
