import { Link } from 'react-router';
import type { DashboardStats, Priority, Report, ReportStatus } from '../../api/types';
import { useFetch } from '../../lib/useFetch';
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from '../../lib/labels';
import { Alert, Loading } from '../../components/Feedback';
import { ReportTable } from '../../components/ReportTable';
import { IconCheck } from '../../components/Icons';

const OPEN: ReportStatus[] = ['PENDING', 'IN_PROGRESS', 'WAITING_PARTS'];
const RANK: Record<Priority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function Dashboard() {
  const stats = useFetch<DashboardStats>('/dashboard/stats');
  const reports = useFetch<Report[]>('/reports');
  const s = stats.data;
  if ((stats.loading && !s) || (reports.loading && !reports.data)) return <Loading />;
  if (stats.error || !s) return <Alert>{stats.error}</Alert>;

  // Lo que necesita intervención: abiertos sin técnico, o críticos/altos aún abiertos.
  const attention = (reports.data ?? [])
    .filter((r) => OPEN.includes(r.status) && (!r.technicianId || r.priority === 'CRITICAL'))
    .sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.createdAt.localeCompare(b.createdAt));
  const open = s.byStatus.PENDING + s.byStatus.IN_PROGRESS + s.byStatus.WAITING_PARTS;
  const maxCat = Math.max(1, ...s.byCategory.map((c) => c.count));

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>Panel general</h1>
          <p className="lede">
            {plural(open, 'reporte abierto', 'reportes abiertos')} de {s.total} en total.{' '}
            {s.avgRating !== null
              ? `Los solicitantes califican la atención con ${s.avgRating} de 5.`
              : 'Aún no hay calificaciones.'}
          </p>
        </div>
      </header>

      <section className="attention" aria-labelledby="att-title">
        <div className="attention-head">
          <h2 id="att-title">Requiere tu atención</h2>
          <span className="attention-count">{attention.length}</span>
        </div>
        {attention.length > 0 ? (
          <>
            <p className="small">Reportes abiertos sin técnico, y los críticos que siguen abiertos. Ábrelos para asignar.</p>
            <ReportTable reports={attention} showCreator showTechnician />
          </>
        ) : (
          <p className="all-clear"><IconCheck size={20} /> Todo está asignado y no hay reportes críticos abiertos.</p>
        )}
      </section>

      <div className="stats-grid">
        <section className="panel stat-wide">
          <h2 className="panel-title">Reportes por estado</h2>
          <StatusBar byStatus={s.byStatus} total={s.total} />
          <ul className="legend legend-row">
            {STATUSES.map((st) => (
              <li key={st}>
                <span className={`swatch status-${st}`} />
                <Link to="/reportes">{STATUS_LABEL[st]}</Link>
                <b>{s.byStatus[st]}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2 className="panel-title">Carga por técnico</h2>
          {s.byTechnician.length === 0 ? <p className="muted small">No hay técnicos registrados. <Link to="/usuarios">Crea uno</Link>.</p> : (
            <ul className="tech-load">
              {s.byTechnician.map((t) => (
                <li key={t.name}>
                  <span className="tech-name">{t.name}</span>
                  <span className="tech-open"><b>{t.open}</b> abiertos</span>
                  <span className="tech-done">{t.resolved} resueltos</span>
                </li>
              ))}
            </ul>
          )}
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
          <h2 className="panel-title">Por urgencia</h2>
          <ul className="legend">
            {PRIORITIES.map((p) => (
              <li key={p}><span className={`swatch priority-${p}`} />{PRIORITY_LABEL[p]}<b>{s.byPriority[p]}</b></li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}

function StatusBar({ byStatus, total }: { byStatus: Record<ReportStatus, number>; total: number }) {
  if (total === 0) return <p className="muted small">Todavía no hay reportes.</p>;
  return (
    <div className="stack-bar" role="img"
         aria-label={STATUSES.map((s) => `${STATUS_LABEL[s]}: ${byStatus[s]}`).join(', ')}>
      {STATUSES.filter((s) => byStatus[s] > 0).map((s) => (
        <span key={s} className={`status-${s}`} style={{ flexGrow: byStatus[s] }}>{byStatus[s]}</span>
      ))}
    </div>
  );
}
