import { Routes, Route, Navigate } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Layout from './components/Layout';
import Logo from './components/Logo';
import Login from './pages/Login';
import Home from './pages/Home';
import Quote from './pages/Quote';
import Movements from './pages/Movements';
import Profile from './pages/Profile';
import Admin from './pages/Admin';

function Protected() {
  const { session } = useApp();
  if (session === undefined)
    return <div className="min-h-screen flex items-center justify-center"><Logo size={44} text="text-3xl" /></div>;
  if (!session) return <Navigate to="/login" replace />;
  return <Layout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected />}>
        <Route path="/" element={<Home />} />
        <Route path="/cotizar" element={<Quote />} />
        <Route path="/movimientos" element={<Movements />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
