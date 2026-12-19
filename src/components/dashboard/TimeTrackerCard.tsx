import { Tooltip } from '@mui/material';
import { Pause, Play, Square } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  resetProductivityTimer,
  showToast,
  toggleProductivityTimer,
} from '../../store/uiSlice';
import { formatElapsedTime } from '../../utils/formatters';

export function TimeTrackerCard() {
  const dispatch = useAppDispatch();
  const timerSeconds = useAppSelector((state) => state.ui.timerSeconds);
  const timerRunning = useAppSelector((state) => state.ui.timerRunning);

  const handleReset = () => {
    dispatch(resetProductivityTimer());
    dispatch(showToast('Time tracker reset to 00:00:00'));
  };

  return (
    <section className="deskflow-wave-panel flex h-full min-h-[220px] flex-col justify-between rounded-[22px] p-5 text-white shadow-[0_14px_30px_rgba(6,28,18,0.28)]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-semibold tracking-tight text-white/95">
          Time Tracker
        </h3>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
            timerRunning
              ? 'bg-emerald-400/20 text-[#9df0c2]'
              : 'bg-white/15 text-white/75'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              timerRunning ? 'animate-pulse bg-[#5ef0a0]' : 'bg-white/60'
            }`}
          />
          {timerRunning ? 'Focus' : 'Paused'}
        </span>
      </div>

      <div className="my-4 text-center">
        <p className="text-[36px] leading-none font-bold tracking-[0.04em] text-white tabular-nums sm:text-[40px]">
          {formatElapsedTime(timerSeconds)}
        </p>
        <p className="mt-2 text-xs text-white/65">Build Analytics Dashboard</p>
      </div>

      <div className="flex items-center justify-center gap-3">
        <Tooltip title={timerRunning ? 'Pause session' : 'Resume session'} arrow>
          <button
            type="button"
            onClick={() => dispatch(toggleProductivityTimer())}
            aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#135036] shadow-md transition-transform hover:scale-105 active:scale-95"
          >
            {timerRunning ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>
        </Tooltip>

        <Tooltip title="Stop and reset" arrow>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#e03d3d] text-white shadow-md transition-transform hover:scale-105 hover:bg-[#c83232] active:scale-95"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        </Tooltip>
      </div>
    </section>
  );
}
