import type { Priority, ReportStatus } from '../api/types';
import { PRIORITY_LABEL, STATUS_LABEL } from '../lib/labels';

export function StatusBadge({ status }: { status: ReportStatus }) {
  return <span className={`status status-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function PriorityTag({ priority }: { priority: Priority }) {
  return <span className={`priority priority-${priority}`}>{PRIORITY_LABEL[priority]}</span>;
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="stars" aria-label={`${value} de 5`}>
      {'★'.repeat(value)}
      <span className="stars-off">{'★'.repeat(5 - value)}</span>
    </span>
  );
}
