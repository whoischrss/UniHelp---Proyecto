import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { api, errorMessage, SERVER_URL } from '../api/client';
import type { ReportDetail as Detail, ReportStatus, User } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../lib/useFetch';
import { ACTION_LABEL, folio, formatDate, STATUS_LABEL } from '../lib/labels';
import { PriorityTag, StatusBadge, Stars } from '../components/Badges';
import { StatusTrack } from '../components/StatusTrack';
import { Alert, Loading } from '../components/Feedback';
import { ReportForm } from '../components/ReportForm';

const CLOSED: ReportStatus[] = ['RESOLVED', 'CANCELLED'];
/** Acciones cuyo comentario es un dato corto que se lee en la misma línea. */
const INLINE = ['ASSIGNED', 'ATTACHMENT'];

export function ReportDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: report, setData, error, loading } = useFetch<Detail>(`/reports/${id}`);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(
    (location.state as { created?: boolean })?.created ? { tone: 'ok', text: 'Reporte enviado. Ya puedes darle seguimiento aquí.' } : null,
  );
  const [editing, setEditing] = useState(false);

  if (loading && !report) return <Loading />;
  if (error || !report || !user) {
    return (
      <section>
        <Alert>{error ?? 'No se encontró el reporte.'}</Alert>
        <Link to="/reportes">Volver a la lista</Link>
      </section>
    );
  }

  const isAdmin = user.role === 'ADMIN';
  const isOwner = report.creatorId === user.id;
  const isAssignedTech = report.technicianId === user.id;
  const closed = CLOSED.includes(report.status);
  const canParticipate = isAdmin || isOwner || isAssignedTech;

  /** Ejecuta una acción del API y reemplaza el reporte con la respuesta. */
  async function run(action: () => Promise<{ data: Detail }>, okText: string) {
    setMsg(null);
    try {
      const { data } = await action();
      setData(data);
      setMsg({ tone: 'ok', text: okText });
      return true;
    } catch (e) {
      setMsg({ tone: 'error', text: errorMessage(e) });
      return false;
    }
  }

  return (
    <article className="detail">
      <button type="button" className="back" onClick={() => navigate(-1)}>Volver</button>
      <header className="detail-head">
        <div className="detail-title">
          <span className="folio">{folio(report.id)}</span>
          <h1>{report.title}</h1>
          <div className="detail-tags">
            <StatusBadge status={report.status} />
            <PriorityTag priority={report.priority} />
          </div>
        </div>
        <StatusTrack status={report.status} assigned={!!report.technicianId} />
      </header>

      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

      <div className="detail-grid">
        <div className="detail-main">
          {editing ? (
            <ReportForm
              submitLabel="Guardar cambios"
              initial={{
                title: report.title, description: report.description, priority: report.priority,
                categoryId: report.category.id, locationId: report.location.id,
              }}
              onCancel={() => setEditing(false)}
              onSubmit={async (values) => {
                const ok = await run(() => api.patch(`/reports/${report.id}`, values), 'Cambios guardados.');
                if (ok) setEditing(false);
              }}
            />
          ) : (
            <section className="panel">
              <h2 className="panel-title">Descripción</h2>
              <p className="prose">{report.description}</p>
            </section>
          )}

          <Timeline report={report} />

          {canParticipate && (
            <CommentBox onSend={(comment) => run(() => api.post(`/reports/${report.id}/comments`, { comment }), 'Comentario agregado.')} />
          )}
        </div>

        <aside className="detail-side">
          <dl className="facts">
            <dt>Tipo de falla</dt><dd>{report.category.name}</dd>
            <dt>Ubicación</dt><dd>{report.location.building}, {report.location.roomOrArea}</dd>
            <dt>Reportó</dt><dd>{report.creator.fullName}</dd>
            <dt>Técnico</dt><dd>{report.technician?.fullName ?? <span className="muted">Sin asignar</span>}</dd>
            <dt>Creado</dt><dd>{formatDate(report.createdAt)}</dd>
            {report.rating !== null && (<><dt>Calificación</dt><dd><Stars value={report.rating} />{report.ratingComment && <p className="small">{report.ratingComment}</p>}</dd></>)}
          </dl>

          {isOwner && report.status === 'PENDING' && !editing && (
            <div className="side-actions">
              <button className="btn btn-ghost btn-block" onClick={() => setEditing(true)}>Editar reporte</button>
              <button className="btn btn-danger btn-block"
                      onClick={() => confirm('¿Cancelar este reporte? Ya no se atenderá.') &&
                        run(() => api.patch(`/reports/${report.id}/cancel`, {}), 'Reporte cancelado.')}>
                Cancelar reporte
              </button>
            </div>
          )}

          {user.role === 'TECHNICIAN' && !report.technicianId && report.status === 'PENDING' && (
            <button className="btn btn-primary btn-block"
                    onClick={() => run(() => api.patch(`/reports/${report.id}/take`), 'Ahora este reporte es tuyo.')}>
              Tomar este reporte
            </button>
          )}

          {isAdmin && !closed && <AssignBox report={report} onAssign={(technicianId) =>
            run(() => api.patch(`/reports/${report.id}/assign`, { technicianId }), 'Técnico asignado.')} />}

          {(isAdmin || (isAssignedTech && !closed)) && (
            <StatusBox report={report} isAdmin={isAdmin} onChange={(status, comment) =>
              run(() => api.patch(`/reports/${report.id}/status`, { status, comment: comment || undefined }),
                `Estado cambiado a ${STATUS_LABEL[status]}.`)} />
          )}

          {isOwner && report.status === 'RESOLVED' && report.rating === null && (
            <RateBox onRate={(rating, comment) =>
              run(() => api.patch(`/reports/${report.id}/rate`, { rating, comment: comment || undefined }), 'Gracias por calificar la atención.')} />
          )}

          <Attachments report={report} canUpload={canParticipate} onUpload={(file) => {
            const body = new FormData();
            body.append('file', file);
            return run(() => api.post(`/reports/${report.id}/attachments`, body), 'Archivo adjuntado.');
          }} />

          {isAdmin && (
            <button className="btn btn-danger btn-sm btn-block"
                    onClick={async () => {
                      if (!confirm('¿Eliminar definitivamente este reporte y su historial?')) return;
                      try { await api.delete(`/reports/${report.id}`); navigate('/reportes', { replace: true }); }
                      catch (e) { setMsg({ tone: 'error', text: errorMessage(e) }); }
                    }}>
              Eliminar reporte
            </button>
          )}
        </aside>
      </div>
    </article>
  );
}

function Timeline({ report }: { report: Detail }) {
  return (
    <section className="panel">
      <h2 className="panel-title">Historial</h2>
      <ol className="timeline">
        {report.logs.map((log) => (
          <li key={log.id} className={`tl-item tl-${log.action}`}>
            <div className="tl-head">
              <strong>{log.user.fullName}</strong>
              <span>{ACTION_LABEL[log.action] ?? log.action}</span>
              {log.newStatus && log.action !== 'CREATED' && (
                <span>a <StatusBadge status={log.newStatus} /></span>
              )}
              {log.comment && INLINE.includes(log.action) && <strong>{log.comment}</strong>}
              <time dateTime={log.createdAt}>{formatDate(log.createdAt)}</time>
            </div>
            {log.comment && !INLINE.includes(log.action) && <p className="tl-body">{log.comment}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function CommentBox({ onSend }: { onSend: (c: string) => Promise<boolean> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    if (await onSend(text.trim())) setText('');
    setBusy(false);
  }
  return (
    <form className="panel form" onSubmit={submit}>
      <label className="field">
        <span>Agregar comentario o nota técnica</span>
        <textarea rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div><button className="btn btn-primary" disabled={busy || !text.trim()}>Comentar</button></div>
    </form>
  );
}

function AssignBox({ report, onAssign }: { report: Detail; onAssign: (id: string) => Promise<boolean> }) {
  const techs = useFetch<User[]>('/users/technicians');
  const [tech, setTech] = useState(report.technicianId ?? '');
  return (
    <form className="side-box" onSubmit={(e) => { e.preventDefault(); if (tech) onAssign(tech); }}>
      <label className="field">
        <span>{report.technicianId ? 'Reasignar técnico' : 'Asignar técnico'}</span>
        <select value={tech} onChange={(e) => setTech(e.target.value)} required>
          <option value="" disabled>Selecciona…</option>
          {techs.data?.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
        </select>
      </label>
      {techs.data?.length === 0 && <p className="small muted">No hay técnicos activos. Créalos en Usuarios.</p>}
      <button className="btn btn-primary btn-block" disabled={!tech || tech === report.technicianId}>Asignar</button>
    </form>
  );
}

function StatusBox({ report, isAdmin, onChange }: {
  report: Detail; isAdmin: boolean; onChange: (s: ReportStatus, c: string) => Promise<boolean>;
}) {
  const options: ReportStatus[] = isAdmin
    ? ['PENDING', 'IN_PROGRESS', 'WAITING_PARTS', 'RESOLVED', 'CANCELLED']
    : ['IN_PROGRESS', 'WAITING_PARTS', 'RESOLVED', 'CANCELLED'];
  const [status, setStatus] = useState<ReportStatus | ''>('');
  const [comment, setComment] = useState('');
  const needsReason = !isAdmin && (status === 'WAITING_PARTS' || status === 'CANCELLED');
  return (
    <form className="side-box" onSubmit={async (e) => {
      e.preventDefault();
      if (status && (await onChange(status, comment))) { setStatus(''); setComment(''); }
    }}>
      <label className="field">
        <span>Cambiar estado</span>
        <select value={status} onChange={(e) => setStatus(e.target.value as ReportStatus)} required>
          <option value="" disabled>Selecciona…</option>
          {options.filter((s) => s !== report.status).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{needsReason ? 'Motivo (obligatorio)' : 'Nota (opcional)'}</span>
        <textarea rows={2} required={needsReason} value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      <button className="btn btn-primary btn-block" disabled={!status}>Actualizar estado</button>
    </form>
  );
}

function RateBox({ onRate }: { onRate: (r: number, c: string) => Promise<boolean> }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  return (
    <form className="side-box" onSubmit={(e) => { e.preventDefault(); if (rating) onRate(rating, comment); }}>
      <fieldset className="field">
        <legend>¿Cómo fue la atención?</legend>
        <div className="rate">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? 'is-on' : ''}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
              <span aria-hidden>★</span><span className="sr-only">{n} de 5</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field"><span>Comentario (opcional)</span>
        <textarea rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
      <button className="btn btn-primary btn-block" disabled={!rating}>Enviar calificación</button>
    </form>
  );
}

function Attachments({ report, canUpload, onUpload }: {
  report: Detail; canUpload: boolean; onUpload: (f: File) => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="side-box">
      <h2 className="panel-title">Evidencias</h2>
      {report.attachments.length === 0 && <p className="small muted">Sin archivos adjuntos.</p>}
      <ul className="files">
        {report.attachments.map((a) => (
          <li key={a.id}>
            <a href={`${SERVER_URL}${a.fileUrl}`} target="_blank" rel="noreferrer">
              {a.fileType.startsWith('image/')
                ? <img src={`${SERVER_URL}${a.fileUrl}`} alt={a.fileName} loading="lazy" />
                : <span className="file-pdf">PDF</span>}
              <span>{a.fileName}</span>
            </a>
          </li>
        ))}
      </ul>
      {canUpload && (
        <label className="btn btn-ghost btn-block file-input">
          {busy ? 'Subiendo…' : 'Adjuntar foto o PDF'}
          <input type="file" accept="image/*,application/pdf" disabled={busy}
                 onChange={async (e) => {
                   const file = e.target.files?.[0];
                   e.target.value = '';
                   if (!file) return;
                   setBusy(true);
                   await onUpload(file);
                   setBusy(false);
                 }} />
        </label>
      )}
      <p className="small muted">Imágenes o PDF de hasta 5 MB.</p>
    </section>
  );
}
