import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { money, shortDate } from '../lib/format';

const FILTERS = ['Todos', 'Ganancia Neta', 'Materiales', 'Gasto Fijo', 'Gastos'];

export default function Movements() {
  const { transactions, profile } = useApp();
  const sym = profile?.currency_symbol || 'RD$';
  const [filter, setFilter] = useState('Todos');

  const list = transactions.filter((t) =>
    filter === 'Todos' ? true : filter === 'Gastos' ? t.type === 'Gasto' : t.category === filter
  );

  return (
    <div className="px-5 space-y-5">
      <h1 className="text-xl font-bold">Movimientos</h1>
      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f} onClick={() => setFilter(f)}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold border ${filter === f ? 'bg-navy text-white border-navy' : 'bg-white text-slate-500 border-line'}`}
          >{f}</button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="card p-5 text-sm text-slate-400 text-center">Sin movimientos en esta categoría.</div>
      ) : (
        <div className="card divide-y divide-line">
          {list.map((t) => (
            <div key={t.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold truncate">{t.description || t.category}</p>
                <p className="text-xs text-slate-400">{t.category} · {shortDate(t.created_at)}</p>
              </div>
              <p className={`font-bold shrink-0 ${t.type === 'Ingreso' ? 'text-emerald-600' : 'text-slate-700'}`}>
                {t.type === 'Ingreso' ? '+' : '−'}{money(t.amount, sym)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
