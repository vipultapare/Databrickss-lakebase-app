import { ArrowUpRight, TrendingUp } from 'lucide-react';
import { Tooltip } from '@mui/material';

interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  trendValue?: string;
  variant?: 'hero' | 'default';
  onAction?: () => void;
  actionTooltip?: string;
}

export function DashboardCard({
  title,
  value,
  subtitle,
  trendValue,
  variant = 'default',
  onAction,
  actionTooltip = 'View details',
}: DashboardCardProps) {
  const isHero = variant === 'hero';

  return (
    <div
      onClick={onAction}
      role={onAction ? 'button' : undefined}
      tabIndex={onAction ? 0 : undefined}
      onKeyDown={
        onAction
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAction();
              }
            }
          : undefined
      }
      className={`group flex flex-col justify-between p-5 select-none ${
        onAction ? 'cursor-pointer' : ''
      } ${isHero ? 'deskflow-hero-card text-white' : 'deskflow-card deskflow-card-interactive'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`text-[15px] font-medium tracking-tight ${
            isHero ? 'text-white/95' : 'text-[#1c2621]'
          }`}
        >
          {title}
        </span>

        <Tooltip title={actionTooltip} placement="top" arrow>
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
              isHero
                ? 'border-white/15 bg-white text-[#135036]'
                : 'border-[#dde3df] bg-white text-[#1c2621] group-hover:border-[#135036] group-hover:text-[#135036]'
            }`}
          >
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
          </span>
        </Tooltip>
      </div>

      <div
        className={`mt-4 text-[40px] leading-none font-bold tracking-[-0.03em] tabular-nums ${
          isHero ? 'text-white' : 'text-[#141c18]'
        }`}
      >
        {value}
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs">
        {trendValue ? (
          <span
            className={`inline-flex items-center gap-0.5 rounded-[6px] border px-1.5 py-0.5 text-[11px] font-semibold ${
              isHero
                ? 'border-emerald-300/35 bg-emerald-400/20 text-[#9df0c2]'
                : 'border-[#d8e8de] bg-[#eff7f2] text-[#1a7a4c]'
            }`}
          >
            {trendValue}
            <TrendingUp className="h-2.5 w-2.5" strokeWidth={2.5} />
          </span>
        ) : null}
        <span className={isHero ? 'text-[#9fdcb9]' : 'text-[#68756e]'}>{subtitle}</span>
      </div>
    </div>
  );
}
