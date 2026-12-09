import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import type { Category, Location } from '../../api/types';
import { useFetch } from '../../lib/useFetch';
import { Alert } from '../../components/Feedback';

type Msg = { tone: 'ok' | 'error'; text: string } | null;

export function Catalogs() {
  const [msg, setMsg] = useState<Msg>(null);
  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Categorías y ubicaciones</h1>
          <p className="muted">Lo que los solicitantes eligen al reportar una falla.</p>
        </div>
      </header>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <div className="stats-grid">
        <CategoryList setMsg={setMsg} />
        <LocationList setMsg={setMsg} />
      </div>
    </section>
  );
}

async function act(fn: () => Promise<unknown>, ok: string, setMsg: (m: Msg) => void, reload: () => void) {
  setMsg(null);
  try {
    await fn();
    setMsg({ tone: 'ok', text: ok });
    reload();
    return true;
  } catch (e) {
    setMsg({ tone: 'error', text: errorMessage(e) });
    return false;
  }
}

function CategoryList({ setMsg }: { setMsg: (m: Msg) => void }) {
  const { data, reload } = useFetch<Category[]>('/categories');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  async function add(e: FormEvent) {
    e.preventDefault();
    if (await act(() => api.post('/categories', { name, description: description || undefined }),
      `Categoría "${name}" agregada.`, setMsg, reload)) { setName(''); setDescription(''); }
  }
  return (
    <section className="panel">
      <h2 className="panel-title">Tipos de falla</h2>
      <ul className="catalog">
        {data?.map((c) => (
          <li key={c.id}>
            <div><strong>{c.name}</strong>{c.description && <span className="small muted">{c.description}</span>}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => confirm(`¿Eliminar "${c.name}"?`) &&
              act(() => api.delete(`/categories/${c.id}`), `Categoría "${c.name}" eliminada.`, setMsg, reload)}>
              Eliminar
            </button>
          </li>
        ))}
      </ul>
      <form className="form" onSubmit={add}>
        <label className="field"><span>Nueva categoría</span>
          <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field"><span>Descripción (opcional)</span>
          <input value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <div><button className="btn btn-primary">Agregar categoría</button></div>
      </form>
    </section>
  );
}

function LocationList({ setMsg }: { setMsg: (m: Msg) => void }) {
  const { data, reload } = useFetch<Location[]>('/locations');
  const [building, setBuilding] = useState('');
  const [roomOrArea, setRoom] = useState('');
  async function add(e: FormEvent) {
    e.preventDefault();
    if (await act(() => api.post('/locations', { building, roomOrArea }),
      `Ubicación "${building}, ${roomOrArea}" agregada.`, setMsg, reload)) { setRoom(''); }
  }
  return (
    <section className="panel">
      <h2 className="panel-title">Ubicaciones</h2>
      <ul className="catalog">
        {data?.map((l) => (
          <li key={l.id}>
            <div><strong>{l.building}</strong><span className="small muted">{l.roomOrArea}</span></div>
            <button className="btn btn-ghost btn-sm" onClick={() => confirm(`¿Eliminar "${l.building}, ${l.roomOrArea}"?`) &&
              act(() => api.delete(`/locations/${l.id}`), 'Ubicación eliminada.', setMsg, reload)}>
              Eliminar
            </button>
          </li>
        ))}
      </ul>
      <form className="form" onSubmit={add}>
        <div className="grid-2">
          <label className="field"><span>Edificio</span>
            <input required value={building} onChange={(e) => setBuilding(e.target.value)} /></label>
          <label className="field"><span>Aula o área</span>
            <input required value={roomOrArea} onChange={(e) => setRoom(e.target.value)} /></label>
        </div>
        <div><button className="btn btn-primary">Agregar ubicación</button></div>
      </form>
    </section>
  );
}
