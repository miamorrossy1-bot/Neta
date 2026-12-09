import { useEffect, useState } from 'react';
import { LogOut, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import SubscriptionModal from '../components/SubscriptionModal';

export default function Profile() {
  const { profile, session, plan, isPaid, refresh } = useApp();
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [paywall, setPaywall] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setF({
      business_name: profile.business_name || '',
      whatsapp_phone: profile.whatsapp_phone || '',
      currency_symbol: profile.currency_symbol || 'RD$',
      materials_pct: profile.materials_pct,
      fixed_expenses_pct: profile.fixed_expenses_pct,
      logo_url: profile.logo_url || '',
      brand_color: profile.brand_color || '#0F172A',
    });
  }, [profile]);

  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg('');
    const patch = {
      business_name: f.business_name.trim(),
      whatsapp_phone: f.whatsapp_phone.trim(),
      currency_symbol: f.currency_symbol.trim() || 'RD$',
      materials_pct: Math.min(100, Math.max(0, parseInt(f.materials_pct) || 0)),
      fixed_expenses_pct: Math.min(100, Math.max(0, parseInt(f.fixed_expenses_pct) || 0)),
    };
    if (isPaid) { patch.logo_url = f.logo_url.trim() || null; patch.brand_color = f.brand_color; }
    const { error } = await supabase.from('profiles').update(patch).eq('id', session.user.id);
    setSaving(false);
    setMsg(error ? error.message : 'Cambios guardados');
    if (!error) refresh();
  };

  const expiry = profile.plan_expires_at ? new Date(profile.plan_expires_at).toLocaleDateString('es-DO') : null;

  return (
    <form onSubmit={save} className="px-5 space-y-6">
      <h1 className="text-xl font-bold">Perfil y plan</h1>

      <section className="card p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">{session.user.email}</p>
          <p className="font-bold text-lg">Plan {plan}</p>
          {plan !== 'Gratis' && expiry && <p className="text-xs text-slate-400">Vence el {expiry}</p>}
        </div>
        <button type="button" className="btn-primary !py-2.5" onClick={() => setPaywall(true)}>
          {plan === 'Gratis' ? 'Mejorar plan' : 'Renovar'}
        </button>
      </section>

      <section className="card p-4 space-y-4">
        <div><label className="label">Nombre comercial</label><input className="input" value={f.business_name} onChange={set('business_name')} /></div>
        <div><label className="label">Tu WhatsApp</label><input className="input" type="tel" value={f.whatsapp_phone} onChange={set('whatsapp_phone')} /></div>
        <div><label className="label">Símbolo de moneda</label><input className="input" value={f.currency_symbol} onChange={set('currency_symbol')} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">% Materiales</label><input className="input" type="number" min="0" max="100" value={f.materials_pct} onChange={set('materials_pct')} /></div>
          <div><label className="label">% Gastos fijos</label><input className="input" type="number" min="0" max="100" value={f.fixed_expenses_pct} onChange={set('fixed_expenses_pct')} /></div>
        </div>
        <p className="text-xs text-slate-400">El % de gastos fijos se aparta de tu ganancia cada vez que cobras una cotización.</p>
      </section>

      <section className="card p-4 space-y-4">
        <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
          {!isPaid && <Lock size={13} />} MARCA (Fundador / Pro)
        </p>
        <div><label className="label">URL de tu logo</label><input className="input" disabled={!isPaid} placeholder="https://…" value={f.logo_url} onChange={set('logo_url')} /></div>
        <div className="flex items-center gap-3">
          <label className="label !mb-0">Color de marca</label>
          <input type="color" disabled={!isPaid} value={f.brand_color} onChange={set('brand_color')} className="h-10 w-14 rounded-lg border border-line bg-white" />
        </div>
      </section>

      {msg && <p className="text-sm text-slate-600">{msg}</p>}
      <button className="btn-primary w-full" disabled={saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</button>
      <button type="button" className="btn-ghost w-full" onClick={() => supabase.auth.signOut()}><LogOut size={16} /> Cerrar sesión</button>
      <SubscriptionModal open={paywall} onClose={() => setPaywall(false)} />
    </form>
  );
}
