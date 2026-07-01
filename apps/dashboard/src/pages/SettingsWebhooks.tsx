import type { WebhookEndpoint, WebhookEventType } from '@iris/shared';
import { useCallback, useEffect, useState } from 'react';
import { Modal, btnPrimary, btnSecondary, inputClass } from '../components/ui';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import { supabase } from '../lib/supabase';

const ALL_EVENTS: WebhookEventType[] = ['event.detected', 'call.completed', 'claim.filed'];

type WebhookRow = Omit<WebhookEndpoint, 'secret'> & { secret?: string };

export function SettingsWebhooks(): JSX.Element {
  const { tenant } = useAuth();
  const [webhooks, setWebhooks] = useState<WebhookRow[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [url, setUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<WebhookEventType[]>([...ALL_EVENTS]);
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    if (!supabase || !tenant) return;
    const { data } = await supabase
      .from('webhooks')
      .select('id, tenant_id, url, events, last_delivery_status, last_delivery_at, created_at')
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false });
    setWebhooks((data as WebhookRow[] | null) ?? []);
  }, [tenant]);

  useEffect(() => {
    void load();
  }, [load]);

  const addWebhook = async (): Promise<void> => {
    if (!tenant) return;
    setBusy(true);
    setNotice(null);
    try {
      const created = await apiFetch<{ secret: string }>(tenant.api_key, '/api/v1/webhooks', {
        method: 'POST',
        body: JSON.stringify({ url: url.trim(), events: selectedEvents }),
      });
      setNewSecret(created.secret);
      setUrl('');
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : t('generic.error'));
    } finally {
      setBusy(false);
    }
  };

  const removeWebhook = async (id: string): Promise<void> => {
    if (!tenant) return;
    await apiFetch(tenant.api_key, `/api/v1/webhooks/${id}`, { method: 'DELETE' });
    await load();
  };

  /** Test delivery: POSTs a sample payload to the endpoint from the browser. */
  const testWebhook = async (hook: WebhookRow): Promise<void> => {
    setNotice(null);
    try {
      const res = await fetch(hook.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'event.detected',
          test: true,
          createdAt: new Date().toISOString(),
          data: { event: { type: 'earthquake', magnitude: 5.8, lat: 34.16, lng: -118.13 } },
        }),
      });
      setNotice(`Test delivery → ${res.status} ${res.statusText}`);
    } catch {
      setNotice('Test delivery failed — endpoint unreachable from this browser (CORS or network).');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-iris-navy">
          {t('settings.webhooks.title')}
        </h1>
        <button
          type="button"
          onClick={() => {
            setShowAdd(true);
            setNewSecret(null);
          }}
          className={btnPrimary}
        >
          {t('settings.webhooks.add')}
        </button>
      </div>

      {notice && <p className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}

      {webhooks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          {t('settings.webhooks.empty')}
        </div>
      ) : (
        <ul className="space-y-3">
          {webhooks.map((hook) => (
            <li
              key={hook.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-sm text-slate-800">{hook.url}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {hook.events.join(' · ')}
                  {' — '}
                  {t('settings.webhooks.lastDelivery')}:{' '}
                  {hook.last_delivery_status
                    ? `${hook.last_delivery_status} (${new Date(hook.last_delivery_at!).toLocaleString()})`
                    : t('generic.never')}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => void testWebhook(hook)} className={btnSecondary}>
                  {t('settings.webhooks.test')}
                </button>
                <button
                  type="button"
                  onClick={() => void removeWebhook(hook.id)}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  {t('generic.delete')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showAdd && (
        <Modal title={t('settings.webhooks.add')} onClose={() => setShowAdd(false)}>
          {newSecret ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">{t('settings.webhooks.secret')}</p>
              <code className="block break-all rounded-lg bg-slate-900 px-4 py-3 font-mono text-sm text-emerald-300">
                {newSecret}
              </code>
              <button type="button" onClick={() => setShowAdd(false)} className={`${btnPrimary} w-full`}>
                {t('generic.close')}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-app.com/webhooks/iris"
                aria-label={t('settings.webhooks.url')}
                className={inputClass}
              />
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-700">
                  {t('settings.webhooks.events')}
                </legend>
                <div className="space-y-2">
                  {ALL_EVENTS.map((eventType) => (
                    <label key={eventType} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedEvents.includes(eventType)}
                        onChange={(e) =>
                          setSelectedEvents(
                            e.target.checked
                              ? [...selectedEvents, eventType]
                              : selectedEvents.filter((ev) => ev !== eventType),
                          )
                        }
                      />
                      <code className="font-mono text-xs">{eventType}</code>
                    </label>
                  ))}
                </div>
              </fieldset>
              <button
                type="button"
                disabled={busy || !url.trim() || selectedEvents.length === 0}
                onClick={() => void addWebhook()}
                className={`${btnPrimary} w-full`}
              >
                {busy ? t('generic.loading') : t('generic.save')}
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
