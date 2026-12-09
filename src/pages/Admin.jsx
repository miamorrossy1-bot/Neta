import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';

export default function Admin() {
  const { profile, config, refresh } = useApp();
  const [cfg, setCfg] = useState({ bank_info_transfer: '', admin_whatsapp_phone: '', paypal_subscription_url: '' });
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    if (config) setCfg({
      bank_info_transfer: config.bank_info_transfer || '',
      admin_whatsapp_phone: config.admin_whatsapp_phone || '',
      paypal_subscription_url: config.paypal_subscription_url || '',
    });
  }, [config]);

  const loadPayments = useCallback(async () => {
    const { data } = await supabase.from('subscription_payments').select('*').eq('status', 'Pendiente').order('created_at', { ascending: false });
    setPayments(data || []);
  }, []);

  useEffect(() => { if (profile?.is_admin) loadPayments(); }, [profile, loadPayments]);

  useEffect(() => {
    if (!profile?.is_admin || q.trim().length < 2) { setUsers([]); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.from('profiles').select('id,email,business_name,plan_type,plan_expires_at').ilike('email', `%${q.trim()}%`).limit(10);
      setUsers(data || []);
    }, 300);
    return () => clearTimeout(t);
  }, [q, profile]);

  if (!profile) return null;
  if (!profile.is_admin) return <Navigate to="/" replace />;

  const saveCfg = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('app_config').update(cfg).eq('id', 1);
    setMsg(error ? error.message : 'Configuración guardada');
    if (!error) refresh();
  };

  const activate = async (id) => {
    setBusy(id);
    const { error } = await supabase.rpc('activate_founder', { p_payment_id: id });
    setBusy(null);
    if (error) return alert(error.message);
    await Promise.all([loadPayments(), refresh()]);
  };

  const shown = q.trim() ? payments.filter((p) => (p.user_email || '').toLowerCase().includes(q.trim().toLowerCase())) : payments;
  const set = (k) => (e) => setCfg({ ...cfg, [k]: e.target.value });

  return (
    <div className="px-5 space-y-6">
      <h1 className="text-xl font-bold">Panel admin</h1>

      <form onSubmit={saveCfg} className="card p-4 space-y-4">
        <p className="text-sm font-bold">Datos de cobro</p>
        <div><label className="label">Datos de transferencia bancaria</label><textarea className="input" rows={4} value={cfg.bank_info_transfer} onChange={set('bank_info_transfer')} /></div>
        <div><label className="label">WhatsApp del admin</label><input className="input" type="tel" value={cfg.admin_whatsapp_phone} onChange={set('admin_whatsapp_phone')} /></div>
        <div><label className="label">URL de suscripción PayPal</label><input className="input" type="url" value={cfg.paypal_subscription_url} onChange={set('paypal_subscription_url')} /></div>
        {msg && <p className="text-sm text-slate-600">{msg}</p>}
        <button className="btn-primary w-full">Guardar configuración</button>
        <p className="text-xs text-slate-400">Cupos Fundador restantes: {config?.founder_spots_remaining ?? '—'}</p>
      </form>

      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input !pl-10" placeholder="Buscar usuario por correo" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {users.length > 0 && (
        <div className="card divide-y divide-line">
          {users.map((u) => (
            <div key={u.id} className="p-4 text-sm">
              <p className="font-semibold">{u.email}</p>
              <p className="text-xs text-slate-400">
                {u.business_name || 'Sin negocio'} · {u.plan_type}
                {u.plan_expires_at ? ` · vence ${new Date(u.plan_expires_at).toLocaleDateString('es-DO')}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}

      <section>
        <h2 className="text-sm font-bold mb-3">Pagos pendientes ({shown.length})</h2>
        {shown.length === 0 ? (
          <div className="card p-5 text-sm text-slate-400 text-center">No hay pagos pendientes.</div>
        ) : (
          <div className="space-y-3">
            {shown.map((p) => (
              <div key={p.id} className="card p-4 space-y-3">
                <div>
                  <p className="font-semibold">{p.user_email}</p>
                  <p className="text-xs text-slate-400">{p.method} · RD$ {Number(p.amount || 0).toLocaleString('es-DO')} · {new Date(p.created_at).toLocaleDateString('es-DO')}</p>
                </div>
                <button className="btn-green w-full" disabled={busy === p.id} onClick={() => activate(p.id)}>
                  {busy === p.id ? 'Activando…' : 'Activar Plan Fundador (30 días)'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
