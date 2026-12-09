import { Link } from 'react-router';
import type { Report } from '../api/types';
import { folio, timeAgo } from '../lib/labels';
import { PriorityTag, StatusBadge } from './Badges';
import { CategoryIcon, IconClip } from './Icons';

interface Props {
  reports: Report[];
  showCreator?: boolean;
  showTechnician?: boolean;
  renderAction?: (r: Report) => React.ReactNode;
}

export function ReportTable({ reports, showCreator, showTechnician, renderAction }: Props) {
  return (
    <ul className="report-list">
      {reports.map((r) => (
        <li key={r.id} className={`report-row row-${r.status}`}>
          <span className="report-icon" aria-hidden><CategoryIcon name={r.category.name} size={22} /></span>
          <div className="report-main">
            <Link to={`/reportes/${r.id}`} className="report-link">{r.title}</Link>
            <div className="row-meta">
              <span className="folio">{folio(r.id)}</span>
              <span>{r.location.building}, {r.location.roomOrArea}</span>
              {showCreator && <span>Reportó {r.creator.fullName}</span>}
              {!!r._count?.attachments && (
                <span className="meta-icon"><IconClip size={14} />{r._count.attachments}</span>
              )}
            </div>
          </div>
          {showTechnician && (
            <div className="report-tech">
              {r.technician
                ? <span>{r.technician.fullName}</span>
                : OPEN_NO_TECH.includes(r.status) && <span className="unassigned">Sin técnico</span>}
            </div>
          )}
          <div className="report-tags">
            <StatusBadge status={r.status} />
            <PriorityTag priority={r.priority} />
          </div>
          <time className="report-time" dateTime={r.updatedAt}>{timeAgo(r.updatedAt)}</time>
          {renderAction && <div className="report-action">{renderAction(r)}</div>}
        </li>
      ))}
    </ul>
  );
}

const OPEN_NO_TECH = ['PENDING', 'IN_PROGRESS', 'WAITING_PARTS'];
