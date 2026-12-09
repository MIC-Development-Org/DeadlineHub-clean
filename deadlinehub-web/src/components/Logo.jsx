export default function Logo({ size = 'md' }) {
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
