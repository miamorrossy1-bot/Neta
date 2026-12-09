import { useState } from 'react';
import Modal from './Modal';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';

const CATS = ['Ganancia Neta', 'Materiales', 'Gasto Fijo', 'Transporte', 'Retiro Personal'];

export default function MovementModal({ open, onClose }) {
  const { session, refresh } = useApp();
  const [type, setType] = useState('Gasto');
  const [category, setCategory] = useState('Transporte');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const save = async (e) => {
    e.preventDefault();
    const n = parseFloat(amount);
    if (!n || n <= 0) return setErr('Ingresa un monto válido');
    setSaving(true); setErr('');
    const { error } = await supabase.from('transactions').insert({
      user_id: session.user.id, type, category, amount: n, description: description.trim() || null,
    });
    setSaving(false);
    if (error) return setErr(error.message);
    setAmount(''); setDescription('');
    await refresh();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Nuevo movimiento">
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 bg-alabastro border border-line rounded-xl">
          {['Ingreso', 'Gasto'].map((t) => (
            <button
              type="button" key={t} onClick={() => setType(t)}
              className={`py-2.5 rounded-lg text-sm font-semibold ${type === t ? 'bg-navy text-white' : 'text-slate-500'}`}
            >{t}</button>
          ))}
        </div>
        <div>
          <label className="label">Categoría</label>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Monto</label>
          <input className="input" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <label className="label">Descripción (opcional)</label>
          <input className="input" placeholder="Ej: Gasolina" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full" disabled={saving}>{saving ? 'Guardando…' : 'Guardar movimiento'}</button>
      </form>
    </Modal>
  );
}
