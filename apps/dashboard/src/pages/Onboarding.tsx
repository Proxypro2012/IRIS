import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { apiFetch } from '../lib/api';
import { t } from '../lib/i18n';
import { requireSupabase } from '../lib/supabase';
import { btnPrimary, btnSecondary, inputClass } from '../components/ui';

/** Three-step first-login flow: workspace name → first property → webhook. */
export function Onboarding(): JSX.Element {
  const navigate = useNavigate();
  const { session, tenant, refreshTenant } = useAuth();
  const [step, setStep] = useState(tenant ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [workspaceName, setWorkspaceName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');

  const run = async (fn: () => Promise<void>): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('generic.error'));
    } finally {
      setBusy(false);
    }
  };

  const createWorkspace = (): Promise<void> =>
    run(async () => {
      const supabase = requireSupabase();
      const { error: err } = await supabase.from('tenants').insert({
        name: workspaceName.trim() || 'My Workspace',
        auth_user_id: session?.user.id,
      });
      if (err) throw new Error(err.message);
      await refreshTenant();
      setStep(1);
    });

  const registerProperty = (): Promise<void> =>
    run(async () => {
      if (!tenant) throw new Error('Workspace missing — go back a step.');
      if (address.trim()) {
        await apiFetch(tenant.api_key, '/api/v1/properties', {
          method: 'POST',
          body: JSON.stringify({
            address: address.trim(),
            ownerPhone: phone.trim() || undefined,
          }),
        });
      }
      setStep(2);
    });

  const addWebhook = (): Promise<void> =>
    run(async () => {
      if (!tenant) throw new Error('Workspace missing — go back a step.');
      if (webhookUrl.trim()) {
        await apiFetch(tenant.api_key, '/api/v1/webhooks', {
          method: 'POST',
          body: JSON.stringify({ url: webhookUrl.trim() }),
        });
      }
      await finishOnboarding();
    });

  const finishOnboarding = async (): Promise<void> => {
    const supabase = requireSupabase();
    if (tenant) {
      await supabase
        .from('tenants')
        .update({ onboarded_at: new Date().toISOString() })
        .eq('id', tenant.id);
    }
    navigate('/');
  };

  const steps = [t('onboarding.step1'), t('onboarding.step2'), t('onboarding.step3')];

  return (
    <div className="flex min-h-screen items-center justify-center bg-iris-navy px-6">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
        <h1 className="font-display text-2xl font-semibold text-iris-navy">
          {t('onboarding.title')}
        </h1>
        <ol className="mt-6 flex gap-2" aria-label="Setup progress">
          {steps.map((label, i) => (
            <li
              key={label}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-iris-electric' : 'bg-slate-200'}`}
              aria-current={i === step ? 'step' : undefined}
            />
          ))}
        </ol>
        <p className="mt-4 text-sm font-medium text-slate-700">{steps[step]}</p>

        <div className="mt-6 space-y-4">
          {step === 0 && (
            <>
              <input
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder={t('onboarding.workspaceName')}
                aria-label={t('onboarding.workspaceName')}
                className={inputClass}
              />
              <button
                type="button"
                disabled={busy || !workspaceName.trim()}
                onClick={() => void createWorkspace()}
                className={`${btnPrimary} w-full`}
              >
                {t('onboarding.next')}
              </button>
            </>
          )}

          {step === 1 && (
            <>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="123 Main St, Los Angeles CA"
                aria-label={t('properties.address')}
                className={inputClass}
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+13105551234 (optional)"
                aria-label={t('properties.phone')}
                className={inputClass}
              />
              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(2)} className={`${btnSecondary} flex-1`}>
                  {t('onboarding.skip')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void registerProperty()}
                  className={`${btnPrimary} flex-1`}
                >
                  {t('onboarding.next')}
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <input
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-app.com/webhooks/iris"
                aria-label={t('settings.webhooks.url')}
                className={inputClass}
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => void finishOnboarding()}
                  className={`${btnSecondary} flex-1`}
                >
                  {t('onboarding.skip')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void addWebhook()}
                  className={`${btnPrimary} flex-1`}
                >
                  {t('onboarding.finish')}
                </button>
              </div>
            </>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
