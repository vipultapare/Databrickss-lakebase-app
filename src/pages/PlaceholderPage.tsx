import { ArrowLeft, Construction } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@mui/material';

interface PlaceholderPageProps {
  title: string;
  description: string;
  phase?: string;
}

export function PlaceholderPage({
  title,
  description,
  phase = 'Upcoming Phase',
}: PlaceholderPageProps) {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d5ddd8] bg-white px-6 py-16 text-center">
      <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f5ee] text-[#135036]">
        <Construction className="h-7 w-7" strokeWidth={1.9} />
      </span>
      <span className="mb-2 inline-flex rounded-full border border-[#d6e7dd] bg-[#f1f8f4] px-3 py-0.5 text-[11px] font-semibold tracking-wide text-[#135036] uppercase">
        {phase}
      </span>
      <h1 className="text-2xl font-bold tracking-tight text-[#141c18]">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-[#68756e]">{description}</p>
      <Button
        variant="contained"
        startIcon={<ArrowLeft className="h-4 w-4" />}
        onClick={() => navigate('/')}
        sx={{ mt: 3.5 }}
      >
        Back to Dashboard
      </Button>
    </div>
  );
}
