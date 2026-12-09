import { useState } from 'react';
import { Lock, MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { money, cleanPhone } from '../lib/format';
import SubscriptionModal from '../components/SubscriptionModal';

const empty = { client_name: '', client_phone: '', service_description: '', materials: '', labor: '' };

export default function Quote() {
  const { session, profile, plan, isPaid, monthCount, refresh } = useApp();
  const sym = profile?.currency_symbol || 'RD$';
  const [f, setF] = useState(empty);
  const [saved, setSaved] = useState(null);
  const [paywall, setPaywall] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const m = parseFloat(f.materials) || 0;
  const l = parseFloat(f.labor) || 0;
  const total = m + l;
  const free = plan === 'Gratis' && !profile?.is_admin;
  const blocked = free && monthCount >= 3;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (blocked) return setPaywall(true);
    if (total <= 0) return setErr('Ingresa un monto mayor a 0');
    setSaving(true);
    const { data, error } = await supabase.from('quotes').insert({
      user_id: session.user.id,
      client_name: f.client_name.trim(),
      client_phone: f.client_phone.trim(),
      service_description: f.service_description.trim(),
      internal_materials_cost: m,
      internal_labor_profit: l,
      total_price: total,
    }).select().single();
    setSaving(false);
    if (error) {
      if (error.message.includes('LIMITE_GRATIS')) return setPaywall(true);
      return setErr(error.message);
    }
    await refresh();
    setSaved(data);
  };

  if (saved) {
    const color = isPaid && profile?.brand_color ? profile.brand_color : '#0F172A';
    const biz = profile?.business_name || 'Mi negocio';
    const footer = plan === 'Gratis' ? 'Cotización creada gratis con Neta.' : '';
    const text =
      `Hola ${saved.client_name}, te comparto tu cotización de ${biz}:\n\n` +
      `${saved.service_description || 'Servicio'}\n\n` +
      `Total: ${money(saved.total_price, sym)}\n\n` +
      `Quedo atento a tu confirmación.${footer ? `\n\n${footer}` : ''}`;
    const url = `https://wa.me/${cleanPhone(saved.client_phone)}?text=${encodeURIComponent(text)}`;
    return (
      <div className="px-5 space-y-5">
        <div className="card overflow-hidden">
          <div className="p-5 text-white flex items-center gap-3" style={{ background: color }}>
            {isPaid && profile?.logo_url && <img src={profile.logo_url} alt="" className="w-10 h-10 rounded-lg object-cover bg-white" />}
            <div>
              <p className="text-xs opacity-70">COTIZACIÓN</p>
              <p className="font-bold text-lg">{biz}</p>
            </div>
          </div>
          <div className="p-5 space-y-3">
            <div><p className="label">Cliente</p><p className="font-semibold">{saved.client_name}</p></div>
            <div><p className="label">Servicio</p><p className="whitespace-pre-line">{saved.service_description || '—'}</p></div>
            <div className="border-t border-line pt-3 flex justify-between items-center">
              <span className="text-sm text-slate-500">Total</span>
              <span className="text-2xl font-bold">{money(saved.total_price, sym)}</span>
            </div>
            {footer && <p className="text-[11px] text-center text-slate-400 pt-2">{footer}</p>}
          </div>
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn-green w-full"><MessageCircle size={16} /> Enviar por WhatsApp</a>
        <button className="btn-ghost w-full" onClick={() => { setSaved(null); setF(empty); }}>Nueva cotización</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="px-5 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Nueva cotización</h1>
        {free && <p className="text-xs text-slate-400 mt-1">Plan Gratis · {Math.min(monthCount, 3)} de 3 cotizaciones este mes</p>}
      </div>

      <section className="card p-4 space-y-4">
        <div><label className="label">Nombre del cliente</label><input className="input" required value={f.client_name} onChange={set('client_name')} /></div>
        <div><label className="label">Teléfono WhatsApp</label><input className="input" type="tel" inputMode="tel" required placeholder="809 555 1234" value={f.client_phone} onChange={set('client_phone')} /></div>
        <div><label className="label">Descripción del servicio</label><textarea className="input" rows={3} required value={f.service_description} onChange={set('service_description')} /></div>
      </section>

      <section className="card p-4 space-y-4 bg-alabastro">
        <p className="flex items-center gap-1.5 text-xs font-bold text-slate-500"><Lock size={13} /> PRIVADO · el cliente no lo ve</p>
        <div><label className="label">Costo de materiales / insumos</label><input className="input" inputMode="decimal" placeholder="0.00" value={f.materials} onChange={set('materials')} /></div>
        <div><label className="label">Tu ganancia neta / mano de obra</label><input className="input" inputMode="decimal" placeholder="0.00" value={f.labor} onChange={set('labor')} /></div>
        <div className="flex justify-between items-center border-t border-line pt-3">
          <span className="text-sm font-semibold text-slate-500">Total al cliente</span>
          <span className="text-2xl font-bold">{money(total, sym)}</span>
        </div>
      </section>

      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn-primary w-full" disabled={saving}>{blocked ? 'Desbloquear más cotizaciones' : saving ? 'Guardando…' : 'Guardar y ver cotización'}</button>
      <SubscriptionModal open={paywall} onClose={() => setPaywall(false)} />
    </form>
  );
}
