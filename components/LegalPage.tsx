import { ConsentStatus, LegalTop } from "@/components/LegalControls";
import { LegalArticle } from "@/components/LegalArticle";
import { LegalFooter } from "@/components/LegalFooter";

export function LegalPage({ doc, consent = false }: { doc: "privacy" | "terms"; consent?: boolean }) {
  return (
    <main className="legal">
      <LegalTop />
      <LegalArticle doc={doc} />
      {consent ? <ConsentStatus /> : null}
      <LegalFooter />
    </main>
  );
}
