import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, errorMessage } from '../api/client';
import type { Report, ReportStatus } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../lib/useFetch';
import { STATUS_LABEL, STATUSES } from '../lib/labels';
import { ReportTable } from '../components/ReportTable';
import { Alert, Empty, Loading } from '../components/Feedback';
import { IconPlus, IconSearch } from '../components/Icons';
import { useToast } from '../components/Toast';

type Tab = ReportStatus | 'ALL' | 'OPEN';
const OPEN: ReportStatus[] = ['PENDING', 'IN_PROGRESS', 'WAITING_PARTS'];

/** Lista de reportes según el rol. `pool` = pendientes sin asignar (técnicos). */
export function ReportsPage({ pool = false }: { pool?: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>(pool ? 'ALL' : 'OPEN');
  const [search, setSearch] = useState('');

  const scope = user?.role === 'TECHNICIAN' ? `?scope=${pool ? 'pool' : 'assigned'}` : '';
  const { data, error, loading, reload } = useFetch<Report[]>(`/reports${scope}`);

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { ALL: 0, OPEN: 0, PENDING: 0, IN_PROGRESS: 0, WAITING_PARTS: 0, RESOLVED: 0, CANCELLED: 0 };
    data?.forEach((r) => {
      c.ALL++;
      c[r.status]++;
      if (OPEN.includes(r.status)) c.OPEN++;
    });
    return c;
  }, [data]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((r) => {
      if (tab === 'OPEN' && !OPEN.includes(r.status)) return false;
      if (tab !== 'ALL' && tab !== 'OPEN' && r.status !== tab) return false;
      if (!q) return true;
      return [r.title, r.description, r.location.building, r.location.roomOrArea, r.category.name, r.creator.fullName]
        .some((s) => s.toLowerCase().includes(q));
    });
  }, [data, tab, search]);

  if (!user) return null;
  const isAdmin = user.role === 'ADMIN';
  const isTech = user.role === 'TECHNICIAN';
  const canCreate = user.role === 'SOLICITANT' || isAdmin;

  const title = pool ? 'Reportes sin asignar' : isTech ? 'Mi bandeja' : isAdmin ? 'Todos los reportes' : 'Mis reportes';
  const intro = pool
    ? 'Nadie ha tomado estos reportes todavía. Toma los que puedas atender y pasarán a tu bandeja.'
    : isTech
      ? 'Los reportes que tienes asignados. Ábrelos para actualizar su estado.'
      : isAdmin
        ? 'Todo lo que se ha reportado en la institución.'
        : 'Las fallas que has reportado y en qué va cada una.';

  // Solo se muestran los estados que tienen reportes (más el actual), para no llenar de ceros.
  const tabs: { key: Tab; label: string }[] = [
    { key: 'OPEN', label: 'Abiertos' },
    ...STATUSES.filter((s) => counts[s] > 0 || tab === s).map((s) => ({ key: s as Tab, label: STATUS_LABEL[s] })),
    { key: 'ALL', label: 'Todos' },
  ];

  async function take(r: Report) {
    try {
      await api.patch(`/reports/${r.id}/take`);
      toast('ok', `Tomaste "${r.title}". Ya está en tu bandeja.`);
      navigate(`/reportes/${r.id}`);
    } catch (e) {
      toast('error', errorMessage(e));
      reload();
    }
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="lede">{intro}</p>
        </div>
        {canCreate && (
          <Link to="/reportes/nuevo" className="btn btn-signal">
            <IconPlus size={18} /> Reportar una falla
          </Link>
        )}
      </header>

      <div className="toolbar">
        {!pool && (
          <div className="tabs" role="tablist" aria-label="Filtrar por estado">
            {tabs.map((t) => (
              <button key={t.key} role="tab" aria-selected={tab === t.key}
                      className={`tab ${t.key !== 'ALL' && t.key !== 'OPEN' ? `tab-${t.key}` : ''}`}
                      onClick={() => setTab(t.key)}>
                {t.label}
                <span className="tab-count">{counts[t.key]}</span>
              </button>
            ))}
          </div>
        )}
        <label className="search">
          <IconSearch size={18} />
          <span className="sr-only">Buscar</span>
          <input type="search" placeholder="Buscar por título, lugar o persona"
                 value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>

      <Alert>{error}</Alert>
      {loading && !data ? (
        <Loading />
      ) : visible.length > 0 ? (
        <ReportTable
          reports={visible}
          showCreator={user.role !== 'SOLICITANT'}
          showTechnician={user.role !== 'TECHNICIAN'}
          renderAction={pool ? (r) => (
            <button className="btn btn-primary btn-sm" onClick={() => take(r)}>Tomar</button>
          ) : undefined}
        />
      ) : (
        <Empty title={emptyTitle(pool, counts.ALL, !!search.trim())}>
          {counts.ALL === 0 && user.role === 'SOLICITANT' && (
            <>
              <p>Cuando algo falle en tu aula u oficina, repórtalo y aquí verás su avance.</p>
              <Link to="/reportes/nuevo" className="btn btn-signal"><IconPlus size={18} /> Reportar una falla</Link>
            </>
          )}
          {counts.ALL > 0 && (
            <button className="btn btn-ghost" onClick={() => { setTab('ALL'); setSearch(''); }}>Ver todos los reportes</button>
          )}
        </Empty>
      )}
    </section>
  );
}

function emptyTitle(pool: boolean, total: number, searching: boolean) {
  if (pool && total === 0) return 'No hay reportes esperando técnico';
  if (total === 0) return 'Todavía no hay reportes';
  if (searching) return 'Ningún reporte coincide con la búsqueda';
  return 'No hay reportes en este estado';
}
