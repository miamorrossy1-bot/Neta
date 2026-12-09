import { Link, NavLink, Outlet } from 'react-router-dom';
import { House, FilePlus2, ArrowLeftRight, User, ShieldCheck } from 'lucide-react';
import Logo from './Logo';
import { useApp } from '../context/AppContext';

const tabs = [
  { to: '/', label: 'Inicio', Icon: House, end: true },
  { to: '/cotizar', label: 'Cotizar', Icon: FilePlus2 },
  { to: '/movimientos', label: 'Movimientos', Icon: ArrowLeftRight },
];

export default function Layout() {
  const { profile, plan } = useApp();
  return (
    <div className="min-h-screen max-w-md mx-auto bg-alabastro md:border-x md:border-line">
      <header className="sticky top-0 z-30 bg-alabastro/90 backdrop-blur border-b border-line px-5 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] flex items-center justify-between">
        <Link to="/"><Logo /></Link>
        <div className="flex items-center gap-3">
          {profile?.is_admin && (
            <Link to="/admin" className="text-slate-400" aria-label="Admin"><ShieldCheck size={18} /></Link>
          )}
          <Link to="/perfil" className="flex items-center gap-1.5 card px-3 py-1.5 text-xs font-semibold">
            <User size={14} /> {plan}
          </Link>
        </div>
      </header>

      <main className="pb-28 pt-5"><Outlet /></main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-line grid grid-cols-3 pb-[env(safe-area-inset-bottom)] z-30">
        {tabs.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-3 text-[11px] font-semibold ${isActive ? 'text-navy' : 'text-slate-400'}`
            }
          >
            <Icon size={21} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
