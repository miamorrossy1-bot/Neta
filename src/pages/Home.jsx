import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { money, sum } from '../lib/format';
import MovementModal from '../components/MovementModal';

export default function Home() {
  const { transactions, quotes, profile, refresh } = useApp();
  const sym = profile?.currency_symbol || 'RD$';
  const [mov, setMov] = useState(false);
  const [busy, setBusy] = useState(null);

  const s = (fn) => sum(transactions, fn);
  const net =
    s((t) => t.type === 'Ingreso' && t.category === 'Ganancia Neta') -
    s((t) => t.type === 'Gasto' && ['Retiro Personal', 'Transporte'].includes(t.category));
  const apart =
    s((t) => t.type === 'Ingreso' && ['Materiales', 'Gasto Fijo'].includes(t.category)) -
    s((t) => t.type === 'Gasto' && ['Materiales', 'Gasto Fijo'].includes(t.category));
  const pending = quotes.filter((q) => ['Enviada', 'Aprobada'].includes(q.status));
  const porCobrar = pending.reduce((a, q) => a + Number(q.total_price), 0);

  const cobrar = async (id) => {
    setBusy(id);
    const { error } = await supabase.rpc('cobrar_quote', { p_quote_id: id });
    setBusy(null);
    if (error) alert(error.message); else refresh();
  };

  return (
    <div className="px-5 space-y-6">
      <section className="card p-5">
        <span className="inline-block text-[11px] font-bold tracking-wide bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-full">
          GANANCIA NETA LIBRE
        </span>
        <p className="text-4xl font-bold mt-3 tracking-tight">{money(net, sym)}</p>
        <p className="text-xs text-slate-400 mt-1">Lo que realmente es tuyo.</p>
      </section>

      <section className="grid grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Apartado Fijo
          </div>
          <p className="text-xl font-bold mt-2 text-amber-600">{money(apart, sym)}</p>
        </div>
        <div className="card p-4">
          <div className="text-xs font-semibold text-slate-500">Por Cobrar</div>
          <p className="text-xl font-bold mt-2">{money(porCobrar, sym)}</p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3.5">
        <Link to="/cotizar" className="btn-primary"><Plus size={16} /> Cotizar</Link>
        <button className="btn-ghost" onClick={() => setMov(true)}><Plus size={16} /> Movimiento</button>
      </section>

      <section>
        <h2 className="text-sm font-bold mb-3">Cotizaciones Pendientes</h2>
        {pending.length === 0 ? (
          <div className="card p-5 text-sm text-slate-400 text-center">No tienes cotizaciones pendientes.</div>
        ) : (
          <div className="space-y-3">
            {pending.map((q) => (
              <div key={q.id} className="card p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{q.client_name}</p>
                  <p className="text-xs text-slate-400 truncate">{q.service_description || 'Sin descripción'}</p>
                  <p className="text-sm font-bold mt-1">{money(q.total_price, sym)}</p>
                </div>
                <button
                  onClick={() => cobrar(q.id)} disabled={busy === q.id}
                  className="shrink-0 bg-emerald-500 text-white text-sm font-semibold rounded-full px-5 py-2 disabled:opacity-50"
                >{busy === q.id ? '…' : 'Cobrar'}</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <MovementModal open={mov} onClose={() => setMov(false)} />
    </div>
  );
}
