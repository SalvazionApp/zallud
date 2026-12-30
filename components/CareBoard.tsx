"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AccountForm } from "@/components/AccountForm";
import { LegalFooter } from "@/components/LegalFooter";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { careText } from "@/lib/care-copy";
import { guestText } from "@/lib/guest-copy";
import type { CareFlag, CareTopic } from "@/lib/care-digest";
import { useLocale } from "@/lib/locale-context";

type Person = { id: string; name: string; own: boolean };
type Line = { role: "user" | "assistant"; text: string };
type Call = {
  id: string;
  startedAt: string;
  seconds: number;
  summary: string;
  topics: CareTopic[];
  flags: CareFlag[];
  facts: string[];
  lines: Line[];
};
type Note = { id: string; body: string; createdAt: string; mine: boolean };
type Board = {
  ready: boolean;
  signedIn: boolean;
  email: string;
  people: Person[];
  person: Person | null;
  invite: string;
  calls: Call[];
  memories: string[];
  notes: Note[];
  topics: { id: CareTopic; count: number }[];
  flags: { id: CareFlag; count: number }[];
};

const EMPTY: Board = {
  ready: false,
  signedIn: false,
  email: "",
  people: [],
  person: null,
  invite: "",
  calls: [],
  memories: [],
  notes: [],
  topics: [],
  flags: [],
};

function when(iso: string, locale: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function CareBoard() {
  const { locale } = useLocale();
  const text = careText(locale);
  const [board, setBoard] = useState<Board>(EMPTY);
  const [days, setDays] = useState(7);
  const [person, setPerson] = useState("");
  const [topic, setTopic] = useState<CareTopic | "">("");
  const [flag, setFlag] = useState<CareFlag | "">("");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function load(nextPerson = person, nextDays = days) {
    const params = new URLSearchParams({ days: String(nextDays) });
    if (nextPerson) params.set("person", nextPerson);
    const res = await fetch(`/api/care?${params.toString()}`);
    const data = (await res.json().catch(() => null)) as Board | null;
    if (!data) return;
    setBoard(data);
    if (data.person?.id) setPerson(data.person.id);
    setLoaded(true);
  }

  useEffect(() => {
    void load().catch(() => setLoaded(true));
    // First load only. Later loads follow the controls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const calls = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return board.calls.filter((call) => {
      if (topic && !call.topics.includes(topic)) return false;
      if (flag && !call.flags.includes(flag)) return false;
      if (!needle) return true;
      const blob = [call.summary, ...call.facts, ...call.lines.map((line) => line.text)]
        .join(" ")
        .toLowerCase();
      return blob.includes(needle);
    });
  }, [board.calls, flag, query, topic]);

  async function join(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/care/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setNotice(data?.error === "self" ? text.ownCode : text.badCode);
        return;
      }
      setCode("");
      setNotice(text.joined);
      await load("", days);
    } catch {
      setNotice(text.needStore);
    } finally {
      setBusy(false);
    }
  }

  async function saveNote(event: FormEvent) {
    event.preventDefault();
    if (!board.person) return;
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/care/notes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ person: board.person.id, body: note }),
      });
      if (!res.ok) {
        setNotice(text.needStore);
        return;
      }
      setNote("");
      await load(board.person.id, days);
    } catch {
      setNotice(text.needStore);
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    setBusy(true);
    await fetch("/api/auth/signout", { method: "POST" }).catch(() => undefined);
    window.location.assign("/cuidado");
  }

  if (!loaded) {
    return (
      <main className="care">
        <LanguageSwitcher />
        <h1>{text.title}</h1>
        <LegalFooter />
    </main>
    );
  }

  if (!board.signedIn) {
    return (
      <main className="care">
        <h1>{text.title}</h1>
        <p className="care-lead">{text.lead}</p>
        <p className="care-disclaimer">{text.disclaimer}</p>
        {!board.ready ? <p className="care-banner">{text.needStore}</p> : null}
        <AccountForm next="/cuidado" lead={text.needAccount} embedded />
        <LegalFooter />
    </main>
    );
  }

  return (
    <main className="care">
      <LanguageSwitcher />
      <h1>{text.title}</h1>
      <p className="care-lead">{text.lead}</p>
      <p className="care-disclaimer">{text.disclaimer}</p>
      {!board.ready ? <p className="care-banner">{text.needStore}</p> : null}

      {board.ready ? (
        <>
          <form className="care-join" onSubmit={(event) => void join(event)}>
            <p>{text.joinLead}</p>
            <label>
              {text.codeLabel}
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                autoComplete="off"
                maxLength={8}
                required
              />
            </label>
            <button type="submit" className="invite" disabled={busy}>
              {text.join}
            </button>
          </form>

          <section className="care-people" aria-label={text.people}>
            {board.people.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === board.person?.id ? "care-chip on" : "care-chip"}
                onClick={() => {
                  setPerson(item.id);
                  setTopic("");
                  setFlag("");
                  void load(item.id, days);
                }}
              >
                {item.own ? text.you : item.name || text.unnamed}
              </button>
            ))}
          </section>

          <div className="care-periods">
            {[
              [1, text.today],
              [7, text.week],
              [30, text.month],
            ].map(([value, label]) => (
              <button
                key={String(value)}
                type="button"
                className={days === value ? "care-chip on" : "care-chip"}
                onClick={() => {
                  const next = Number(value);
                  setDays(next);
                  void load(person, next);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="care-search">
            {text.search}
            <input value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>

          {board.flags.length ? (
            <section>
              <h2>{text.cares}</h2>
              <div className="care-chips">
                {board.flags.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={flag === item.id ? "care-chip on" : "care-chip"}
                    onClick={() => setFlag(flag === item.id ? "" : item.id)}
                  >
                    {text.flag[item.id]} · {item.count}
                  </button>
                ))}
              </div>
              {board.flags.some((item) => item.id === "emergency") ? (
                <p className="care-banner">{text.emergency}</p>
              ) : null}
            </section>
          ) : null}

          {board.topics.length ? (
            <section>
              <h2>{text.topics}</h2>
              <div className="care-chips">
                {board.topics.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={topic === item.id ? "care-chip on" : "care-chip"}
                    onClick={() => setTopic(topic === item.id ? "" : item.id)}
                  >
                    {text.topic[item.id]} · {item.count}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {board.memories.length ? (
            <section>
              <h2>{text.memories}</h2>
              <ul className="care-list">
                {board.memories.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <h2>{text.notes}</h2>
            <form className="care-note" onSubmit={(event) => void saveNote(event)}>
              <label>
                {text.noteLead}
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={500}
                  rows={3}
                  required
                />
              </label>
              <button type="submit" className="invite" disabled={busy || !board.person}>
                {text.saveNote}
              </button>
            </form>
            <ul className="care-list">
              {board.notes.map((item) => (
                <li key={item.id}>
                  <time dateTime={item.createdAt}>{when(item.createdAt, locale)}</time>
                  <p>{item.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>{text.calls}</h2>
            {calls.length ? (
              <ul className="care-calls">
                {calls.map((call) => (
                  <li key={call.id}>
                    <p className="care-when">{when(call.startedAt, locale)}</p>
                    <p>{call.summary || text.emptyCalls}</p>
                    {call.flags.length ? (
                      <p className="care-flags">
                        {call.flags.map((item) => text.flag[item]).join(" · ")}
                      </p>
                    ) : null}
                    {call.topics.length ? (
                      <p className="care-topics">
                        {call.topics.map((item) => text.topic[item]).join(" · ")}
                      </p>
                    ) : null}
                    {call.facts.length ? (
                      <p>
                        <strong>{text.facts}: </strong>
                        {call.facts.join(" ")}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      className="account-switch"
                      onClick={() => setOpenId(openId === call.id ? "" : call.id)}
                    >
                      {openId === call.id ? text.closeCall : text.openCall}
                    </button>
                    {openId === call.id ? (
                      <ol className="care-lines">
                        {call.lines.map((line, index) => (
                          <li key={`${call.id}-${index}`}>
                            <strong>{line.role === "user" ? board.person?.name || text.unnamed : "Zallud"}: </strong>
                            {line.text}
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{text.emptyCalls}</p>
            )}
          </section>
        </>
      ) : null}

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
      <button type="button" className="account-switch" onClick={() => void leave()} disabled={busy}>
        {text.signOut}
      </button>
      <a className="account-back" href="/">
        {text.backHome}
      </a>
      <section className="care-card care-setup" aria-labelledby="family-setup-title">
        <h2 id="family-setup-title">{guestText(locale).familySetupTitle}</h2>
        <p className="care-lead">{guestText(locale).familySetupLead}</p>
        <ol className="care-setup-steps">
          {guestText(locale).familySetupSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="care-disclaimer">{guestText(locale).familyConsentRule}</p>
        <button
          type="button"
          className="account-switch"
          onClick={() => {
            void navigator.clipboard.writeText("https://www.zallud.com/account").then(
              () => setNotice(guestText(locale).accountLinkCopied),
              () => undefined,
            );
          }}
        >
          {guestText(locale).copyAccountLink}
        </button>
      </section>
      <LegalFooter />
    </main>
  );
}
