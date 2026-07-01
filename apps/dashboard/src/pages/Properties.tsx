import type { CallRecord, Property } from '@iris/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DataTable } from '../components/DataTable';
import { Drawer, Modal, RiskBadge, StatusBadge, btnPrimary, btnSecondary, inputClass } from '../components/ui';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import { supabase } from '../lib/supabase';

export function Properties(): JSX.Element {
  const { tenant } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [selected, setSelected] = useState<Property | null>(null);
  const [selectedCalls, setSelectedCalls] = useState<CallRecord[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ address: '', zip: '', phone: '', homeValue: '', carValue: '' });

  const load = useCallback(async (): Promise<void> => {
    if (!supabase || !tenant) return;
    const { data } = await supabase
      .from('properties')
      .select('*')
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false })
      .limit(500);
    setProperties((data as Property[] | null) ?? []);
  }, [tenant]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!supabase || !selected) return;
    void supabase
      .from('calls')
      .select('*')
      .eq('property_id', selected.id)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => setSelectedCalls((data as CallRecord[] | null) ?? []));
  }, [selected]);

  const addProperty = async (): Promise<void> => {
    if (!tenant) return;
    setBusy(true);
    setNotice(null);
    try {
      await apiFetch(tenant.api_key, '/api/v1/properties', {
        method: 'POST',
        body: JSON.stringify({
          address: form.address.trim(),
          zip: form.zip.trim() || undefined,
          ownerPhone: form.phone.trim() || undefined,
          homeValue: form.homeValue ? Number(form.homeValue) : undefined,
          carValue: form.carValue ? Number(form.carValue) : undefined,
        }),
      });
      setShowAdd(false);
      setForm({ address: '', zip: '', phone: '', homeValue: '', carValue: '' });
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : t('generic.error'));
    } finally {
      setBusy(false);
    }
  };

  /** CSV import: header row address,zip,ownerPhone,homeValue,carValue. */
  const importCsv = async (file: File): Promise<void> => {
    if (!tenant) return;
    setBusy(true);
    setNotice(null);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((line) => line.trim());
      const header = (lines[0] ?? '').toLowerCase().split(',').map((h) => h.trim());
      const idx = (name: string): number => header.indexOf(name);
      let imported = 0;
      for (const line of lines.slice(1)) {
        const cols = line.split(',').map((c) => c.trim());
        const address = cols[idx('address')] ?? '';
        if (!address) continue;
        try {
          await apiFetch(tenant.api_key, '/api/v1/properties', {
            method: 'POST',
            body: JSON.stringify({
              address,
              zip: cols[idx('zip')] || undefined,
              ownerPhone: cols[idx('ownerphone')] || undefined,
              homeValue: cols[idx('homevalue')] ? Number(cols[idx('homevalue')]) : undefined,
              carValue: cols[idx('carvalue')] ? Number(cols[idx('carvalue')]) : undefined,
            }),
          });
          imported++;
        } catch {
          // Skip bad rows; continue importing the rest.
        }
      }
      setNotice(`Imported ${imported} properties.`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const columns = useMemo<ColumnDef<Property>[]>(
    () => [
      {
        header: t('properties.address'),
        accessorKey: 'address',
        cell: (info) => (info.getValue() as string | null) ?? '—',
      },
      { header: t('properties.zip'), accessorKey: 'zip', cell: (info) => (info.getValue() as string | null) ?? '—' },
      {
        header: t('properties.risk'),
        accessorKey: 'risk_score',
        cell: (info) => <RiskBadge score={info.getValue() as number | null} />,
      },
      {
        header: t('properties.phone'),
        accessorKey: 'owner_phone',
        cell: (info) => (info.getValue() as string | null) ?? '—',
      },
      {
        header: t('properties.status'),
        id: 'status',
        cell: () => (
          <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            {t('properties.active')}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-iris-navy">
          {t('properties.title')}
        </h1>
        <div className="flex gap-3">
          <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondary}>
            {t('properties.import')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            aria-label={t('properties.import')}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importCsv(file);
              e.target.value = '';
            }}
          />
          <button type="button" onClick={() => setShowAdd(true)} className={btnPrimary}>
            {t('properties.add')}
          </button>
        </div>
      </div>

      {notice && <p className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-800">{notice}</p>}

      <DataTable
        data={properties}
        columns={columns}
        onRowClick={setSelected}
        emptyMessage={t('properties.empty')}
      />

      {showAdd && (
        <Modal title={t('properties.add')} onClose={() => setShowAdd(false)}>
          <div className="space-y-3">
            <input className={inputClass} placeholder="Address *" value={form.address} aria-label={t('properties.address')} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <input className={inputClass} placeholder="ZIP" value={form.zip} aria-label={t('properties.zip')} onChange={(e) => setForm({ ...form, zip: e.target.value })} />
            <input className={inputClass} placeholder="Owner phone (+1...)" value={form.phone} aria-label={t('properties.phone')} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <div className="flex gap-3">
              <input className={inputClass} placeholder="Home value ($)" value={form.homeValue} aria-label="Home value" onChange={(e) => setForm({ ...form, homeValue: e.target.value })} />
              <input className={inputClass} placeholder="Car value ($)" value={form.carValue} aria-label="Car value" onChange={(e) => setForm({ ...form, carValue: e.target.value })} />
            </div>
            <button
              type="button"
              disabled={busy || !form.address.trim()}
              onClick={() => void addProperty()}
              className={`${btnPrimary} w-full`}
            >
              {busy ? t('generic.loading') : t('generic.save')}
            </button>
          </div>
        </Modal>
      )}

      {selected && (
        <Drawer title={t('properties.detail')} onClose={() => setSelected(null)}>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">{t('properties.address')}</dt><dd className="font-medium">{selected.address ?? '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Coordinates</dt><dd className="font-mono text-xs">{selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">{t('properties.risk')}</dt><dd><RiskBadge score={selected.risk_score ?? null} /></dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">{t('properties.phone')}</dt><dd>{selected.owner_phone ?? '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Home value</dt><dd>{selected.home_value ? `$${selected.home_value.toLocaleString()}` : '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Ownership</dt><dd>{selected.ownership_type}</dd></div>
          </dl>
          <h3 className="mb-3 mt-8 text-sm font-semibold text-slate-700">{t('properties.callHistory')}</h3>
          <ul className="space-y-2">
            {selectedCalls.length === 0 && <li className="text-sm text-slate-500">{t('calls.empty')}</li>}
            {selectedCalls.map((call) => (
              <li key={call.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <span>{call.call_type.replace('_', ' ')}</span>
                <span className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{new Date(call.created_at).toLocaleDateString()}</span>
                  <StatusBadge status={call.status} />
                </span>
              </li>
            ))}
          </ul>
        </Drawer>
      )}
    </div>
  );
}
