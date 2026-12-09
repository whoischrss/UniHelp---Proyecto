import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import { Alert } from '../components/Feedback';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('Las contraseñas no coinciden.');
    setBusy(true);
    setError('');
    try {
      await register({ fullName: form.fullName, email: form.email, password: form.password });
      navigate('/reportes', { replace: true });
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
        <h1>Crea tu cuenta</h1>
        <p>Con tu cuenta podrás reportar fallas y ver en qué va cada una. Las cuentas de técnicos las da de alta el área de TI.</p>
      </section>
      <section className="auth-card">
        <h2>Registro de solicitante</h2>
        <form onSubmit={submit} className="form">
          <label className="field"><span>Nombre completo</span>
            <input required minLength={3} autoComplete="name" value={form.fullName} onChange={set('fullName')} /></label>
          <label className="field"><span>Correo institucional</span>
            <input type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></label>
          <label className="field"><span>Contraseña</span>
            <input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
            <small className="hint">Mínimo 8 caracteres.</small></label>
          <label className="field"><span>Repite la contraseña</span>
            <input type="password" required autoComplete="new-password" value={form.confirm} onChange={set('confirm')} /></label>
          <Alert>{error}</Alert>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        </form>
        <p className="muted small">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </section>
    </div>
  );
}
