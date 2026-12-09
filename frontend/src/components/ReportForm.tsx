import { useState, type FormEvent } from 'react';
import type { Category, Location, Priority } from '../api/types';
import { useFetch } from '../lib/useFetch';
import { PRIORITIES, PRIORITY_LABEL } from '../lib/labels';
import { Alert } from './Feedback';
import { CategoryIcon } from './Icons';

export interface ReportFormValues {
  title: string;
  description: string;
  categoryId: string;
  locationId: string;
  priority: Priority;
}

const PRIORITY_HINT: Record<Priority, string> = {
  LOW: 'Puede esperar unos días',
  MEDIUM: 'Molesta, pero se puede trabajar',
  HIGH: 'Impide dar la clase o trabajar',
  CRITICAL: 'Riesgo para personas o afecta a todo un edificio',
};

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
    if (!v.categoryId) return setError('Elige el tipo de falla.');
    setBusy(true);
    setError('');
    try {
      await onSubmit(v);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  // Ubicaciones agrupadas por edificio para el selector.
  const byBuilding = (locations.data ?? []).reduce<Record<string, Location[]>>((acc, l) => {
    (acc[l.building] ??= []).push(l);
    return acc;
  }, {});
  const noCatalogs =
    (categories.data && categories.data.length === 0) || (locations.data && locations.data.length === 0);

  return (
    <form className="report-form" onSubmit={submit}>
      <fieldset className="form-step">
        <legend><span className="step-n">1</span>¿Qué tipo de falla es?</legend>
        <div className="cat-grid">
          {categories.data?.map((c) => (
            <label key={c.id} className={`cat-tile ${v.categoryId === c.id ? 'is-on' : ''}`}>
              <input type="radio" name="category" value={c.id} checked={v.categoryId === c.id}
                     onChange={set('categoryId')} />
              <CategoryIcon name={c.name} size={28} />
              <strong>{c.name}</strong>
              {c.description && <small>{c.description}</small>}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="form-step">
        <legend><span className="step-n">2</span>¿Dónde está?</legend>
        <label className="field">
          <span>Edificio y aula o área</span>
          <select required value={v.locationId} onChange={set('locationId')}>
            <option value="" disabled>Elige la ubicación…</option>
            {Object.entries(byBuilding).map(([building, list]) => (
              <optgroup key={building} label={building}>
                {list.map((l) => <option key={l.id} value={l.id}>{l.roomOrArea}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className="form-step">
        <legend><span className="step-n">3</span>Cuéntanos qué pasa</legend>
        <label className="field">
          <span>Resumen en una línea</span>
          <input required minLength={5} maxLength={120} placeholder="Ej. El proyector no enciende"
                 value={v.title} onChange={set('title')} />
        </label>
        <label className="field">
          <span>Detalles</span>
          <textarea required minLength={10} maxLength={2000} rows={4}
                    placeholder="Qué pasó, desde cuándo y qué intentaste. Con más detalle se atiende más rápido."
                    value={v.description} onChange={set('description')} />
          <small className="hint">{v.description.length} de 2000 caracteres (mínimo 10)</small>
        </label>
      </fieldset>

      <fieldset className="form-step">
        <legend><span className="step-n">4</span>¿Qué tan urgente es?</legend>
        <div className="urgency">
          {PRIORITIES.map((p) => (
            <label key={p} className={`urgency-opt urg-${p} ${v.priority === p ? 'is-on' : ''}`}>
              <input type="radio" name="priority" value={p} checked={v.priority === p} onChange={set('priority')} />
              <strong>{PRIORITY_LABEL[p]}</strong>
              <small>{PRIORITY_HINT[p]}</small>
            </label>
          ))}
        </div>
      </fieldset>

      {noCatalogs && (
        <Alert>No hay tipos de falla o ubicaciones registradas. Pide al administrador que las dé de alta.</Alert>
      )}
      <Alert>{error || categories.error || locations.error}</Alert>
      <div className="form-actions">
        <button className="btn btn-signal btn-lg" disabled={busy}>{busy ? 'Enviando…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-ghost btn-lg" onClick={onCancel}>Cancelar</button>}
      </div>
    </form>
  );
}
