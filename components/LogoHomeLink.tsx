"use client";

import { useEffect } from "react";

/** El logo del home y de la app vuelve al inicio en el idioma ya elegido. */
export function LogoHomeLink() {
  useEffect(() => {
    const logo = document.querySelector("img.hero-logo");
    if (!(logo instanceof HTMLImageElement) || logo.closest("a")) return;
    const link = document.createElement("a");
    link.href = "/";
    link.className = "hero-logo-link";
    link.setAttribute("aria-label", "Zallud");
    logo.replaceWith(link);
    link.appendChild(logo);
  }, []);
  return (
    <style>{`.hero-logo-link{display:flex;flex:0 0 auto;line-height:0;color:inherit;text-decoration:none}`}</style>
  );
}
