import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import Logo from '../components/Logo';

export default function Login() {
  const { session } = useApp();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (session) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setMsg('');
    const { data, error } = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (error) setMsg(error.message);
    else if (mode === 'signup' && !data.session) setMsg('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.');
  };

  return (
    <div className="min-h-screen max-w-md mx-auto px-5 flex flex-col justify-center">
      <div className="mb-10"><Logo size={44} text="text-3xl" /></div>
      <h1 className="text-2xl font-bold">{mode === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}</h1>
      <p className="text-slate-500 text-sm mt-1 mb-6">Cotiza rápido y conoce tu ganancia neta real.</p>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Correo</label>
          <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label">Contraseña</label>
          <input className="input" type="password" required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {msg && <p className="text-sm text-slate-600 card p-3">{msg}</p>}
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? 'Un momento…' : mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </button>
      </form>
      <button className="text-sm text-slate-500 mt-6" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(''); }}>
        {mode === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
      </button>
    </div>
  );
}
