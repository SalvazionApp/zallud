import { SiteHeader } from "@/components/SiteChrome";

// Mismo header que el home; el selector de idioma propio del tablero queda oculto para no duplicarlo.
export default function CareLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{".care .langs{display:none}"}</style>
      <SiteHeader />
      {children}
    </>
  );
}
