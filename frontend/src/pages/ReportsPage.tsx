import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, errorMessage } from '../api/client';
import type { Report, ReportStatus } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../lib/useFetch';
import { STATUS_LABEL, STATUSES } from '../lib/labels';
import { ReportTable } from '../components/ReportTable';
import { Alert, Empty, Loading } from '../components/Feedback';

/** Lista de reportes según el rol. `pool` = bolsa de pendientes para técnicos. */
export function ReportsPage({ pool = false }: { pool?: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<ReportStatus | ''>('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [actionError, setActionError] = useState('');

  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (query) params.set('search', query);
  if (user?.role === 'TECHNICIAN') params.set('scope', pool ? 'pool' : 'assigned');
  const { data, error, loading, reload } = useFetch<Report[]>(`/reports?${params}`);

  if (!user) return null;
  const isAdmin = user.role === 'ADMIN';
  const isTech = user.role === 'TECHNICIAN';

  const title = pool
    ? 'Pendientes sin asignar'
    : isTech ? 'Mi bandeja' : isAdmin ? 'Todos los reportes' : 'Mis reportes';
  const intro = pool
    ? 'Reportes nuevos que nadie ha tomado. Toma los que correspondan a tu área.'
    : isTech
      ? 'Reportes asignados a ti. Abre uno para actualizar su estado o dejar una nota técnica.'
      : isAdmin
        ? 'Todos los reportes de la institución. Asigna técnico desde el detalle de cada reporte.'
        : 'Las fallas que has reportado y en qué va cada una.';

  async function take(r: Report) {
    setActionError('');
    try {
      await api.patch(`/reports/${r.id}/take`);
      navigate(`/reportes/${r.id}`);
    } catch (e) {
      setActionError(errorMessage(e));
      reload();
    }
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">{intro}</p>
        </div>
        {(user.role === 'SOLICITANT' || isAdmin) && (
          <Link to="/reportes/nuevo" className="btn btn-primary">Reportar una falla</Link>
        )}
      </header>

      <form className="filters" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); }}>
        <label className="field field-inline">
          <span>Buscar</span>
          <input type="search" placeholder="Título o descripción" value={search}
                 onChange={(e) => setSearch(e.target.value)} />
        </label>
        {!pool && (
          <label className="field field-inline">
            <span>Estado</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as ReportStatus | '')}>
              <option value="">Todos</option>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
        )}
        <button className="btn btn-ghost">Buscar</button>
      </form>

      <Alert>{error || actionError}</Alert>
      {loading && !data ? (
        <Loading />
      ) : data && data.length > 0 ? (
        <ReportTable
          reports={data}
          showCreator={user.role !== 'SOLICITANT'}
          showTechnician={user.role !== 'TECHNICIAN'}
          renderAction={pool ? (r) => (
            <button className="btn btn-primary btn-sm" onClick={() => take(r)}>Tomar</button>
          ) : undefined}
        />
      ) : (
        <Empty title={pool ? 'No hay pendientes sin asignar' : 'No hay reportes que mostrar'}>
          {user.role === 'SOLICITANT' && !query && !status && (
            <p>Cuando algo falle en tu aula u oficina, <Link to="/reportes/nuevo">repórtalo aquí</Link>.</p>
          )}
          {(query || status) && <p className="muted">Prueba con otros filtros.</p>}
        </Empty>
      )}
    </section>
  );
}
