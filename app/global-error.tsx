"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f3eee4",
          color: "#1c1915",
          fontFamily: "Georgia, serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <main>
          <h1 style={{ fontSize: "2rem" }}>Algo salió mal</h1>
          <p style={{ fontSize: "1.25rem" }}>Esta página no pudo terminar de cargar.</p>
          {error.digest ? (
            <p style={{ fontFamily: "ui-monospace, monospace" }}>Ref {error.digest}</p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "16px",
              minHeight: "3.2rem",
              background: "#0c6b4d",
              color: "#f7f3ea",
              border: 0,
              borderRadius: "999px",
              padding: "12px 22px",
              fontSize: "1.2rem",
              fontWeight: 700,
            }}
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
