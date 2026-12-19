import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { tickProductivityTimer } from '../store/uiSlice';

/**
 * Keeps the Redux-backed productivity timer ticking smoothly across route transitions.
 */
export function useProductivityTimer() {
  const dispatch = useAppDispatch();
  const isRunning = useAppSelector((state) => state.ui.timerRunning);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      dispatch(tickProductivityTimer());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [dispatch, isRunning]);
}
