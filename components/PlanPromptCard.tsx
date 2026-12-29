"use client";

import { billingCopy } from "@/lib/billing-copy";
import type { Locale } from "@/lib/locale";
import { PAID_PLAN_IDS, PAID_PLANS, planName } from "@/lib/plans";

/** On-screen card shown once, about 15 minutes into the first conversation. It does not end the call. */
export function PlanPromptCard({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const t = billingCopy(locale);
  return (
    <aside className="plan-prompt" role="dialog" aria-labelledby="plan-prompt-title">
      <h2 id="plan-prompt-title">{t.promptTitle}</h2>
      <p>{t.promptBody}</p>
      <ul>
        {PAID_PLAN_IDS.map((id) => (
          <li key={id}>
            <strong>{planName(id, locale)}</strong> · US${PAID_PLANS[id].usd} {t.perMonth} · {t.minutes(PAID_PLANS[id].monthlyMinutes)}
          </li>
        ))}
      </ul>
      <div className="plan-prompt-actions">
        <a className="invite" href="/plans" target="_blank" rel="noopener">
          {t.promptSubscribe}
        </a>
        <button type="button" className="account-switch" onClick={onClose}>
          {t.promptClose}
        </button>
      </div>
    </aside>
  );
}
