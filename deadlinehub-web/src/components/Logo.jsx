export default function Logo({ size = 'md' }) {
  if (size === 'icon') {
    return (
      <span
        aria-hidden="true"
        className="inline-grid h-9 w-9 shrink-0 place-items-center rounded-control border border-line-strong bg-surface font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-accent-text"
      >
        D
      </span>
    );
  }

  const isSmall = size === 'sm';

  return (
    <span
      className={`inline-flex shrink-0 items-baseline gap-1 whitespace-nowrap ${
        isSmall ? 'text-lg' : 'text-2xl'
      }`}
    >
      <span className="font-display font-semibold leading-none tracking-[-0.04em] text-ink-primary">
        Deadline
      </span>
      <span className="font-sans text-[0.58em] font-bold uppercase tracking-[0.14em] text-accent-text">
        Hub
      </span>
    </span>
  );
}
