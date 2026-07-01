import type { DisasterEvent } from '@iris/shared';
import type { ColumnDef } from '@tanstack/react-table';
import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DataTable } from '../components/DataTable';
import { btnSecondary } from '../components/ui';
import { t } from '../lib/i18n';
import { supabase } from '../lib/supabase';

const TYPE_COLORS: Record<string, string> = {
  earthquake: '#ef4444',
  wildfire: '#f59e0b',
  flood: '#3b82f6',
  tornado: '#8b5cf6',
  hurricane: '#ec4899',
  severe_storm: '#6366f1',
  extreme_wind: '#14b8a6',
  winter_storm: '#0ea5e9',
  heat: '#f97316',
  tsunami: '#06b6d4',
  other: '#64748b',
};

type EventRow = DisasterEvent & { title?: string | null };

export function Events(): JSX.Element {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [view, setView] = useState<'map' | 'table'>('map');
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!supabase) return;
    void supabase
      .from('events')
      .select('*')
      .order('detected_at', { ascending: false })
      .limit(300)
      .then(({ data }) => setEvents((data as EventRow[] | null) ?? []));
  }, []);

  useEffect(() => {
    if (view !== 'map' || !mapRef.current) return;
    const map = L.map(mapRef.current, { scrollWheelZoom: true }).setView([39.5, -98.35], 4);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 18,
    }).addTo(map);

    for (const event of events) {
      const color = TYPE_COLORS[event.event_type] ?? '#64748b';
      const marker = L.circleMarker([event.lat, event.lng], {
        radius: 7,
        color,
        fillColor: color,
        fillOpacity: 0.7,
        weight: 1.5,
      }).addTo(map);
      marker.bindPopup(
        `<strong>${event.title ?? event.event_type}</strong><br/>` +
          `${event.source.toUpperCase()}${event.magnitude != null ? ` · M${event.magnitude}` : ''}<br/>` +
          `${new Date(event.detected_at).toLocaleString()}<br/>` +
          `${event.radius_miles != null ? `Radius: ${Math.round(event.radius_miles)} mi` : ''}`,
      );
      if (event.radius_miles != null && event.radius_miles > 0) {
        L.circle([event.lat, event.lng], {
          radius: event.radius_miles * 1609.34,
          color,
          weight: 1,
          opacity: 0.3,
          fillOpacity: 0.05,
        }).addTo(map);
      }
    }

    leafletRef.current = map;
    return () => {
      map.remove();
      leafletRef.current = null;
    };
  }, [view, events]);

  const columns = useMemo<ColumnDef<EventRow>[]>(
    () => [
      {
        header: 'Event',
        accessorKey: 'title',
        cell: (info) => (info.getValue() as string | null) ?? info.row.original.event_type,
      },
      { header: t('events.source'), accessorKey: 'source', cell: (info) => (info.getValue() as string).toUpperCase() },
      { header: t('calls.type'), accessorKey: 'event_type', cell: (info) => (info.getValue() as string).replace('_', ' ') },
      {
        header: t('events.magnitude'),
        accessorKey: 'magnitude',
        cell: (info) => {
          const m = info.getValue() as number | null;
          return m != null ? `M${m}` : '—';
        },
      },
      {
        header: t('events.detected'),
        accessorKey: 'detected_at',
        cell: (info) => new Date(info.getValue() as string).toLocaleString(),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-iris-navy">{t('events.title')}</h1>
        <button
          type="button"
          onClick={() => setView(view === 'map' ? 'table' : 'map')}
          className={btnSecondary}
        >
          {view === 'map' ? t('events.table') : t('events.map')}
        </button>
      </div>

      {view === 'map' ? (
        <div ref={mapRef} className="h-[36rem] overflow-hidden rounded-xl border border-slate-200" />
      ) : (
        <DataTable data={events} columns={columns} emptyMessage={t('events.empty')} />
      )}
    </div>
  );
}
