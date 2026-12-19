import { Alert, Snackbar } from '@mui/material';
import { Outlet } from 'react-router-dom';
import { Header, Sidebar } from '../components/common';
import { useProductivityTimer } from '../hooks/useTimer';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearToast } from '../store/uiSlice';

export function MainLayout() {
  const dispatch = useAppDispatch();
  const toastMessage = useAppSelector((state) => state.ui.toastMessage);

  // Keeps the Redux productivity timer active across route navigation
  useProductivityTimer();

  return (
    <div className="min-h-screen bg-[#f2f4f3] p-3 sm:p-4 lg:p-5">
      <div className="mx-auto flex max-w-[1600px] items-stretch gap-4 lg:gap-5">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Header />
          <main className="min-w-0 flex-1 rounded-[24px] bg-[#f7f8f7] p-4 sm:p-6">
            <Outlet />
          </main>
        </div>
      </div>

      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={3200}
        onClose={() => dispatch(clearToast())}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => dispatch(clearToast())}
          severity="success"
          variant="filled"
          sx={{
            borderRadius: '14px',
            backgroundColor: '#135036',
            color: '#ffffff',
            fontWeight: 500,
          }}
        >
          {toastMessage}
        </Alert>
      </Snackbar>
    </div>
  );
}
