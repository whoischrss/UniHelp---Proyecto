import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import { Alert } from '../components/Feedback';
import { homeFor } from '../lib/routes';

const DEMO = [
  { label: 'Solicitante', email: 'solicitante@unihelp.edu', password: 'Solicitante123!' },
  { label: 'Técnico', email: 'tecnico@unihelp.edu', password: 'Tecnico123!' },
  { label: 'Administrador', email: 'admin@unihelp.edu', password: 'Admin123!' },
];

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(email, password);
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-intro">
        <span className="brand-mark brand-mark-lg" aria-hidden>U</span>
        <h1>UniHelp</h1>
        <p>
          ¿Falla el proyector, no hay internet en el laboratorio o se rompió una silla?
          Repórtalo aquí y sigue su atención hasta que quede resuelto.
        </p>
      </section>
      <section className="auth-card">
        <h2>Iniciar sesión</h2>
        <form onSubmit={submit} className="form">
          <label className="field">
            <span>Correo institucional</span>
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input type="password" autoComplete="current-password" required value={password}
                   onChange={(e) => setPassword(e.target.value)} />
          </label>
          <Alert>{error}</Alert>
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <p className="muted small">
          ¿No tienes cuenta? <Link to="/registro">Crea una cuenta de solicitante</Link>
        </p>
        {import.meta.env.DEV && (
          <div className="demo">
            <p className="small muted">Cuentas de prueba (solo en desarrollo):</p>
            <div className="demo-buttons">
              {DEMO.map((d) => (
                <button key={d.email} type="button" className="btn btn-ghost btn-sm"
                        onClick={() => { setEmail(d.email); setPassword(d.password); }}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
