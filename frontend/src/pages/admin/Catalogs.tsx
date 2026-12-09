import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../api/client';
import type { Category, Location } from '../../api/types';
import { useFetch } from '../../lib/useFetch';
import { useToast } from '../../components/Toast';
import { CategoryIcon } from '../../components/Icons';

type Notify = (tone: 'ok' | 'error', text: string) => void;

export function Catalogs() {
  const toast = useToast();
  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Categorías y lugares</h1>
          <p className="lede">Lo que los solicitantes eligen al reportar una falla.</p>
        </div>
      </header>
      <div className="stats-grid">
        <CategoryList notify={toast} />
        <LocationList notify={toast} />
      </div>
    </section>
  );
}

async function act(fn: () => Promise<unknown>, ok: string, notify: Notify, reload: () => void) {
  try {
    await fn();
    notify('ok', ok);
    reload();
    return true;
  } catch (e) {
    notify('error', errorMessage(e));
    return false;
  }
}

function CategoryList({ notify }: { notify: Notify }) {
  const { data, reload } = useFetch<Category[]>('/categories');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  async function add(e: FormEvent) {
    e.preventDefault();
    if (await act(() => api.post('/categories', { name, description: description || undefined }),
      `Categoría "${name}" agregada.`, notify, reload)) { setName(''); setDescription(''); }
  }
  return (
    <section className="panel">
      <h2 className="panel-title">Tipos de falla</h2>
      <ul className="catalog">
        {data?.map((c) => (
          <li key={c.id}>
            <CategoryIcon name={c.name} size={22} /><div><strong>{c.name}</strong>{c.description && <span className="small muted">{c.description}</span>}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => confirm(`¿Eliminar "${c.name}"?`) &&
              act(() => api.delete(`/categories/${c.id}`), `Categoría "${c.name}" eliminada.`, notify, reload)}>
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

function LocationList({ notify }: { notify: Notify }) {
  const { data, reload } = useFetch<Location[]>('/locations');
  const [building, setBuilding] = useState('');
  const [roomOrArea, setRoom] = useState('');
  async function add(e: FormEvent) {
    e.preventDefault();
    if (await act(() => api.post('/locations', { building, roomOrArea }),
      `Ubicación "${building}, ${roomOrArea}" agregada.`, notify, reload)) { setRoom(''); }
  }
  return (
    <section className="panel">
      <h2 className="panel-title">Ubicaciones</h2>
      <ul className="catalog">
        {data?.map((l) => (
          <li key={l.id}>
            <div><strong>{l.building}</strong><span className="small muted">{l.roomOrArea}</span></div>
            <button className="btn btn-ghost btn-sm" onClick={() => confirm(`¿Eliminar "${l.building}, ${l.roomOrArea}"?`) &&
              act(() => api.delete(`/locations/${l.id}`), 'Ubicación eliminada.', notify, reload)}>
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
