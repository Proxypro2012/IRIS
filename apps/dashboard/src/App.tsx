import { Navigate, Route, BrowserRouter, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth } from './lib/auth';
import { t } from './lib/i18n';
import { Calls } from './pages/Calls';
import { Events } from './pages/Events';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Onboarding } from './pages/Onboarding';
import { Properties } from './pages/Properties';
import { SettingsApi } from './pages/SettingsApi';
import { SettingsWebhooks } from './pages/SettingsWebhooks';

function Protected({ children }: { children: JSX.Element }): JSX.Element {
  const { session, tenant, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        {t('generic.loading')}
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  if (!tenant) return <Navigate to="/onboarding" replace />;
  return children;
}

export default function App(): JSX.Element {
  return (
    <BrowserRouter basename="/dashboard">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Login />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route path="/" element={<Home />} />
          <Route path="/properties" element={<Properties />} />
          <Route path="/calls" element={<Calls />} />
          <Route path="/events" element={<Events />} />
          <Route path="/settings/api" element={<SettingsApi />} />
          <Route path="/settings/webhooks" element={<SettingsWebhooks />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
