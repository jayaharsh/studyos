type ProgressTone = 'brand' | 'ok' | 'warn' | 'danger' | 'ink';
type ProgressSize = 'xs' | 'sm' | 'md';

interface ProgressBarProps {
  value?: number;
  max?: number;
  tone?: ProgressTone;
  size?: ProgressSize;
  showValue?: boolean;
  className?: string;
}

const HEIGHTS: Record<ProgressSize, string> = { xs: 'h-1', sm: 'h-1.5', md: 'h-2' };
const FILLS: Record<ProgressTone, string> = {
  brand:  'bg-brand',
  ok:     'bg-ok',
  warn:   'bg-warn',
  danger: 'bg-danger',
  ink:    'bg-ink/80',
};

export function ProgressBar({ value = 0, max = 100, tone = 'brand', size = 'sm', showValue = false, className = '' }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className={`flex-1 bg-white/[0.05] rounded-full overflow-hidden ${HEIGHTS[size]}`}>
        <div className={`${FILLS[tone]} h-full rounded-full transition-[width] duration-500`} style={{ width: `${pct}%` }} />
      </div>
      {showValue ? (
        <span className="text-[11px] text-ink3 ring-num tabular-nums">{Math.round(pct)}%</span>
      ) : null}
    </div>
  );
}
