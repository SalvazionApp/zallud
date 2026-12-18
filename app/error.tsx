"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="shell">
      <h1>Algo salió mal</h1>
      <p>Esta página no pudo terminar de cargar.</p>
      {error.digest ? <p className="quiet">Ref {error.digest}</p> : null}
      <button type="button" className="end" onClick={reset}>
        Reintentar
      </button>
    </main>
  );
}
