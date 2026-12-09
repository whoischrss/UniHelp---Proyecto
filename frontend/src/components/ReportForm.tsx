import { useState, type FormEvent } from 'react';
import type { Category, Location, Priority } from '../api/types';
import { useFetch } from '../lib/useFetch';
import { PRIORITIES, PRIORITY_LABEL } from '../lib/labels';
import { Alert } from './Feedback';

export interface ReportFormValues {
  title: string;
  description: string;
  categoryId: string;
  locationId: string;
  priority: Priority;
}

interface Props {
  initial?: Partial<ReportFormValues>;
  submitLabel: string;
  onSubmit: (values: ReportFormValues) => Promise<void>;
  onCancel?: () => void;
}

export function ReportForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const categories = useFetch<Category[]>('/categories');
  const locations = useFetch<Location[]>('/locations');
  const [v, setV] = useState<ReportFormValues>({
    title: '', description: '', categoryId: '', locationId: '', priority: 'MEDIUM', ...initial,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k: keyof ReportFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setV({ ...v, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(v);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  const noCatalogs =
    (categories.data && categories.data.length === 0) || (locations.data && locations.data.length === 0);

  return (
    <form className="form form-wide" onSubmit={submit}>
      <label className="field">
        <span>¿Qué está fallando?</span>
        <input required minLength={5} maxLength={120} placeholder="Ej. El proyector del aula 101 no enciende"
               value={v.title} onChange={set('title')} />
      </label>
      <label className="field">
        <span>Describe la falla</span>
        <textarea required minLength={10} maxLength={2000} rows={5}
                  placeholder="Qué pasó, desde cuándo y qué intentaste. Entre más detalle, más rápido se atiende."
                  value={v.description} onChange={set('description')} />
      </label>
      <div className="grid-2">
        <label className="field">
          <span>Tipo de falla</span>
          <select required value={v.categoryId} onChange={set('categoryId')}>
            <option value="" disabled>Selecciona…</option>
            {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Ubicación</span>
          <select required value={v.locationId} onChange={set('locationId')}>
            <option value="" disabled>Selecciona…</option>
            {locations.data?.map((l) => (
              <option key={l.id} value={l.id}>{l.building} — {l.roomOrArea}</option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="field">
        <legend>Urgencia</legend>
        <div className="segmented">
          {PRIORITIES.map((p) => (
            <label key={p} className={`segment priority-${p} ${v.priority === p ? 'is-on' : ''}`}>
              <input type="radio" name="priority" value={p} checked={v.priority === p} onChange={set('priority')} />
              {PRIORITY_LABEL[p]}
            </label>
          ))}
        </div>
      </fieldset>
      {noCatalogs && (
        <Alert>No hay categorías o ubicaciones registradas. Pide al administrador que las dé de alta.</Alert>
      )}
      <Alert>{error || categories.error || locations.error}</Alert>
      <div className="form-actions">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancelar</button>}
      </div>
    </form>
  );
}
