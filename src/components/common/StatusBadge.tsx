import type { PriorityLevel, WorkStatus } from '../../types/project';

interface StatusBadgeProps {
  label: WorkStatus | PriorityLevel | string;
  size?: 'sm' | 'md';
  variant?: 'status' | 'priority' | 'neutral';
}

const STATUS_STYLES: Record<string, string> = {
  Completed: 'bg-[#e6f5ee] text-[#177246] border-[#c9ebd9]',
  'In Progress': 'bg-[#fef6e2] text-[#ad7709] border-[#f9e4b1]',
  Pending: 'bg-[#fdecec] text-[#c43838] border-[#f8cfcf]',
  'At Risk': 'bg-[#fde7e7] text-[#a92626] border-[#f5c0c0]',
};

const PRIORITY_STYLES: Record<string, string> = {
  Low: 'bg-[#eef4f1] text-[#4c6257] border-[#dce6e0]',
  Medium: 'bg-[#eaf3fb] text-[#285e8e] border-[#cce0f3]',
  High: 'bg-[#fef3e2] text-[#b46409] border-[#f8ddaf]',
  Urgent: 'bg-[#fdecec] text-[#c43838] border-[#f8cfcf]',
};

export function StatusBadge({
  label,
  size = 'sm',
  variant = 'status',
}: StatusBadgeProps) {
  const palette =
    variant === 'priority'
      ? PRIORITY_STYLES[label] ?? 'bg-[#f3f5f4] text-[#4f5d56] border-[#e2e7e4]'
      : variant === 'neutral'
      ? 'bg-[#f3f5f4] text-[#4f5d56] border-[#e2e7e4]'
      : STATUS_STYLES[label] ?? 'bg-[#f3f5f4] text-[#4f5d56] border-[#e2e7e4]';

  const sizing =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px] font-semibold'
      : 'px-3 py-1 text-xs font-semibold';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border tracking-tight transition-colors ${palette} ${sizing}`}
    >
      {label}
    </span>
  );
}
