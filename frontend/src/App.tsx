import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { Role } from './api/types';
import { homeFor } from './lib/routes';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { Loading } from './components/Feedback';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ReportsPage } from './pages/ReportsPage';
import { NewReport } from './pages/NewReport';
import { ReportDetail } from './pages/ReportDetail';
import { Dashboard } from './pages/admin/Dashboard';
import { Users } from './pages/admin/Users';
import { Catalogs } from './pages/admin/Catalogs';

/** Ruta privada: exige sesión y, opcionalmente, ciertos roles. */
function Private({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading label="Verificando sesión…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Verificando sesión…" />;
  return user ? <Navigate to={homeFor(user.role)} replace /> : children;
}

function Home() {
  const { user } = useAuth();
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <ToastProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/registro" element={<GuestOnly><Register /></GuestOnly>} />
          <Route element={<Private><Layout /></Private>}>
            <Route path="/reportes" element={<ReportsPage />} />
            <Route path="/reportes/bolsa" element={<Private roles={['TECHNICIAN']}><ReportsPage key="pool" pool /></Private>} />
            <Route path="/reportes/nuevo" element={<Private roles={['SOLICITANT', 'ADMIN']}><NewReport /></Private>} />
            <Route path="/reportes/:id" element={<ReportDetail />} />
            <Route path="/panel" element={<Private roles={['ADMIN']}><Dashboard /></Private>} />
            <Route path="/usuarios" element={<Private roles={['ADMIN']}><Users /></Private>} />
            <Route path="/catalogos" element={<Private roles={['ADMIN']}><Catalogs /></Private>} />
          </Route>
          <Route path="*" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ToastProvider>
  );
}
