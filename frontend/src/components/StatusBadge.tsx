import type { SafetyStatus } from '../types';

export function StatusBadge({
  status,
  size = 'md',
}: {
  status: SafetyStatus;
  size?: 'sm' | 'md' | 'lg';
}) {
  const styles: Record<SafetyStatus, string> = {
    SAFE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-emerald-500/10',
    WARNING: 'bg-amber-500/15 text-amber-300 border-amber-500/40 shadow-amber-500/15',
    DANGER: 'bg-red-500/20 text-red-300 border-red-500/60 shadow-red-500/25 animate-pulse',
  };

  const dotColors: Record<SafetyStatus, string> = {
    SAFE: 'bg-emerald-400',
    WARNING: 'bg-amber-400',
    DANGER: 'bg-red-500',
  };

  const sizeClass =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs'
      : size === 'lg'
        ? 'px-4 py-1.5 text-sm font-bold tracking-wider'
        : 'px-3 py-1 text-xs font-semibold';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border shadow-sm ${styles[status]} ${sizeClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotColors[status]}`} />
      {status}
    </span>
  );
}
