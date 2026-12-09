import type { ReactNode } from 'react';

/** Pantalla de acceso: a la izquierda, cómo funciona UniHelp; a la derecha, el formulario. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="brand brand-hero">
          <span className="brand-mark" aria-hidden>U</span>
          <span className="brand-name">UniHelp</span>
        </div>
        <h1 className="hero-title">¿Algo no funciona en tu aula?</h1>
        <p className="hero-lede">
          Repórtalo en un minuto. El área de soporte lo recibe, lo asigna a un técnico
          y tú ves en qué va hasta que quede resuelto.
        </p>
        <div className="work-order" aria-hidden>
          <div className="wo-top">
            <span className="folio">UH-4F21A0</span>
            <span className="priority priority-HIGH">Alta</span>
          </div>
          <strong className="wo-title">El proyector del aula 101 no enciende</strong>
          <span className="wo-place">Edificio A, Aula 101</span>
          <ol className="wo-track">
            <li className="is-done">Recibido</li>
            <li className="is-done">En atención</li>
            <li className="is-now">Resuelto</li>
          </ol>
        </div>
      </section>
      <section className="auth-card">{children}</section>
    </div>
  );
}
