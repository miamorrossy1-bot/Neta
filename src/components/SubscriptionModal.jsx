import { useState } from 'react';
import { CreditCard, Landmark, MessageCircle } from 'lucide-react';
import Modal from './Modal';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { cleanPhone } from '../lib/format';

export default function SubscriptionModal({ open, onClose }) {
  const { session, config } = useApp();
  const [showBank, setShowBank] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');

  const spots = config?.founder_spots_remaining ?? 0;
  const founder = spots > 0;
  const email = session?.user?.email;

  const notify = async () => {
    setSending(true); setErr('');
    // Se abre la pestaña antes del await para que el navegador móvil no la bloquee
    const win = window.open('', '_blank');
    const { error } = await supabase.from('subscription_payments').insert({
      user_id: session.user.id, user_email: email, amount: founder ? 300 : 480, method: 'Transferencia',
    });
    setSending(false);
    if (error) { win?.close(); return setErr(error.message); }
    const text = `Hola, ya realicé la transferencia de mi suscripción a Neta (${founder ? 'Plan Fundador' : 'Plan Pro'}). Mi correo es: ${email}`;
    const url = `https://wa.me/${cleanPhone(config?.admin_whatsapp_phone)}?text=${encodeURIComponent(text)}`;
    if (win) win.location.href = url; else window.location.href = url;
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Pasa a Neta. Pro">
      <div className="card p-4 mb-4 bg-alabastro">
        {founder ? (
          <>
            <span className="text-[11px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">PLAN FUNDADOR</span>
            <p className="text-2xl font-bold mt-2">$5 USD <span className="text-base text-slate-500">/ RD$300 al mes</span></p>
            <p className="text-sm text-slate-500 mt-1">De por vida · quedan {spots} de 100 cupos</p>
          </>
        ) : (
          <>
            <span className="text-[11px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">PLAN PRO</span>
            <p className="text-2xl font-bold mt-2">$8 USD <span className="text-base text-slate-500">/ RD$480 al mes</span></p>
          </>
        )}
        <p className="text-sm text-slate-500 mt-2">Cotizaciones ilimitadas, tu logo y color de marca, sin pie de página de Neta.</p>
      </div>

      <div className="space-y-3">
        {config?.paypal_subscription_url ? (
          <a href={config.paypal_subscription_url} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
            <CreditCard size={16} /> Pagar con PayPal / Tarjeta
          </a>
        ) : (
          <button className="btn-primary w-full" disabled><CreditCard size={16} /> PayPal no disponible aún</button>
        )}

        <button className="btn-ghost w-full" onClick={() => setShowBank(!showBank)}>
          <Landmark size={16} /> Transferencia Bancaria Local (RD$)
        </button>

        {showBank && (
          <div className="card p-4 space-y-3">
            <p className="text-sm whitespace-pre-line text-navy">{config?.bank_info_transfer || 'Datos bancarios no disponibles todavía.'}</p>
            <button className="btn-green w-full" onClick={notify} disabled={sending || !config?.admin_whatsapp_phone}>
              <MessageCircle size={16} /> {sending ? 'Enviando…' : 'Ya transferí, avisar por WhatsApp'}
            </button>
            {err && <p className="text-sm text-red-600">{err}</p>}
          </div>
        )}
      </div>
    </Modal>
  );
}
