import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { btnPrimary, btnSecondary } from '../components/ui';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import { requireSupabase, supabase } from '../lib/supabase';

interface UsageRow {
  day: string;
  api_calls: number;
  call_minutes: number;
}

export function SettingsApi(): JSX.Element {
  const { tenant, refreshTenant } = useAuth();
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [usage, setUsage] = useState<UsageRow[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase || !tenant) return;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
    void supabase
      .from('usage_daily')
      .select('day, api_calls, call_minutes')
      .eq('tenant_id', tenant.id)
      .gte('day', thirtyDaysAgo)
      .order('day', { ascending: true })
      .then(({ data }) => setUsage((data as UsageRow[] | null) ?? []));
  }, [tenant]);

  const rotate = async (): Promise<void> => {
    if (!tenant) return;
    if (!window.confirm(t('settings.api.rotateConfirm'))) return;
    setBusy(true);
    try {
      const supabaseClient = requireSupabase();
      const { error } = await supabaseClient.rpc('rotate_api_key', { p_tenant_id: tenant.id });
      if (error) throw new Error(error.message);
      await refreshTenant();
      setRevealed(true);
    } finally {
      setBusy(false);
    }
  };

  const masked = tenant ? `${tenant.api_key.slice(0, 8)}${'•'.repeat(24)}` : '';

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-semibold text-iris-navy">
        {t('settings.api.title')}
      </h1>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {t('settings.api.plan')}
            </p>
            <p className="mt-1 inline-block rounded-full bg-iris-electric/10 px-3 py-1 text-sm font-semibold capitalize text-iris-electric">
              {tenant?.plan ?? '—'}
            </p>
          </div>
          <a href="mailto:sales@iris.ai" className={btnSecondary}>
            {t('settings.api.upgrade')}
          </a>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            {t('settings.api.key')}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <code className="flex-1 truncate rounded-lg bg-slate-900 px-4 py-2.5 font-mono text-sm text-emerald-300">
              {revealed ? tenant?.api_key : masked}
            </code>
            <button type="button" onClick={() => setRevealed(!revealed)} className={btnSecondary}>
              {revealed ? t('settings.api.hide') : t('settings.api.reveal')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (tenant) {
                  void navigator.clipboard.writeText(tenant.api_key).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  });
                }
              }}
              className={btnSecondary}
            >
              {copied ? '✓' : t('settings.api.copy')}
            </button>
            <button type="button" disabled={busy} onClick={() => void rotate()} className={btnPrimary}>
              {t('settings.api.rotate')}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">{t('settings.api.usage')}</h2>
        {usage.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">{t('generic.never')}</p>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={usage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="api_calls" name="API calls" stroke="#2563EB" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="call_minutes" name="Call minutes" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
