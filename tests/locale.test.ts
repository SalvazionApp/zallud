import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { copy } from "../lib/copy";
import { localeFromCountry, localeFromPoint, resolveRequestLocale } from "../lib/geo-locale";
import { DEFAULT_LOCALE, LOCALES, localeMeta, parseLocale } from "../lib/locale";

test("Zallud offers the same five languages as Kaenz, and Spanish stays the fallback", () => {
  assert.deepEqual([...LOCALES], ["en", "es", "fr", "it", "pt"]);
  assert.equal(DEFAULT_LOCALE, "es");
  assert.equal(parseLocale("nope"), "es");
  assert.equal(parseLocale(undefined), "es");
  assert.equal(localeMeta.en.flag, "usa");
  assert.equal(localeMeta.es.flag, "spain");
  assert.equal(localeMeta.fr.flag, "france");
  assert.equal(localeMeta.it.flag, "italy");
  assert.equal(localeMeta.pt.flag, "brazil");
  assert.equal(localeMeta.es.languageHint, "es-MX");
  assert.equal(localeMeta.pt.languageHint, "pt-BR");
  for (const locale of LOCALES) {
    assert.ok(copy[locale].promise.length > 8);
    assert.equal(copy[locale].promiseLines.length, 2);
    assert.equal(`${copy[locale].promiseLines[0]} ${copy[locale].promiseLines[1]}`, copy[locale].promise);
    assert.equal(copy.es.promise, "Compañía y cuidado por voz para personas mayores.");
    assert.ok(copy[locale].talk.length > 2);
  }
});

test("a saved language wins, and otherwise the country chooses it", () => {
  assert.deepEqual(resolveRequestLocale({ saved: "fr", pick: "user", country: "US" }), {
    locale: "fr",
    pick: "user",
  });
  assert.deepEqual(resolveRequestLocale({ saved: "es", pick: "place", country: "FR" }), {
    locale: "es",
    pick: "place",
  });
  assert.deepEqual(resolveRequestLocale({ saved: "es", pick: null, country: "BR" }), {
    locale: "pt",
    pick: null,
  });
  assert.deepEqual(resolveRequestLocale({ saved: null, pick: null, country: null }), {
    locale: "es",
    pick: null,
  });
  assert.equal(localeFromCountry("CL"), "es");
  assert.equal(localeFromCountry("MX"), "es");
  assert.equal(localeFromCountry("BR"), "pt");
  assert.equal(localeFromCountry("PT"), "pt");
  assert.equal(localeFromCountry("FR"), "fr");
  assert.equal(localeFromCountry("BE"), "fr");
  assert.equal(localeFromCountry("IT"), "it");
  assert.equal(localeFromCountry("US"), "en");
  assert.equal(localeFromCountry("GB"), "en");
  assert.equal(localeFromCountry("DE"), "en");
  assert.equal(localeFromCountry("JP"), "en");
  assert.equal(localeFromCountry("CA", "ON"), "en");
  assert.equal(localeFromCountry("CA", "QC"), "fr");
  assert.equal(localeFromCountry(""), "es");
  assert.equal(localeFromCountry("XX"), "es");
});

test("GPS picks a language only from a clear place, and the point is not stored", () => {
  const places: Array<[number, number, string | null]> = [
    [-33.45, -70.67, "es"],
    [-34.61, -58.38, "es"],
    [19.43, -99.13, "es"],
    [4.71, -74.07, "es"],
    [-12.05, -77.04, "es"],
    [40.42, -3.7, "es"],
    [41.39, 2.17, "es"],
    [43.32, -1.98, "es"],
    [28.12, -15.43, "es"],
    [23.14, -82.36, "es"],
    [-23.55, -46.63, "pt"],
    [-22.91, -43.17, "pt"],
    [-30.03, -51.23, "pt"],
    [38.72, -9.14, "pt"],
    [41.15, -8.61, "pt"],
    [48.86, 2.35, "fr"],
    [43.6, 1.44, "fr"],
    [43.3, 5.37, "fr"],
    [43.71, 7.26, "fr"],
    [50.85, 4.35, "fr"],
    [45.5, -73.57, "fr"],
    [41.9, 12.5, "it"],
    [45.07, 7.69, "it"],
    [51.51, -0.13, "en"],
    [53.35, -6.26, "en"],
    [40.71, -74.01, "en"],
    [34.05, -118.24, "en"],
    [32.72, -117.16, "en"],
    [25.76, -80.19, "en"],
    [29.76, -95.37, "en"],
    [43.65, -79.38, "en"],
    [49.28, -123.12, "en"],
    [-33.87, 151.21, "en"],
    [32.51, -117.04, "es"],
    [17.5, -88.2, "en"],
    [52.52, 13.4, null],
    [35.68, 139.69, null],
    [47.37, 8.54, null],
    [36.8, 10.18, null],
    [0, 0, null],
  ];
  for (const [lat, lng, expected] of places) {
    assert.equal(localeFromPoint(lat, lng), expected, `${lat},${lng}`);
  }
  assert.equal(localeFromPoint(Number.NaN, 0), null);
  const source = readFileSync(new URL("../lib/geo-locale.ts", import.meta.url), "utf8");
  const provider = readFileSync(new URL("../lib/locale-context.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /localStorage|sessionStorage|supabase|cookie/i);
  assert.doesNotMatch(provider, /localStorage\.setItem\(\s*[`'"][^`'"]*(lat|lng|coord)/i);
  assert.match(provider, /geolocation\.getCurrentPosition/);
  assert.match(provider, /enableHighAccuracy: true/);
});

test("cached public pages keep the same language choice", async () => {
  const { cachedPath, publicPath, CACHED_PAGES } = await import("../lib/cached-pages");
  assert.equal(cachedPath("/", "fr"), "/cached/fr");
  assert.equal(cachedPath("/privacy", "en"), "/cached/en/privacy");
  assert.equal(cachedPath("/account", "en"), null);
  for (const page of CACHED_PAGES) assert.equal(publicPath(cachedPath(page, "it")!), page);
  assert.equal(publicPath("/cached/es//evil.example"), "/");
  assert.equal(publicPath("/"), null);
  const mw = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8");
  for (const page of CACHED_PAGES) assert.ok(mw.includes(`"${page}"`));
  assert.match(mw, /resolveRequestLocale/);
  assert.match(mw, /x-vercel-ip-country-region/);
});
