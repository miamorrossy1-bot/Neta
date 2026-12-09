import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = cargando
  const [profile, setProfile] = useState(null);
  const [quotes, setQuotes] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [config, setConfig] = useState(null);
  const uid = session?.user?.id;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!uid) return;
    const [p, q, t, c] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.from('quotes').select('*').order('created_at', { ascending: false }),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }),
      supabase.from('app_config').select('*').eq('id', 1).maybeSingle(),
    ]);
    setProfile(p.data);
    setQuotes(q.data || []);
    setTransactions(t.data || []);
    setConfig(c.data);
  }, [uid]);

  useEffect(() => {
    if (uid) refresh();
    else { setProfile(null); setQuotes([]); setTransactions([]); setConfig(null); }
  }, [uid, refresh]);

  const value = useMemo(() => {
    const expired = profile?.plan_expires_at && new Date(profile.plan_expires_at) < new Date();
    const plan = !profile || profile.plan_type === 'Gratis' || expired ? 'Gratis' : profile.plan_type;
    const isPaid = plan !== 'Gratis' || !!profile?.is_admin;
    const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
    const monthCount = quotes.filter((q) => new Date(q.created_at) >= start).length;
    return { session, profile, quotes, transactions, config, refresh, plan, isPaid, monthCount };
  }, [session, profile, quotes, transactions, config, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
