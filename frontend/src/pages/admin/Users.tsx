import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import type { Role, User } from '../../api/types';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../lib/useFetch';
import { ROLE_LABEL } from '../../lib/labels';
import { Alert, Loading } from '../../components/Feedback';

const ROLES: Role[] = ['SOLICITANT', 'TECHNICIAN', 'ADMIN'];

export function Users() {
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useFetch<User[]>('/users');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  async function update(u: User, patch: Partial<Pick<User, 'role' | 'isActive'>>, ok: string) {
    setMsg(null);
    try {
      await api.patch(`/users/${u.id}`, patch);
      setMsg({ tone: 'ok', text: ok });
      reload();
    } catch (e) {
      setMsg({ tone: 'error', text: errorMessage(e) });
    }
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Usuarios</h1>
          <p className="muted">Da de alta técnicos y administradores, cambia roles o desactiva cuentas.</p>
        </div>
      </header>
      <NewUserForm onCreated={(u) => { setMsg({ tone: 'ok', text: `Cuenta creada para ${u.fullName}.` }); reload(); }} />
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <Alert>{error}</Alert>
      {loading && !data ? <Loading /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th><span className="sr-only">Acción</span></th></tr></thead>
            <tbody>
              {data?.map((u) => (
                <tr key={u.id} className={u.isActive ? '' : 'row-inactive'}>
                  <td>{u.fullName}{u.id === me?.id && <span className="muted small"> (tú)</span>}</td>
                  <td>{u.email}</td>
                  <td>
                    <select aria-label={`Rol de ${u.fullName}`} value={u.role} disabled={u.id === me?.id}
                            onChange={(e) => update(u, { role: e.target.value as Role }, `Rol de ${u.fullName} actualizado.`)}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  </td>
                  <td>{u.isActive ? 'Activa' : 'Desactivada'}</td>
                  <td className="cell-action">
                    {u.id !== me?.id && (
                      <button className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-ghost'}`}
                              onClick={() => update(u, { isActive: !u.isActive },
                                u.isActive ? `Cuenta de ${u.fullName} desactivada.` : `Cuenta de ${u.fullName} reactivada.`)}>
                        {u.isActive ? 'Desactivar' : 'Reactivar'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function NewUserForm({ onCreated }: { onCreated: (u: User) => void }) {
  const [open, setOpen] = useState(false);
  const empty = { fullName: '', email: '', password: '', role: 'TECHNICIAN' as Role };
  const [f, setF] = useState(empty);
  const [error, setError] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post<User>('/users', f);
      setF(empty);
      setOpen(false);
      onCreated(data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }
  if (!open) return <p><button className="btn btn-primary" onClick={() => setOpen(true)}>Crear cuenta</button></p>;
  return (
    <form className="panel form" onSubmit={submit}>
      <h2 className="panel-title">Nueva cuenta</h2>
      <div className="grid-2">
        <label className="field"><span>Nombre completo</span>
          <input required minLength={3} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></label>
        <label className="field"><span>Correo</span>
          <input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="field"><span>Contraseña inicial</span>
          <input type="password" required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="field"><span>Rol</span>
          <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select></label>
      </div>
      <Alert>{error}</Alert>
      <div className="form-actions">
        <button className="btn btn-primary">Crear cuenta</button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </form>
  );
}
