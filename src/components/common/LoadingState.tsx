import { CircularProgress, Skeleton } from '@mui/material';

interface LoadingStateProps {
  variant?: 'spinner' | 'table' | 'cards';
  rows?: number;
  label?: string;
}

export function LoadingState({
  variant = 'spinner',
  rows = 5,
  label = 'Loading data...',
}: LoadingStateProps) {
  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="deskflow-card p-5">
            <div className="flex items-center justify-between">
              <Skeleton variant="text" width="48%" height={22} />
              <Skeleton variant="circular" width={32} height={32} />
            </div>
            <Skeleton variant="text" width="38%" height={56} sx={{ mt: 1 }} />
            <Skeleton variant="text" width="65%" height={18} sx={{ mt: 1 }} />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="space-y-3 py-2">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 rounded-xl border border-[#f0f2f1] px-4 py-3"
          >
            <Skeleton variant="rounded" width={64} height={18} />
            <Skeleton variant="text" width="34%" height={20} />
            <Skeleton variant="circular" width={28} height={28} />
            <Skeleton variant="rounded" width={82} height={22} sx={{ ml: 'auto' }} />
            <Skeleton variant="rounded" width={64} height={22} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <CircularProgress size={30} thickness={4} sx={{ color: '#135036' }} />
      <p className="text-sm font-medium text-[#68756e]">{label}</p>
    </div>
  );
}
