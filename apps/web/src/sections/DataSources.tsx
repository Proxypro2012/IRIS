const SOURCES = [
  'FEMA NRI',
  'USGS Earthquake Hazards',
  'NOAA Weather Alerts',
  'NWS Active Alerts',
  'CAL FIRE',
  'US Census ACS',
  'OpenStreetMap',
  'TensorFlow.js',
];

export function DataSources(): JSX.Element {
  const loop = [...SOURCES, ...SOURCES];
  return (
    <section className="border-y border-slate-800/60 bg-iris-deep py-12" aria-label="Data sources">
      <p className="mb-8 text-center font-mono text-xs uppercase tracking-[0.3em] text-slate-500">
        Built on authoritative data
      </p>
      <div className="overflow-hidden" aria-hidden="true">
        <div className="marquee-track flex w-max items-center gap-12 whitespace-nowrap">
          {loop.map((source, i) => (
            <span key={`${source}-${i}`} className="flex items-center gap-12">
              <span className="font-display text-lg font-medium text-slate-400">{source}</span>
              <span className="text-iris-electric">·</span>
            </span>
          ))}
        </div>
      </div>
      <ul className="sr-only">
        {SOURCES.map((source) => (
          <li key={source}>{source}</li>
        ))}
      </ul>
    </section>
  );
}
