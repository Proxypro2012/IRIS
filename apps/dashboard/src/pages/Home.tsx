import type { CallRecord, DisasterEvent } from '@iris/shared';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard, StatusBadge } from '../components/ui';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';
import { supabase } from '../lib/supabase';

const EVENT_ICONS: Record<string, string> = {
  earthquake: '🌋',
  flood: '🌊',
  wildfire: '🔥',
  tornado: '🌪️',
  hurricane: '🌀',
  severe_storm: '⛈️',
  extreme_wind: '💨',
  winter_storm: '❄️',
  heat: '🌡️',
  tsunami: '🌊',
  other: '⚠️',
};

interface EventWithCount extends DisasterEvent {
  affectedCount?: number;
}

export function Home(): JSX.Element {
  const { tenant } = useAuth();
  const [events, setEvents] = useState<EventWithCount[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [propertyCount, setPropertyCount] = useState(0);
  const [eventCount30d, setEventCount30d] = useState(0);
  const [chartData, setChartData] = useState<Array<{ type: string; count: number }>>([]);

  useEffect(() => {
    const sb = supabase;
    if (!sb || !tenant) return;
    const load = async (): Promise<void> => {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000).toISOString();
      const ninetyDaysAgo = new Date(Date.now() - 90 * 86400_000).toISOString();

      const [eventsRes, callsRes, propsRes, count30Res, events90Res] = await Promise.all([
        sb.from('events').select('*').order('detected_at', { ascending: false }).limit(20),
        sb
          .from('calls')
          .select('*')
          .eq('tenant_id', tenant.id)
          .order('created_at', { ascending: false })
          .limit(10),
        sb
          .from('properties')
          .select('id', { count: 'exact', head: true })
          .eq('tenant_id', tenant.id),
        sb
          .from('events')
          .select('id', { count: 'exact', head: true })
          .gte('detected_at', thirtyDaysAgo),
        sb.from('events').select('event_type').gte('detected_at', ninetyDaysAgo),
      ]);

      setEvents((eventsRes.data as EventWithCount[] | null) ?? []);
      setCalls((callsRes.data as CallRecord[] | null) ?? []);
      setPropertyCount(propsRes.count ?? 0);
      setEventCount30d(count30Res.count ?? 0);

      const byType = new Map<string, number>();
      for (const row of (events90Res.data as Array<{ event_type: string }> | null) ?? []) {
        byType.set(row.event_type, (byType.get(row.event_type) ?? 0) + 1);
      }
      setChartData(
        [...byType.entries()]
          .map(([type, count]) => ({ type: type.replace('_', ' '), count }))
          .sort((a, b) => b.count - a.count),
      );
    };
    void load();
  }, [tenant]);

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-semibold text-iris-navy">{t('nav.home')}</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label={t('home.apiCalls')} value={(tenant?.monthly_api_calls ?? 0).toLocaleString()} />
        <StatCard label={t('home.callMinutes')} value={(tenant?.monthly_call_minutes ?? 0).toLocaleString()} />
        <StatCard label={t('home.activeProperties')} value={propertyCount.toLocaleString()} />
        <StatCard label={t('home.eventsDetected')} value={eventCount30d.toLocaleString()} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">{t('home.liveEvents')}</h2>
          <ul className="max-h-96 space-y-3 overflow-y-auto">
            {events.length === 0 && <li className="text-sm text-slate-500">{t('events.empty')}</li>}
            {events.map((event) => (
              <li key={event.id} className="flex items-center gap-3 text-sm">
                <span className="text-lg" aria-hidden="true">
                  {EVENT_ICONS[event.event_type] ?? '⚠️'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800">
                    {(event as DisasterEvent & { title?: string }).title ??
                      `${event.event_type} — ${event.lat.toFixed(2)}, ${event.lng.toFixed(2)}`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {event.source.toUpperCase()}
                    {event.magnitude != null && ` · M${event.magnitude}`}
                    {' · '}
                    {new Date(event.detected_at).toLocaleString()}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">{t('home.recentCalls')}</h2>
          <ul className="max-h-96 space-y-3 overflow-y-auto">
            {calls.length === 0 && <li className="text-sm text-slate-500">{t('calls.empty')}</li>}
            {calls.map((call) => (
              <li key={call.id} className="flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">{call.call_type.replace('_', ' ')}</p>
                  <p className="text-xs text-slate-500">
                    {call.duration_seconds != null ? `${call.duration_seconds}s · ` : ''}
                    {new Date(call.created_at).toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={call.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">{t('home.eventsByType')}</h2>
        {chartData.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">{t('events.empty')}</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="type" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
