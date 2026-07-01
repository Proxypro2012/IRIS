import type { CallRecord, CallType, Property } from '@iris/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DataTable } from '../components/DataTable';
import { Drawer, Modal, StatusBadge, btnPrimary, inputClass } from '../components/ui';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import { supabase } from '../lib/supabase';

const CALL_TYPES: CallType[] = ['emergency_alert', 'claims_intake', 'check_in'];

export function Calls(): JSX.Element {
  const { tenant } = useAuth();
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [selected, setSelected] = useState<CallRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sinceFilter, setSinceFilter] = useState('');
  const [showDispatch, setShowDispatch] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [dispatchForm, setDispatchForm] = useState({ propertyId: '', callType: 'check_in' as CallType });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    if (!supabase || !tenant) return;
    let query = supabase
      .from('calls')
      .select('*')
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false })
      .limit(200);
    if (statusFilter) query = query.eq('status', statusFilter);
    if (typeFilter) query = query.eq('call_type', typeFilter);
    if (sinceFilter) query = query.gte('created_at', new Date(sinceFilter).toISOString());
    const { data } = await query;
    setCalls((data as CallRecord[] | null) ?? []);
  }, [tenant, statusFilter, typeFilter, sinceFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!supabase || !tenant || !showDispatch) return;
    void supabase
      .from('properties')
      .select('*')
      .eq('tenant_id', tenant.id)
      .not('owner_phone', 'is', null)
      .limit(200)
      .then(({ data }) => setProperties((data as Property[] | null) ?? []));
  }, [tenant, showDispatch]);

  const dispatch = async (): Promise<void> => {
    if (!tenant) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await apiFetch<{ callId: string; status: string; note?: string }>(
        tenant.api_key,
        '/api/v1/calls/dispatch',
        {
          method: 'POST',
          body: JSON.stringify({
            propertyId: dispatchForm.propertyId,
            callType: dispatchForm.callType,
            context: { eventType: 'manual check' },
          }),
        },
      );
      setNotice(`Call ${result.callId} → ${result.status}${result.note ? ` (${result.note})` : ''}`);
      setShowDispatch(false);
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : t('generic.error'));
    } finally {
      setBusy(false);
    }
  };

  const columns = useMemo<ColumnDef<CallRecord>[]>(
    () => [
      {
        header: t('calls.type'),
        accessorKey: 'call_type',
        cell: (info) => (info.getValue() as string).replace('_', ' '),
      },
      { header: 'Phone', accessorKey: 'phone_number' },
      {
        header: t('calls.status'),
        accessorKey: 'status',
        cell: (info) => <StatusBadge status={info.getValue() as string} />,
      },
      {
        header: t('calls.duration'),
        accessorKey: 'duration_seconds',
        cell: (info) => {
          const value = info.getValue() as number | null;
          return value != null ? `${value}s` : '—';
        },
      },
      {
        header: t('calls.created'),
        accessorKey: 'created_at',
        cell: (info) => new Date(info.getValue() as string).toLocaleString(),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-iris-navy">{t('calls.title')}</h1>
        <button type="button" onClick={() => setShowDispatch(true)} className={btnPrimary}>
          {t('calls.dispatch')}
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${inputClass} !w-44`} aria-label={t('calls.status')}>
          <option value="">All statuses</option>
          {['queued', 'pending_provider', 'in_progress', 'completed', 'failed'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={`${inputClass} !w-44`} aria-label={t('calls.type')}>
          <option value="">All types</option>
          {CALL_TYPES.map((ct) => (
            <option key={ct} value={ct}>{ct.replace('_', ' ')}</option>
          ))}
        </select>
        <input type="date" value={sinceFilter} onChange={(e) => setSinceFilter(e.target.value)} className={`${inputClass} !w-44`} aria-label="Since date" />
      </div>

      {notice && <p className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}

      <DataTable data={calls} columns={columns} onRowClick={setSelected} emptyMessage={t('calls.empty')} />

      {showDispatch && (
        <Modal title={t('calls.dispatch')} onClose={() => setShowDispatch(false)}>
          <div className="space-y-3">
            <select
              value={dispatchForm.propertyId}
              onChange={(e) => setDispatchForm({ ...dispatchForm, propertyId: e.target.value })}
              className={inputClass}
              aria-label="Property"
            >
              <option value="">Select a property…</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.address ?? `${p.lat}, ${p.lng}`} ({p.owner_phone})
                </option>
              ))}
            </select>
            <select
              value={dispatchForm.callType}
              onChange={(e) => setDispatchForm({ ...dispatchForm, callType: e.target.value as CallType })}
              className={inputClass}
              aria-label={t('calls.type')}
            >
              {CALL_TYPES.map((ct) => (
                <option key={ct} value={ct}>{ct.replace('_', ' ')}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy || !dispatchForm.propertyId}
              onClick={() => void dispatch()}
              className={`${btnPrimary} w-full`}
            >
              {busy ? t('generic.loading') : t('calls.dispatch')}
            </button>
          </div>
        </Modal>
      )}

      {selected && (
        <Drawer title={`${selected.call_type.replace('_', ' ')} — ${selected.phone_number}`} onClose={() => setSelected(null)}>
          <div className="space-y-6 text-sm">
            <div className="flex items-center gap-3">
              <StatusBadge status={selected.status} />
              {selected.duration_seconds != null && (
                <span className="text-slate-500">{selected.duration_seconds}s</span>
              )}
            </div>

            {(selected as CallRecord & { recording_url?: string | null }).recording_url && (
              <div>
                <h3 className="mb-2 font-semibold text-slate-700">{t('calls.recording')}</h3>
                <audio
                  controls
                  src={(selected as CallRecord & { recording_url?: string | null }).recording_url ?? undefined}
                  className="w-full"
                />
              </div>
            )}

            <div>
              <h3 className="mb-2 font-semibold text-slate-700">{t('calls.transcript')}</h3>
              {selected.transcript ? (
                <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-xs leading-relaxed">
                  {selected.transcript}
                </pre>
              ) : (
                <p className="text-slate-500">—</p>
              )}
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-slate-700">{t('calls.structured')}</h3>
              {selected.structured_output ? (
                <pre className="max-h-80 overflow-y-auto rounded-lg bg-slate-900 p-4 font-mono text-xs leading-relaxed text-emerald-300">
                  {JSON.stringify(selected.structured_output, null, 2)}
                </pre>
              ) : (
                <p className="text-slate-500">—</p>
              )}
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
