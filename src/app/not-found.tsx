import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <p className="eyebrow">RATIO</p>
      <h1>Página no encontrada</h1>
      <p>La dirección que buscas no existe o ya no está disponible.</p>
      <Link className="button button-primary" href="/dashboard">Volver al dashboard</Link>
    </main>
  );
}
