interface ProgressBarProps {
  value: number;
  label?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
  tone?: 'emerald' | 'forest' | 'mint';
}

const TONE_FILL: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  emerald: 'bg-[#1c7c50]',
  forest: 'bg-[#135036]',
  mint: 'bg-[#56b685]',
};

export function ProgressBar({
  value,
  label,
  showValue = false,
  size = 'sm',
  tone = 'emerald',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const heightClass = size === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div className="w-full">
      {label || showValue ? (
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-[#68756e]">{label}</span>
          {showValue ? (
            <span className="font-semibold text-[#141c18] tabular-nums">{clamped}%</span>
          ) : null}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full overflow-hidden rounded-full bg-[#e9eeeb] ${heightClass}`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${TONE_FILL[tone]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
