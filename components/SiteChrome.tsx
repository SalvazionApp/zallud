"use client";

import { AccountLink } from "@/components/AccountLink";
import { HomeFooter } from "@/components/HomeFooter";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

// El header va dentro de un contenedor .hero-home para heredar exactamente las mismas reglas
// de app/globals.css que el home (tamaño, márgenes, logo, banderas y login en todos los anchos).
// Aquí solo se anula el alto de pantalla completa de ese contenedor.
const HEADER_CSS = `
.site-head.hero-home{flex:0 0 auto;height:auto;min-height:0;overflow:visible;background:none;z-index:3}
.hero-logo-link{display:flex;flex:0 0 auto;line-height:0;color:inherit;text-decoration:none}
`;

const CHROME_CSS = `
.site-page{min-height:100dvh;display:flex;flex-direction:column;background:#000;color:#f4fbff}
.site-page .site-body{flex:1 1 auto;width:100%}
.site-page .site-body .langs,
.site-page .site-body .legal-top,
.site-page .site-body .legal-footer{display:none}
.site-page .home-foot{margin-top:auto;flex-wrap:nowrap;gap:.1rem .45rem}
`;

export function HeaderBar({ priority = false, logoHref = "/" }: { priority?: boolean; logoHref?: "/" | "/app" }) {
  return (
    <header className="hero-top">
      <a className="hero-logo-link" href={logoHref} aria-label="Zallud">
        <span className="logo-neon">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero-logo" src="/logo-hero.webp" alt="Zallud" width={512} height={512} decoding="async" fetchPriority={priority ? "high" : undefined} />
        </span>
      </a>
      <div className="hero-top-actions">
        <LanguageSwitcher />
        <AccountLink />
      </div>
    </header>
  );
}

export function SiteHeader() {
  return (
    <div className="hero-home site-head">
      <style>{HEADER_CSS}</style>
      <HeaderBar />
    </div>
  );
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-page">
      <style>{CHROME_CSS}</style>
      <SiteHeader />
      <div className="site-body">{children}</div>
      <HomeFooter />
    </div>
  );
}
