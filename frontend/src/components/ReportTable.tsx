import { Link } from 'react-router';
import type { Report } from '../api/types';
import { folio, timeAgo } from '../lib/labels';
import { PriorityTag, StatusBadge } from './Badges';

interface Props {
  reports: Report[];
  showCreator?: boolean;
  showTechnician?: boolean;
  renderAction?: (r: Report) => React.ReactNode;
}

export function ReportTable({ reports, showCreator, showTechnician, renderAction }: Props) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Reporte</th>
            <th scope="col">Lugar</th>
            {showCreator && <th scope="col">Reportó</th>}
            {showTechnician && <th scope="col">Técnico</th>}
            <th scope="col">Prioridad</th>
            <th scope="col">Estado</th>
            {renderAction && <th scope="col"><span className="sr-only">Acción</span></th>}
          </tr>
        </thead>
        <tbody>
          {reports.map((r) => (
            <tr key={r.id} className={`row-${r.status}`}>
              <td>
                <Link to={`/reportes/${r.id}`} className="report-link">
                  {r.title}
                </Link>
                <div className="row-meta">
                  <span className="folio">{folio(r.id)}</span>
                  <span>{r.category.name}</span>
                  <span>{timeAgo(r.createdAt)}</span>
                </div>
              </td>
              <td>
                {r.location.building}
                <div className="row-meta">{r.location.roomOrArea}</div>
              </td>
              {showCreator && <td>{r.creator.fullName}</td>}
              {showTechnician && (
                <td>{r.technician ? r.technician.fullName : <span className="muted">Sin asignar</span>}</td>
              )}
              <td><PriorityTag priority={r.priority} /></td>
              <td><StatusBadge status={r.status} /></td>
              {renderAction && <td className="cell-action">{renderAction(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
