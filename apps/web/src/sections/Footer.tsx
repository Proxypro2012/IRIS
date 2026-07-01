const COLUMNS: Array<{ title: string; links: Array<[string, string]> }> = [
  {
    title: 'Product',
    links: [
      ['Risk API', '/#platform'],
      ['AI Phone Agents', '/#platform'],
      ['Autonomous Agents', '/#platform'],
      ['Pricing', '/#pricing'],
    ],
  },
  {
    title: 'Developers',
    links: [
      ['API Reference', '/docs'],
      ['Dashboard', '/dashboard'],
      ['Status', '/docs#status'],
      ['Changelog', '/docs#changelog'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About', '/#platform'],
      ['Contact', 'mailto:hello@iris.ai'],
      ['Careers', 'mailto:careers@iris.ai'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['Privacy', '/docs#privacy'],
      ['Terms', '/docs#terms'],
      ['Security', '/docs#security'],
    ],
  },
];

export function Footer(): JSX.Element {
  return (
    <footer className="border-t border-slate-800/60 bg-iris-black pb-10 pt-16" aria-label="Footer">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
          <div>
            <span className="font-display text-2xl font-semibold text-iris-white">IRIS</span>
            <p className="mt-3 max-w-[16rem] text-sm leading-relaxed text-slate-500">
              AI infrastructure for disaster response.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-slate-500">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} className="text-sm text-slate-400 hover:text-iris-white">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-slate-800/60 pt-6 font-mono text-xs text-slate-600 md:flex-row md:items-center">
          <span>© {new Date().getFullYear()} IRIS Intelligence, Inc.</span>
          <span>Built with FEMA · USGS · NOAA data</span>
        </div>
      </div>
    </footer>
  );
}
