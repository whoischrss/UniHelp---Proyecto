import type { Priority, ReportStatus, Role } from '../api/types';

export const STATUS_LABEL: Record<ReportStatus, string> = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En proceso',
  WAITING_PARTS: 'Esperando piezas',
  RESOLVED: 'Resuelto',
  CANCELLED: 'Cancelado',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Crítica',
};

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Administrador',
  TECHNICIAN: 'Técnico',
  SOLICITANT: 'Solicitante',
};

export const ACTION_LABEL: Record<string, string> = {
  CREATED: 'Creó el reporte',
  UPDATED: 'Editó el reporte',
  ASSIGNED: 'Asignó el reporte a',
  TAKEN: 'Tomó el reporte para atenderlo',
  STATUS_CHANGED: 'Cambió el estado a',
  CANCELLED: 'Canceló el reporte',
  COMMENT: 'Comentó',
  RATED: 'Calificó la atención',
  ATTACHMENT: 'Adjuntó',
};

export const STATUSES = Object.keys(STATUS_LABEL) as ReportStatus[];
export const PRIORITIES = Object.keys(PRIORITY_LABEL) as Priority[];

/** Folio corto y legible a partir del UUID. */
export const folio = (id: string) => `UH-${id.slice(0, 6).toUpperCase()}`;

const dateFmt = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = (iso: string) => dateFmt.format(new Date(iso));

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
export function timeAgo(iso: string) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
}
