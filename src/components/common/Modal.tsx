import type { ReactNode } from 'react';
import { Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: 'xs' | 'sm' | 'md';
  children: ReactNode;
  actions?: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'sm',
  children,
  actions,
}: ModalProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={maxWidth}
      slotProps={{
        backdrop: {
          sx: {
            backdropFilter: 'blur(4px)',
            backgroundColor: 'rgba(15, 28, 22, 0.35)',
          },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          padding: '22px 24px 12px',
        }}
      >
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#141c18]">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs font-normal text-[#68756e]">{subtitle}</p>
          ) : null}
        </div>
        <IconButton
          onClick={onClose}
          size="small"
          aria-label="Close modal"
          sx={{
            border: '1px solid #e6ebe8',
            borderRadius: '9999px',
            color: '#5c6862',
            '&:hover': { backgroundColor: '#f2f5f3', color: '#141c18' },
          }}
        >
          <X className="h-4 w-4" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ padding: '10px 24px 20px' }}>{children}</DialogContent>

      {actions ? (
        <DialogActions
          sx={{
            padding: '14px 24px 20px',
            borderTop: '1px solid #eff2f0',
            gap: 1,
          }}
        >
          {actions}
        </DialogActions>
      ) : null}
    </Dialog>
  );
}
