import { useState, useEffect, type FormEvent } from 'react';
import { KeyRound, RotateCcw, ShieldCheck, AlertCircle } from 'lucide-react';
import {
  clearDevLakebaseCredentials,
  fetchDbHealth,
  getDevLakebaseCredentials,
  setDevLakebaseCredentials,
  type DbHealthResponse,
} from '../../api/client';
import { useAppDispatch } from '../../store/hooks';
import { loadProjects } from '../../store/workspaceSlice';
import { Modal } from './Modal';

interface DevAuthModalProps {
  open: boolean;
  onClose: () => void;
  currentHealth: DbHealthResponse | null;
  onHealthUpdated: (health: DbHealthResponse | null) => void;
}

export function DevAuthModal({
  open,
  onClose,
  currentHealth,
  onHealthUpdated,
}: DevAuthModalProps) {
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const saved = getDevLakebaseCredentials();
      setEmail(saved?.email ?? '');
      setToken(saved?.token ?? '');
      setError(null);
    }
  }, [open]);

  const handleConnect = async (event: FormEvent) => {
    event.preventDefault();
    if (!token.trim()) {
      setError('Paste the OAuth token from Lakebase Connection Details.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      setDevLakebaseCredentials({ email, token });
      const health = await fetchDbHealth();
      onHealthUpdated(health);
      void dispatch(loadProjects());
    } catch (err) {
      clearDevLakebaseCredentials();
      onHealthUpdated(null);
      setError(err instanceof Error ? err.message : 'Failed to connect to Lakebase.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetCli = async () => {
    setLoading(true);
    setError(null);
    clearDevLakebaseCredentials();
    setEmail('');
    setToken('');

    try {
      const health = await fetchDbHealth();
      onHealthUpdated(health);
      void dispatch(loadProjects());
    } catch (err) {
      onHealthUpdated(null);
      setError(err instanceof Error ? err.message : 'Could not connect via Databricks CLI.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Local Lakebase User Login"
      subtitle="Paste a user's Copy OAuth token from Lakebase Connection Details to test Row-Level Security (RLS) locally."
      maxWidth="sm"
    >
      <form onSubmit={handleConnect} className="space-y-4 pt-1">
        {currentHealth ? (
          <div className="rounded-2xl border border-[#cce6d8] bg-[#f1f8f4] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#135036]">
                <ShieldCheck className="h-4 w-4" />
                Connected as {currentHealth.pgCurrentUser}
              </span>
              <span className="rounded-full bg-[#135036] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-white">
                {currentHealth.appRole ?? 'no app_role'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#3b5246]">
              RLS visible: <strong>{currentHealth.visibleProjectsCount}</strong> projects,{' '}
              <strong>{currentHealth.visibleTasksCount}</strong> tasks
            </p>
            {currentHealth.visibleProjects.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {currentHealth.visibleProjects.map((proj) => (
                  <span
                    key={proj.code}
                    className="rounded-lg border border-[#d6e9df] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1c3328]"
                  >
                    {proj.code}: {proj.name}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#f5c6c6] bg-[#fdf2f2] p-3 text-xs text-[#a82424]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div>
          <label
            htmlFor="dev-lakebase-email"
            className="mb-1.5 block text-xs font-semibold text-[#2d3b34]"
          >
            Role Email (optional if token includes email)
          </label>
          <input
            id="dev-lakebase-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. vipultapare12@gmail.com"
            className="w-full rounded-xl border border-[#dce3df] bg-[#f9fbfa] px-3.5 py-2.5 text-sm text-[#141c18] outline-none transition-colors focus:border-[#135036] focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="dev-lakebase-token"
            className="mb-1.5 block text-xs font-semibold text-[#2d3b34]"
          >
            Lakebase OAuth Token (from &quot;Copy OAuth token&quot;)
          </label>
          <textarea
            id="dev-lakebase-token"
            rows={4}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste the 1-hour Lakebase OAuth token here..."
            className="w-full rounded-xl border border-[#dce3df] bg-[#f9fbfa] px-3.5 py-2.5 font-mono text-xs text-[#141c18] outline-none transition-colors focus:border-[#135036] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleResetCli}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce3df] bg-white px-3.5 py-2 text-xs font-semibold text-[#414e47] transition-colors hover:bg-[#f4f6f5] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Use CLI Default
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#5e6b64] hover:bg-[#f4f6f5]"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#135036] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0f402b] disabled:opacity-50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {loading ? 'Connecting...' : 'Connect & Verify RLS'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
