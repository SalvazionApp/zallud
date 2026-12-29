import { notFound } from "next/navigation";

// Con dos raíces, esta ruta mantiene el 404 dentro del diseño del sitio.
export default function MissingPage() {
  notFound();
}
