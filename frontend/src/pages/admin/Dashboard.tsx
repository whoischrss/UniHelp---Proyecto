import { Link } from 'react-router';
import type { DashboardStats, ReportStatus } from '../../api/types';
import { useFetch } from '../../lib/useFetch';
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from '../../lib/labels';
import { Alert, Loading } from '../../components/Feedback';

export function Dashboard() {
  const { data: s, error, loading } = useFetch<DashboardStats>('/dashboard/stats');
  if (loading && !s) return <Loading />;
  if (error || !s) return <Alert>{error}</Alert>;

  const open = s.byStatus.PENDING + s.byStatus.IN_PROGRESS + s.byStatus.WAITING_PARTS;
  const maxCat = Math.max(1, ...s.byCategory.map((c) => c.count));

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Panel general</h1>
          <p className="muted">Cómo va la atención de fallas en la institución.</p>
        </div>
      </header>

      <div className="headline">
        <p className="headline-main">
          <strong>{open}</strong> {open === 1 ? 'reporte abierto' : 'reportes abiertos'}
          {s.unassigned > 0 && (
            <> y <Link to="/reportes">{s.unassigned} sin técnico asignado</Link></>
          )}
        </p>
        <p className="muted">
          De {plural(s.total, 'reporte', 'reportes')} en total se han resuelto {s.byStatus.RESOLVED}.{' '}
          {s.avgRating !== null
            ? `Los solicitantes califican la atención con ${s.avgRating} de 5 (${plural(s.ratedCount, 'calificación', 'calificaciones')}).`
            : 'Aún no hay calificaciones de los solicitantes.'}
        </p>
      </div>

      <div className="stats-grid">
        <section className="panel">
          <h2 className="panel-title">Por estado</h2>
          <StatusBar byStatus={s.byStatus} total={s.total} />
          <ul className="legend">
            {STATUSES.map((st) => (
              <li key={st}><span className={`swatch status-${st}`} />{STATUS_LABEL[st]}<b>{s.byStatus[st]}</b></li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2 className="panel-title">Por urgencia</h2>
          <ul className="legend">
            {PRIORITIES.map((p) => (
              <li key={p}><span className={`swatch priority-${p}`} />{PRIORITY_LABEL[p]}<b>{s.byPriority[p]}</b></li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2 className="panel-title">Fallas por tipo</h2>
          <ul className="bars">
            {s.byCategory.map((c) => (
              <li key={c.name}>
                <span>{c.name}</span>
                <span className="bar"><span style={{ width: `${(c.count / maxCat) * 100}%` }} /></span>
                <b>{c.count}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2 className="panel-title">Carga por técnico</h2>
          {s.byTechnician.length === 0 ? <p className="muted small">No hay técnicos registrados.</p> : (
            <table className="table table-compact">
              <thead><tr><th>Técnico</th><th>Abiertos</th><th>Resueltos</th><th>Total</th></tr></thead>
              <tbody>
                {s.byTechnician.map((t) => (
                  <tr key={t.name}><td>{t.name}</td><td>{t.open}</td><td>{t.resolved}</td><td>{t.assigned}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </section>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function StatusBar({ byStatus, total }: { byStatus: Record<ReportStatus, number>; total: number }) {
  if (total === 0) return <p className="muted small">Todavía no hay reportes.</p>;
  return (
    <div className="stack-bar" role="img"
         aria-label={STATUSES.map((s) => `${STATUS_LABEL[s]}: ${byStatus[s]}`).join(', ')}>
      {STATUSES.filter((s) => byStatus[s] > 0).map((s) => (
        <span key={s} className={`status-${s}`} style={{ flexGrow: byStatus[s] }} />
      ))}
    </div>
  );
}
