import type { Session } from '@supabase/supabase-js';
import type { Tenant } from '@iris/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from './supabase';

interface AuthState {
  session: Session | null;
  tenant: Tenant | null;
  loading: boolean;
  refreshTenant: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  session: null,
  tenant: null,
  loading: true,
  refreshTenant: async () => undefined,
  signOut: async () => undefined,
});

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [session, setSession] = useState<Session | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTenant = useCallback(async (userId: string | undefined) => {
    if (!supabase || !userId) {
      setTenant(null);
      return;
    }
    const { data } = await supabase
      .from('tenants')
      .select('*')
      .eq('auth_user_id', userId)
      .maybeSingle();
    setTenant((data as Tenant | null) ?? null);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    void supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadTenant(data.session?.user.id);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, next) => {
      setSession(next);
      await loadTenant(next?.user.id);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadTenant]);

  const value = useMemo<AuthState>(
    () => ({
      session,
      tenant,
      loading,
      refreshTenant: () => loadTenant(session?.user.id),
      signOut: async () => {
        await supabase?.auth.signOut();
        setTenant(null);
      },
    }),
    [session, tenant, loading, loadTenant],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthState => useContext(AuthContext);
