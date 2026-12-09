import type { ReportStatus } from '../api/types';

/** Recorrido del reporte: Pendiente → En proceso → Resuelto. */
const STEPS: { key: string; label: string; reached: ReportStatus[] }[] = [
  { key: 'p', label: 'Recibido', reached: ['PENDING', 'IN_PROGRESS', 'WAITING_PARTS', 'RESOLVED'] },
  { key: 'a', label: 'En atención', reached: ['IN_PROGRESS', 'WAITING_PARTS', 'RESOLVED'] },
  { key: 'r', label: 'Resuelto', reached: ['RESOLVED'] },
];

export function StatusTrack({ status, assigned }: { status: ReportStatus; assigned: boolean }) {
  if (status === 'CANCELLED') {
    return (
      <div className="track track-cancelled" role="status">
        Este reporte fue cancelado y ya no se atenderá.
      </div>
    );
  }
  const current = STEPS.filter((s) => s.reached.includes(status)).length - 1;
  const finished = status === 'RESOLVED';
  return (
    <ol className="track" aria-label="Avance del reporte">
      {STEPS.map((s, i) => {
        const done = i <= current;
        let note = '';
        if (i === 0) note = assigned ? 'Con técnico asignado' : 'Esperando técnico';
        if (i === 1 && status === 'WAITING_PARTS') note = 'Esperando piezas';
        return (
          <li key={s.key} className={`track-step ${done ? 'is-done' : ''} ${i === current && !finished ? 'is-current' : ''}`}
              aria-current={i === current ? 'step' : undefined}>
            <span className="track-dot" aria-hidden />
            <span className="track-label">{s.label}</span>
            {note && i === current && <span className="track-note">{note}</span>}
          </li>
        );
      })}
    </ol>
  );
}
