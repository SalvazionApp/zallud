import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL_DRAFT } from "@/lib/legal-content";

export const metadata: Metadata = {
  title: "Terms | Zallud",
  alternates: { canonical: "/terms" },
  ...(LEGAL_DRAFT ? { robots: { index: false, follow: false } } : {}),
};

export default function Page() {
  return <LegalPage doc="terms" />;
}
