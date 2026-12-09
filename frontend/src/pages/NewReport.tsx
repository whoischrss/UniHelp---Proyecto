import { useNavigate } from 'react-router';
import { api, errorMessage } from '../api/client';
import type { ReportDetail } from '../api/types';
import { ReportForm } from '../components/ReportForm';
import { useToast } from '../components/Toast';

export function NewReport() {
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <section className="narrow">
      <header className="page-head">
        <div>
          <h1>Reportar una falla</h1>
          <p className="lede">Cuatro datos y listo. Después podrás adjuntar fotos y seguir su atención.</p>
        </div>
      </header>
      <ReportForm
        submitLabel="Enviar reporte"
        onCancel={() => navigate(-1)}
        onSubmit={async (values) => {
          try {
            const { data } = await api.post<ReportDetail>('/reports', values);
            toast('ok', 'Reporte enviado. Aquí puedes seguir su avance.');
            navigate(`/reportes/${data.id}`, { replace: true });
          } catch (e) {
            throw new Error(errorMessage(e));
          }
        }}
      />
    </section>
  );
}
