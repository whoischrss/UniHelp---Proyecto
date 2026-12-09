import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, errorMessage, SERVER_URL } from '../api/client';
import type { ReportDetail as Detail, ReportStatus, User } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../lib/useFetch';
import { ACTION_LABEL, folio, formatDate, STATUS_LABEL } from '../lib/labels';
import { PriorityTag, StatusBadge, Stars } from '../components/Badges';
import { StatusTrack } from '../components/StatusTrack';
import { Alert, Loading } from '../components/Feedback';
import { ReportForm } from '../components/ReportForm';
import { CategoryIcon, IconArrowLeft, IconClip, IconPin } from '../components/Icons';
import { useToast } from '../components/Toast';

const CLOSED: ReportStatus[] = ['RESOLVED', 'CANCELLED'];
/** Acciones cuyo comentario es un dato corto que se lee en la misma línea. */
const INLINE = ['ASSIGNED', 'ATTACHMENT'];
/** Estados que un técnico debe justificar. */
const NEEDS_REASON: ReportStatus[] = ['WAITING_PARTS', 'CANCELLED'];

type Run = (action: () => Promise<{ data: Detail }>, okText: string) => Promise<boolean>;

export function ReportDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: report, setData, error, loading } = useFetch<Detail>(`/reports/${id}`);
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
  const canParticipate = isAdmin || isOwner || isAssignedTech;

  /** Ejecuta una acción del API, reemplaza el reporte con la respuesta y avisa. */
  const run: Run = async (action, okText) => {
    try {
      const { data } = await action();
      setData(data);
      toast('ok', okText);
      return true;
    } catch (e) {
      toast('error', errorMessage(e));
      return false;
    }
  };

  return (
    <article className="detail">
      <button type="button" className="back" onClick={() => navigate(-1)}>
        <IconArrowLeft size={18} /> Volver
      </button>

      <header className={`detail-head head-${report.status}`}>
        <div className="detail-title">
          <span className="folio folio-lg">{folio(report.id)}</span>
          <h1>{report.title}</h1>
          <div className="detail-tags">
            <StatusBadge status={report.status} />
            <PriorityTag priority={report.priority} />
            <span className="meta-icon"><CategoryIcon name={report.category.name} size={16} />{report.category.name}</span>
            <span className="meta-icon"><IconPin size={16} />{report.location.building}, {report.location.roomOrArea}</span>
          </div>
        </div>
        <StatusTrack status={report.status} assigned={!!report.technicianId} />
      </header>

      <NextStep report={report} user={user} run={run} onEdit={() => setEditing(true)} />

      <div className="detail-grid">
        <div className="detail-main">
          {editing ? (
            <section className="panel">
              <h2 className="panel-title">Editar reporte</h2>
              <ReportForm
                submitLabel="Guardar cambios"
                initial={{
                  title: report.title, description: report.description, priority: report.priority,
                  categoryId: report.category.id, locationId: report.location.id,
                }}
                onCancel={() => setEditing(false)}
                onSubmit={async (values) => {
                  if (await run(() => api.patch(`/reports/${report.id}`, values), 'Cambios guardados.')) setEditing(false);
                }}
              />
            </section>
          ) : (
            <section className="panel">
              <h2 className="panel-title">Descripción</h2>
              <p className="prose">{report.description}</p>
            </section>
          )}

          <section className="panel">
            <h2 className="panel-title">Historial</h2>
            <Timeline report={report} />
            {canParticipate && (
              <CommentBox onSend={(comment) =>
                run(() => api.post(`/reports/${report.id}/comments`, { comment }), 'Comentario agregado.')} />
            )}
          </section>
        </div>

        <aside className="detail-side">
          <dl className="facts">
            <dt>Reportó</dt><dd>{report.creator.fullName}</dd>
            <dt>Técnico</dt><dd>{report.technician?.fullName ?? <span className="unassigned">Sin asignar</span>}</dd>
            <dt>Creado</dt><dd>{formatDate(report.createdAt)}</dd>
            <dt>Actualizado</dt><dd>{formatDate(report.updatedAt)}</dd>
            {report.rating !== null && (
              <>
                <dt>Calificación</dt>
                <dd><Stars value={report.rating} />{report.ratingComment && <p className="small">"{report.ratingComment}"</p>}</dd>
              </>
            )}
          </dl>

          <Attachments report={report} canUpload={canParticipate} onUpload={(file) => {
            const body = new FormData();
            body.append('file', file);
            return run(() => api.post(`/reports/${report.id}/attachments`, body), 'Archivo adjuntado.');
          }} />

          {isAdmin && (
            <details className="admin-tools">
              <summary>Herramientas de administrador</summary>
              {!CLOSED.includes(report.status) && report.technicianId && (
                <AssignBox report={report} label="Reasignar a otro técnico"
                           onAssign={(technicianId) => run(() => api.patch(`/reports/${report.id}/assign`, { technicianId }), 'Técnico reasignado.')} />
              )}
              <StatusButtons report={report} isAdmin run={run} all />
              <button className="btn btn-danger btn-sm"
                      onClick={async () => {
                        if (!confirm('¿Eliminar definitivamente este reporte y su historial?')) return;
                        try {
                          await api.delete(`/reports/${report.id}`);
                          toast('ok', 'Reporte eliminado.');
                          navigate('/reportes', { replace: true });
                        } catch (e) { toast('error', errorMessage(e)); }
                      }}>
                Eliminar reporte
              </button>
            </details>
          )}
        </aside>
      </div>
    </article>
  );
}

/** Le dice a cada persona qué le toca hacer ahora con este reporte. */
function NextStep({ report, user, run, onEdit }: { report: Detail; user: User; run: Run; onEdit: () => void }) {
  const s = report.status;
  const tech = report.technician?.fullName;
  const closed = CLOSED.includes(s);
  let title = '';
  let body: React.ReactNode = null;
  let tone: 'action' | 'info' | 'done' = 'info';

  if (user.role === 'ADMIN') {
    if (!closed && !report.technicianId) {
      tone = 'action';
      title = 'Asigna un técnico para que empiece la atención';
      body = <AssignBox report={report} label="Técnico" inline
                        onAssign={(technicianId) => run(() => api.patch(`/reports/${report.id}/assign`, { technicianId }), 'Técnico asignado.')} />;
    } else if (!closed) {
      title = `${tech} está a cargo`;
      body = <p>No necesitas hacer nada. Si hace falta, reasigna o cambia el estado en las herramientas de administrador.</p>;
    } else {
      tone = 'done';
      title = s === 'RESOLVED' ? 'Reporte resuelto' : 'Reporte cancelado';
      body = <p>Si la falla volvió, reábrelo desde las herramientas de administrador.</p>;
    }
  } else if (user.role === 'TECHNICIAN') {
    if (!report.technicianId && s === 'PENDING') {
      tone = 'action';
      title = 'Nadie ha tomado este reporte';
      body = (
        <button className="btn btn-signal"
                onClick={() => run(() => api.patch(`/reports/${report.id}/take`), 'El reporte ya está en tu bandeja.')}>
          Tomar este reporte
        </button>
      );
    } else if (report.technicianId === user.id && !closed) {
      tone = 'action';
      title = s === 'PENDING' ? 'Márcalo En proceso cuando empieces a revisarlo'
        : s === 'IN_PROGRESS' ? 'Márcalo como Resuelto cuando quede listo'
        : 'Cuando lleguen las piezas, regrésalo a En proceso';
      body = <StatusButtons report={report} run={run} />;
    } else {
      tone = 'done';
      title = s === 'RESOLVED' ? 'Reporte resuelto' : 'Reporte cerrado';
      body = <p>Solo un administrador puede reabrirlo.</p>;
    }
  } else {
    if (s === 'PENDING' && !report.technicianId) {
      title = 'Tu reporte espera a un técnico';
      body = (
        <div className="next-actions">
          <p>Mientras tanto puedes adjuntar fotos o corregir los datos.</p>
          <button className="btn btn-ghost" onClick={onEdit}>Editar reporte</button>
          <button className="btn btn-danger"
                  onClick={() => confirm('¿Cancelar este reporte? Ya no se atenderá.') &&
                    run(() => api.patch(`/reports/${report.id}/cancel`, {}), 'Reporte cancelado.')}>
            Cancelar reporte
          </button>
        </div>
      );
    } else if (s === 'PENDING' || s === 'IN_PROGRESS') {
      title = `${tech} está atendiendo tu reporte`;
      body = <p>Las notas del técnico aparecerán en el historial. Si necesitas decirle algo, deja un comentario.</p>;
    } else if (s === 'WAITING_PARTS') {
      title = 'El técnico está esperando piezas';
      body = <p>La reparación continúa en cuanto lleguen. El motivo está en el historial.</p>;
    } else if (s === 'RESOLVED' && report.rating === null) {
      tone = 'action';
      title = 'Quedó resuelto. ¿Cómo fue la atención?';
      body = <RateBox onRate={(rating, comment) =>
        run(() => api.patch(`/reports/${report.id}/rate`, { rating, comment: comment || undefined }), 'Gracias por calificar la atención.')} />;
    } else {
      tone = 'done';
      title = s === 'RESOLVED' ? 'Reporte resuelto y calificado' : 'Reporte cancelado';
      body = <p>{s === 'RESOLVED' ? 'Gracias por tu opinión.' : 'Si la falla sigue, crea un reporte nuevo.'}</p>;
    }
  }

  return (
    <section className={`next-step next-${tone}`} aria-labelledby="next-title">
      <h2 id="next-title">{title}</h2>
      {body}
    </section>
  );
}

function StatusButtons({ report, isAdmin = false, all = false, run }: {
  report: Detail; isAdmin?: boolean; all?: boolean; run: Run;
}) {
  const [note, setNote] = useState('');
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const toast = useToast();
  const s = report.status;
  const options: ReportStatus[] = all
    ? (['PENDING', 'IN_PROGRESS', 'WAITING_PARTS', 'RESOLVED', 'CANCELLED'] as ReportStatus[]).filter((x) => x !== s)
    : s === 'PENDING' ? ['IN_PROGRESS', 'WAITING_PARTS', 'RESOLVED', 'CANCELLED']
    : s === 'IN_PROGRESS' ? ['RESOLVED', 'WAITING_PARTS', 'CANCELLED']
    : ['IN_PROGRESS', 'RESOLVED', 'CANCELLED'];
  const [primary, ...rest] = options;

  async function change(to: ReportStatus) {
    if (!isAdmin && NEEDS_REASON.includes(to) && !note.trim()) {
      toast('error', `Escribe el motivo antes de marcarlo como ${STATUS_LABEL[to]}.`);
      noteRef.current?.focus();
      return;
    }
    if (await run(() => api.patch(`/reports/${report.id}/status`, { status: to, comment: note.trim() || undefined }),
      `Estado cambiado a ${STATUS_LABEL[to]}.`)) setNote('');
  }

  return (
    <div className="status-actions">
      <label className="field">
        <span>{all ? 'Cambiar estado (nota opcional)' : 'Nota para el historial'}</span>
        <textarea ref={noteRef} rows={2} value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder={all ? '' : 'Qué hiciste o, si esperas piezas o cancelas, el motivo'} />
      </label>
      <div className="status-buttons">
        {!all && (
          <button className={`btn btn-status st-${primary}`} onClick={() => change(primary)}>
            Marcar {STATUS_LABEL[primary]}
          </button>
        )}
        {(all ? options : rest).map((o) => (
          <button key={o} className={`btn btn-ghost btn-sm ${o === 'CANCELLED' ? 'btn-ghost-danger' : ''}`} onClick={() => change(o)}>
            {STATUS_LABEL[o]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Timeline({ report }: { report: Detail }) {
  return (
    <ol className="timeline">
      {report.logs.map((log) => (
        <li key={log.id} className={`tl-item tl-${log.action}`}>
          <div className="tl-head">
            <strong>{log.user.fullName}</strong>
            <span>{ACTION_LABEL[log.action] ?? log.action}</span>
            {log.newStatus && log.action !== 'CREATED' && <StatusBadge status={log.newStatus} />}
            {log.comment && INLINE.includes(log.action) && <strong>{log.comment}</strong>}
            <time dateTime={log.createdAt}>{formatDate(log.createdAt)}</time>
          </div>
          {log.comment && !INLINE.includes(log.action) && <p className="tl-body">{log.comment}</p>}
        </li>
      ))}
    </ol>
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
    <form className="comment-box" onSubmit={submit}>
      <label className="sr-only" htmlFor="comment">Escribe un comentario</label>
      <textarea id="comment" rows={2} maxLength={1000} placeholder="Escribe un comentario o nota técnica…"
                value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-primary" disabled={busy || !text.trim()}>Comentar</button>
    </form>
  );
}

function AssignBox({ report, label, inline = false, onAssign }: {
  report: Detail; label: string; inline?: boolean; onAssign: (id: string) => Promise<boolean>;
}) {
  const techs = useFetch<User[]>('/users/technicians');
  const [tech, setTech] = useState('');
  const options = techs.data?.filter((t) => t.id !== report.technicianId) ?? [];
  return (
    <form className={inline ? 'assign-inline' : 'assign-box'}
          onSubmit={async (e) => { e.preventDefault(); if (tech && (await onAssign(tech))) setTech(''); }}>
      <label className="field">
        <span>{label}</span>
        <select value={tech} onChange={(e) => setTech(e.target.value)} required>
          <option value="" disabled>Elige un técnico…</option>
          {options.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
        </select>
      </label>
      <button className={`btn ${inline ? 'btn-signal' : 'btn-primary btn-sm'}`} disabled={!tech}>Asignar</button>
      {techs.data?.length === 0 && <p className="small">No hay técnicos activos. Créalos en Usuarios.</p>}
    </form>
  );
}

function RateBox({ onRate }: { onRate: (r: number, c: string) => Promise<boolean> }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const words = ['', 'Mala', 'Regular', 'Buena', 'Muy buena', 'Excelente'];
  return (
    <form className="rate-box" onSubmit={(e) => { e.preventDefault(); if (rating) onRate(rating, comment); }}>
      <fieldset className="rate">
        <legend className="sr-only">Calificación de 1 a 5</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= rating ? 'is-on' : ''}>
            <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
            <span aria-hidden>★</span><span className="sr-only">{n} de 5</span>
          </label>
        ))}
        <span className="rate-word">{words[rating]}</span>
      </fieldset>
      <input placeholder="Comentario (opcional)" maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn btn-signal" disabled={!rating}>Enviar calificación</button>
    </form>
  );
}

function Attachments({ report, canUpload, onUpload }: {
  report: Detail; canUpload: boolean; onUpload: (f: File) => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <section className="panel panel-tight">
      <h2 className="panel-title">Evidencias</h2>
      {report.attachments.length > 0 ? (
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
      ) : <p className="small muted">Una foto de la falla ayuda al técnico a llegar preparado.</p>}
      {canUpload && (
        <label className="btn btn-ghost btn-block file-input">
          <IconClip size={18} /> {busy ? 'Subiendo…' : 'Adjuntar foto o PDF'}
          <input type="file" accept="image/*,application/pdf" disabled={busy}
                 onChange={async (e) => {
                   const file = e.target.files?.[0];
                   e.target.value = '';
                   if (!file) return;
                   if (file.size > 5 * 1024 * 1024) return alert('El archivo pesa más de 5 MB.');
                   setBusy(true);
                   await onUpload(file);
                   setBusy(false);
                 }} />
        </label>
      )}
    </section>
  );
}
