"use client";

import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { billingCopy } from "@/lib/billing-copy";
import { localeMeta } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";
import { PAID_PLAN_IDS, PAID_PLANS, planName, type PaidPlanId, type PaymentAvailability } from "@/lib/plans";

type Status = {
  signedIn?: boolean;
  access?: string;
  plan?: PaidPlanId | null;
  trialDaysLeft?: number | null;
  paidUntil?: string | null;
  minutesLeft?: number | null;
  cancelScheduled?: boolean;
  canCancel?: boolean;
  clp?: Record<string, number | null>;
  payments?: PaymentAvailability;
};

function clpText(value: number | null | undefined): string {
  if (typeof value !== "number") return "";
  return new Intl.NumberFormat("es-CL").format(value);
}

export function PlansBoard({
  initialClp,
  initialPayments,
}: {
  initialClp: Record<string, number | null>;
  initialPayments: PaymentAvailability;
}) {
  const { locale } = useLocale();
  const t = billingCopy(locale);
  const [status, setStatus] = useState<Status | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function refresh() {
    const res = await fetch("/api/billing/status", { cache: "no-store" }).catch(() => null);
    const data = res && res.ok ? ((await res.json().catch(() => null)) as Status | null) : null;
    setStatus(data || { signedIn: false });
  }

  useEffect(() => {
    void refresh();
    const plan = new URLSearchParams(window.location.search).get("plan");
    if (plan === "volver") window.history.replaceState({}, "", "/plans");
  }, []);

  async function pay(plan: PaidPlanId, medio: "stripe" | "mercadopago") {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch(medio === "stripe" ? "/api/billing/stripe" : "/api/billing/mercadopago", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json().catch(() => null)) as { url?: string } | null;
      if (res.status === 401) {
        window.location.assign("/account");
        return;
      }
      if (!res.ok || !data?.url?.startsWith("https://")) {
        setNotice(t.payUnavailable);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setNotice(t.payUnavailable);
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/billing/cancel", { method: "POST" });
      const data = (await res.json().catch(() => null)) as { until?: string | null } | null;
      if (!res.ok) {
        setNotice(t.cancelFailed);
        return;
      }
      const date = data?.until ? new Date(data.until) : null;
      setNotice(
        date && Number.isFinite(date.getTime())
          ? t.cancelDone(new Intl.DateTimeFormat(localeMeta[locale].htmlLang, { dateStyle: "long" }).format(date))
          : t.cancelDoneNoDate,
      );
      setConfirmCancel(false);
      await refresh();
    } catch {
      setNotice(t.cancelFailed);
    } finally {
      setBusy(false);
    }
  }

  const signedIn = Boolean(status?.signedIn);
  const paid = status?.access === "paid";
  const payments = status?.payments || initialPayments;
  const canPay = payments.stripe || payments.mercadopago;

  let stateLine = "";
  if (status && signedIn) {
    if (status.access === "trial") stateLine = t.currentTrial(status.trialDaysLeft || 1);
    else if (status.access === "trial_ended") stateLine = t.currentTrialEnded;
    else if (paid && status.plan) stateLine = t.currentPaid(planName(status.plan, locale), status.minutesLeft ?? null);
  } else if (status && canPay) {
    stateLine = t.signInFirst;
  }

  return (
    <main className="account plans">
      <LanguageSwitcher />
      <h1>{t.title}</h1>
      <p className="account-lead">{t.lead}</p>
      <p className="account-lead">{t.trialNote}</p>
      {stateLine ? <p className="plans-state">{stateLine}</p> : null}

      <div className="plans-grid">
        {PAID_PLAN_IDS.map((id) => {
          const plan = PAID_PLANS[id];
          const current = paid && status?.plan === id;
          const featured = id === "amigo";
          const clp = clpText(status?.clp?.[id] ?? initialClp[id]);
          return (
            <section
              key={id}
              className={`plan-card${current ? " current" : ""}${featured ? " featured" : ""}`}
              aria-labelledby={`plan-${id}`}
            >
              {featured ? <p className="plan-badge">{t.popular}</p> : <p className="plan-badge plan-badge-spacer" aria-hidden="true">&nbsp;</p>}
              <h2 id={`plan-${id}`}>{planName(id, locale)}</h2>
              {clp ? (
                <p className="plan-price">
                  ${clp} <span>CLP</span>
                  <span className="plan-period">{t.perMonth}</span>
                </p>
              ) : (
                <p className="plan-price">
                  US${plan.usd} <span>{t.perMonth}</span>
                </p>
              )}
              {clp ? (
                <p className="plan-usd">
                  US${plan.usd} {t.perMonth}
                </p>
              ) : null}
              <ul className="plan-benefits">
                <li>{t.minutes(plan.monthlyMinutes)}</li>
                <li>{t.hours(plan.monthlyMinutes / 60)}</li>
              </ul>
              <p className="plan-trial">{t.trialNote}</p>
              {current ? (
                <p className="plan-current">{t.currentPlan}</p>
              ) : !canPay ? (
                <p className="plan-current">{t.paySoon}</p>
              ) : signedIn ? (
                <div className="plan-pay">
                  {payments.stripe ? (
                    <button type="button" className="invite" disabled={busy} onClick={() => void pay(id, "stripe")}>
                      {t.card}
                    </button>
                  ) : null}
                  {payments.mercadopago ? (
                    <button type="button" className="invite plan-pay-alt" disabled={busy} onClick={() => void pay(id, "mercadopago")}>
                      {t.mercadoPago}
                    </button>
                  ) : null}
                </div>
              ) : (
                <a className="invite" href="/account">
                  {t.card}
                </a>
              )}
            </section>
          );
        })}
      </div>

      <p className="account-lead">{t.renewNote}</p>

      {paid ? (
        <div className="plans-cancel">
          {status?.cancelScheduled ? (
            <p>{t.cancelPending}</p>
          ) : confirmCancel ? (
            <>
              <p>{t.cancelConfirm}</p>
              <button type="button" className="account-switch" disabled={busy} onClick={() => void cancel()}>
                {t.cancel}
              </button>
              <button type="button" className="account-switch" disabled={busy} onClick={() => setConfirmCancel(false)}>
                {t.promptClose}
              </button>
            </>
          ) : (
            <button type="button" className="account-switch" disabled={busy} onClick={() => setConfirmCancel(true)}>
              {t.cancel}
            </button>
          )}
        </div>
      ) : null}

      <a className="account-back" href="/">
        {t.back}
      </a>
      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
    </main>
  );
}
