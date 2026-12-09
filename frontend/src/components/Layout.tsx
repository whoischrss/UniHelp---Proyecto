import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../lib/labels';
import type { Role } from '../api/types';

const NAV: Record<Role, { to: string; label: string }[]> = {
  SOLICITANT: [
    { to: '/reportes', label: 'Mis reportes' },
    { to: '/reportes/nuevo', label: 'Reportar una falla' },
  ],
  TECHNICIAN: [
    { to: '/reportes', label: 'Mi bandeja' },
    { to: '/reportes/bolsa', label: 'Pendientes sin asignar' },
  ],
  ADMIN: [
    { to: '/panel', label: 'Panel general' },
    { to: '/reportes', label: 'Todos los reportes' },
    { to: '/reportes/nuevo', label: 'Reportar una falla' },
    { to: '/usuarios', label: 'Usuarios' },
    { to: '/catalogos', label: 'Categorías y ubicaciones' },
  ],
};

export function Layout() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <div className="shell">
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>U</span>
          <span>UniHelp</span>
        </div>
        <nav aria-label="Principal">
          {NAV[user.role].map((item) => (
            <NavLink key={item.to} to={item.to} end className="nav-link">
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="whoami">
          <strong>{user.fullName}</strong>
          <span>{ROLE_LABEL[user.role]}</span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Cerrar sesión</button>
        </div>
      </aside>
      <main id="contenido" className="content">
        <Outlet />
      </main>
    </div>
  );
}
