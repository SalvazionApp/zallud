"use client";

import { AccountLink } from "@/components/AccountLink";
import { HomeFooter } from "@/components/HomeFooter";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

const CHROME_CSS = `
.site-page{min-height:100dvh;display:flex;flex-direction:column;background:#000;color:#f4fbff}
.site-page .hero-top{position:relative;z-index:3;display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:.25rem;width:100%;padding:max(.45rem,env(safe-area-inset-top)) max(1rem,env(safe-area-inset-right)) .35rem max(1rem,env(safe-area-inset-left))}
.site-page .hero-logo-link{display:flex;flex:0 0 auto;line-height:0;color:inherit;text-decoration:none}
.site-page .hero-logo{display:block;width:clamp(3.4rem,7vh,4.4rem);height:auto;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,.55)) drop-shadow(0 0 14px rgba(0,0,0,.35))}
.site-page .hero-top-actions{display:flex;align-items:center;justify-content:flex-end;gap:.6rem;margin-left:auto;min-width:0}
.site-page .hero-top .langs{margin:0;padding:0;gap:.2rem;border-color:transparent;background:none;box-shadow:none}
.site-page .hero-top .account-link{background:none;border-color:rgba(255,255,255,.85);box-shadow:none}
.site-page .site-body{flex:1 1 auto;width:100%}
.site-page .site-body .langs,
.site-page .site-body .legal-top,
.site-page .site-body .legal-footer{display:none}
.site-page .home-foot{margin-top:auto;flex-wrap:nowrap;gap:.1rem .45rem}
.hero-logo-link{display:flex;flex:0 0 auto;line-height:0;color:inherit;text-decoration:none}
@media (max-aspect-ratio:4/3){
  .site-page .hero-top{gap:.25rem;padding:max(.45rem,env(safe-area-inset-top)) max(.4rem,env(safe-area-inset-right)) .35rem max(.4rem,env(safe-area-inset-left))}
  .site-page .hero-logo{width:2.55rem}
  .site-page .hero-top-actions{gap:.2rem}
  .site-page .hero-top .lang-flag{width:2.6rem;height:2.75rem;min-height:2.75rem;padding:.22rem .12rem}
  .site-page .hero-top .account-link{width:7.35rem;min-width:7.35rem;height:2.9rem;min-height:2.9rem;padding:0 .35rem;gap:.25rem;font-size:.84rem}
  .site-page .hero-top .account-link svg{display:none}
}
@media (max-aspect-ratio:4/3) and (max-width:380px){
  .site-page .hero-top{gap:.18rem;padding-left:max(.28rem,env(safe-area-inset-left));padding-right:max(.28rem,env(safe-area-inset-right))}
  .site-page .hero-logo{width:2.3rem}
  .site-page .hero-top .lang-flag{width:2.4rem}
  .site-page .hero-top .account-link{width:7.05rem;min-width:7.05rem;font-size:.8rem}
}
`;

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-page">
      <style>{CHROME_CSS}</style>
      <header className="hero-top">
        <a className="hero-logo-link" href="/" aria-label="Zallud">
          <img className="hero-logo" src="/logo-hero.webp" alt="Zallud" width={512} height={512} decoding="async" />
        </a>
        <div className="hero-top-actions">
          <LanguageSwitcher />
          <AccountLink />
        </div>
      </header>
      <div className="site-body">{children}</div>
      <HomeFooter />
    </div>
  );
}
