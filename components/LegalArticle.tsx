"use client";

import type { ReactNode } from "react";
import { PRIVACY_MD_BY_LOCALE, TERMS_MD_BY_LOCALE } from "@/lib/legal-content";
import { localeMeta } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";

/** Renders the small Markdown subset used by the legal texts. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|\[[^\]]+\])/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return <a key={i} href={link[2]}>{link[1]}</a>;
    if (/^\[[^\]]+\]$/.test(part)) return <mark key={i}>{part}</mark>;
    return part;
  });
}

function blocks(md: string): ReactNode[] {
  return md.trim().split(/\n\s*\n/).map((block, i) => {
    const lines = block.split("\n");
    if (block.startsWith("### ")) return <h3 key={i}>{inline(block.slice(4))}</h3>;
    if (block.startsWith("## ")) return <h2 key={i}>{inline(block.slice(3))}</h2>;
    if (block.startsWith("# ")) return <h1 key={i}>{inline(block.slice(2))}</h1>;
    if (block.startsWith("> ")) return <aside key={i} className="legal-box">{inline(block.slice(2))}</aside>;
    if (block.startsWith("- ")) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>;
    if (/^\d+\. /.test(block)) return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\. /, ""))}</li>)}</ol>;
    return <p key={i}>{inline(lines.join(" "))}</p>;
  });
}

export function LegalArticle({ doc }: { doc: "privacy" | "terms" }) {
  const { locale } = useLocale();
  const md = doc === "privacy" ? PRIVACY_MD_BY_LOCALE[locale] : TERMS_MD_BY_LOCALE[locale];
  return <article lang={localeMeta[locale].htmlLang}>{blocks(md || (doc === "privacy" ? PRIVACY_MD_BY_LOCALE.es : TERMS_MD_BY_LOCALE.es))}</article>;
}
