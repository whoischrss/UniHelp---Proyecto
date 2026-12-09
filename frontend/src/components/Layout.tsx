import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../lib/labels';
import { useFetch } from '../lib/useFetch';
import type { DashboardStats, Report, Role } from '../api/types';
import { IconChart, IconHand, IconInbox, IconLogout, IconPlus, IconTag, IconUsers } from './Icons';

type Badge = 'pool' | 'unassigned';
interface Item { to: string; label: string; icon: React.ReactElement; badge?: Badge }

const NAV: Record<Role, Item[]> = {
  SOLICITANT: [
    { to: '/reportes', label: 'Mis reportes', icon: <IconInbox /> },
    { to: '/reportes/nuevo', label: 'Reportar una falla', icon: <IconPlus /> },
  ],
  TECHNICIAN: [
    { to: '/reportes', label: 'Mi bandeja', icon: <IconInbox /> },
    { to: '/reportes/bolsa', label: 'Sin asignar', icon: <IconHand />, badge: 'pool' },
  ],
  ADMIN: [
    { to: '/panel', label: 'Panel general', icon: <IconChart />, badge: 'unassigned' },
    { to: '/reportes', label: 'Todos los reportes', icon: <IconInbox /> },
    { to: '/reportes/nuevo', label: 'Reportar una falla', icon: <IconPlus /> },
    { to: '/usuarios', label: 'Usuarios', icon: <IconUsers /> },
    { to: '/catalogos', label: 'Categorías y lugares', icon: <IconTag /> },
  ],
};

const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

export function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  // Contadores del menú: se actualizan al cambiar de pantalla.
  const pool = useFetch<Report[]>(user?.role === 'TECHNICIAN' ? '/reports?scope=pool' : null);
  const stats = useFetch<DashboardStats>(user?.role === 'ADMIN' ? '/dashboard/stats' : null);
  const reloadPool = pool.reload;
  const reloadStats = stats.reload;
  useEffect(() => {
    reloadPool();
    reloadStats();
  }, [pathname, reloadPool, reloadStats]);

  if (!user) return null;
  const counts: Record<Badge, number> = {
    pool: pool.data?.length ?? 0,
    unassigned: stats.data?.unassigned ?? 0,
  };

  return (
    <div className="shell">
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>U</span>
          <span className="brand-name">UniHelp</span>
        </div>
        <nav aria-label="Principal" className="nav">
          {NAV[user.role].map((item) => {
            const n = item.badge ? counts[item.badge] : 0;
            return (
              <NavLink key={item.to} to={item.to} end className="nav-link">
                {item.icon}
                <span>{item.label}</span>
                {n > 0 && <span className="nav-badge" aria-label={`${n} pendientes`}>{n}</span>}
              </NavLink>
            );
          })}
        </nav>
        <div className="whoami">
          <span className="avatar" aria-hidden>{initials(user.fullName)}</span>
          <div className="whoami-text">
            <strong>{user.fullName}</strong>
            <span>{ROLE_LABEL[user.role]}</span>
          </div>
          <button className="icon-btn" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión">
            <IconLogout />
          </button>
        </div>
      </aside>
      <main id="contenido" className="content">
        <Outlet />
      </main>
    </div>
  );
}
