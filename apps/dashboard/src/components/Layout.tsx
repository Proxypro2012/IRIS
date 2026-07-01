import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';

const NAV = [
  { to: '/', label: 'nav.home', end: true },
  { to: '/properties', label: 'nav.properties', end: false },
  { to: '/calls', label: 'nav.calls', end: false },
  { to: '/events', label: 'nav.events', end: false },
  { to: '/settings/api', label: 'nav.settings.api', end: false },
  { to: '/settings/webhooks', label: 'nav.settings.webhooks', end: false },
] as const;

export function Layout(): JSX.Element {
  const { tenant, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-iris-navy text-slate-200">
        <div className="px-6 py-6">
          <span className="font-display text-2xl font-semibold text-white">IRIS</span>
          <p className="mt-1 truncate text-xs text-slate-400">{tenant?.name ?? '—'}</p>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-iris-electric text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {t(item.label)}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => {
            void signOut().then(() => navigate('/login'));
          }}
          className="m-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 hover:bg-white/5 hover:text-white"
        >
          {t('nav.signout')}
        </button>
      </aside>
      <main className="min-w-0 flex-1 p-8">
        <Outlet />
      </main>
    </div>
  );
}
