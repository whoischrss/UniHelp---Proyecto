import { useNavigate } from 'react-router';
import { api, errorMessage } from '../api/client';
import type { ReportDetail } from '../api/types';
import { ReportForm } from '../components/ReportForm';

export function NewReport() {
  const navigate = useNavigate();
  return (
    <section className="narrow">
      <header className="page-head">
        <div>
          <h1>Reportar una falla</h1>
          <p className="muted">Después de enviarlo podrás adjuntar fotos y seguir su atención.</p>
        </div>
      </header>
      <ReportForm
        submitLabel="Enviar reporte"
        onCancel={() => navigate(-1)}
        onSubmit={async (values) => {
          try {
            const { data } = await api.post<ReportDetail>('/reports', values);
            navigate(`/reportes/${data.id}`, { replace: true, state: { created: true } });
          } catch (e) {
            throw new Error(errorMessage(e));
          }
        }}
      />
    </section>
  );
}
