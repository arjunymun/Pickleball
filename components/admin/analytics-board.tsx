"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Sparkles, Star } from "lucide-react";
import {
  answerOperatorQuestion,
  buildWhatsAppHref,
  type AdminAnalyticsPayload,
  type AutomationDraft,
} from "@/lib/academy/analytics";
import { formatMoney } from "@/lib/academy/config";
import styles from "./analytics.module.css";

const PRESET_QUESTIONS = [
  "Where are our peak and off-peak hours?",
  "How much comes from Playo, Hudle, and District?",
  "Which members need retention follow-up?",
  "Which court is busiest?",
];

export function AnalyticsBoard({
  payload,
  demoMode = false,
}: {
  payload: AdminAnalyticsPayload;
  demoMode?: boolean;
}) {
  const [question, setQuestion] = useState(PRESET_QUESTIONS[0]);
  const [activeAnswer, setActiveAnswer] = useState(() =>
    answerOperatorQuestion(payload, PRESET_QUESTIONS[0]),
  );
  const [editedDrafts, setEditedDrafts] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [targetFillPct, setTargetFillPct] = useState<20 | 35 | 50>(35);

  const showMonthly =
    payload.dailyTrends.length > 31 && payload.monthlyTrends.length > 1;
  const maxDailyRevenue = Math.max(
    1,
    ...payload.dailyTrends.map((d) => d.netRevenuePaise),
  );
  const maxMonthlyRevenue = Math.max(
    1,
    ...payload.monthlyTrends.map((m) => m.netRevenuePaise),
  );
  const simulatedHours = Math.round(
    (payload.summary.offPeakOpenCourtHours * targetFillPct) / 100,
  );
  const simulatedRevenuePaise = simulatedHours * 50_000;

  function askQuestion(nextQuestion: string) {
    setQuestion(nextQuestion);
    setActiveAnswer(answerOperatorQuestion(payload, nextQuestion));
  }

  async function copyDraft(draft: AutomationDraft) {
    const text = editedDrafts[draft.id] ?? draft.draftMessage;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(draft.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === draft.id ? null : current));
      }, 2200);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className={styles.board}>
      <section className={styles.kpiGrid} aria-label="Window performance totals">
        <article className={styles.kpiCard}>
          <span className={styles.kpiLabel}>
            Net revenue ({payload.windowLabel})
          </span>
          <strong className={styles.kpiValue}>
            {formatMoney(payload.summary.netRevenuePaise)}
          </strong>
          <span className={styles.kpiSub}>
            Collected {formatMoney(payload.summary.collectedPaise)} · Refunded{" "}
            {formatMoney(payload.summary.refundedPaise)}
          </span>
        </article>
        <article className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Court utilization</span>
          <strong className={styles.kpiValue}>
            {payload.summary.utilizationPct}%
          </strong>
          <span className={styles.kpiSub}>
            {payload.summary.occupiedHours} of {payload.summary.capacityHours}{" "}
            available court-hours
          </span>
        </article>
        <article className={`${styles.kpiCard} ${styles.kpiCardVip}`}>
          <span className={styles.kpiLabel}>
            <Star
              size={12}
              fill="currentColor"
              style={{ verticalAlign: "-1px", marginRight: 5, color: "#c78b0e" }}
              aria-hidden="true"
            />
            Active paid members
          </span>
          <strong className={styles.kpiValue}>
            {payload.membershipHealth.activePaidMembers}
          </strong>
          <span className={styles.kpiSub}>
            ~{formatMoney(payload.membershipHealth.estimatedMonthlyRecurringPaise)}
            /mo MRR · {payload.membershipHealth.idleMembersCount} idle (5d)
          </span>
        </article>
        <article className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Channel mix & reliability</span>
          <strong className={styles.kpiValue}>
            {payload.summary.directSharePct}% direct
          </strong>
          <span className={styles.kpiSub}>
            {payload.summary.aggregatorSharePct}% Playo/Hudle/District ·{" "}
            {payload.summary.noShowRatePct}% no-show
          </span>
        </article>
      </section>

      <section
        className={`${styles.panel} ${styles.copilotPanel}`}
        aria-labelledby="copilot-heading"
      >
        <div className={styles.panelHeader}>
          <div>
            <h2 id="copilot-heading">
              <Sparkles
                size={19}
                style={{ verticalAlign: "-3px", marginRight: "8px" }}
              />
              Operations Query &amp; Insights
            </h2>
            <p>
              Ask plain-English questions about utilization, aggregator channels,
              court balance, or member retention. Runs deterministic rules over
              club records — instant, auditable, no external LLM key required.
              {demoMode ? " Running on isolated 14-day sample data." : ""}
            </p>
          </div>
        </div>
        <div className={styles.promptChips}>
          {PRESET_QUESTIONS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={styles.promptChip}
              onClick={() => askQuestion(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
        <form
          className={styles.copilotForm}
          onSubmit={(event) => {
            event.preventDefault();
            askQuestion(question);
          }}
        >
          <input
            type="text"
            aria-label="Ask an operations question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about peak hours, Playo share, court usage, or renewals..."
          />
          <button type="submit" className="academy-button">
            Analyze
          </button>
        </form>
        <div className={styles.copilotAnswer} aria-live="polite">
          <p className={styles.copilotHeadline}>{activeAnswer.headline}</p>
          <ul className={styles.copilotList}>
            {activeAnswer.details.map((line, index) => (
              <li key={index}>{line}</li>
            ))}
          </ul>
          <p className={styles.copilotAction}>
            Recommended next step: {activeAnswer.suggestedAction}
          </p>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="heatmap-heading">
        <div className={styles.panelHeader}>
          <div>
            <h2 id="heatmap-heading">06:00–24:00 IST Utilization Heatmap</h2>
            <p>
              Hourly occupancy across all 4 courts from {payload.startDate} to{" "}
              {payload.endDate} (maintenance blocks excluded from capacity).
            </p>
          </div>
          <div className={styles.heatmapLegend}>
            <span>
              <i className={`${styles.swatch} ${styles.swatchPeak}`} /> Peak (65%+)
            </span>
            <span>
              <i className={`${styles.swatch} ${styles.swatchSteady}`} /> Steady
              (35–64%)
            </span>
            <span>
              <i className={`${styles.swatch} ${styles.swatchOffPeak}`} /> Off-peak
              (&lt;35%)
            </span>
          </div>
        </div>
        <div className={styles.heatmapGrid}>
          {payload.hourlyHeatmap.map((bucket) => {
            const bandClass =
              bucket.band === "peak"
                ? styles.bandPeak
                : bucket.band === "steady"
                  ? styles.bandSteady
                  : styles.bandOffPeak;
            return (
              <div
                key={bucket.hour}
                className={`${styles.heatCell} ${bandClass}`}
                title={`${bucket.label}: ${bucket.occupiedCourtHours}/${bucket.capacityCourtHours} court-hours`}
              >
                <span>{bucket.label}</span>
                <strong>{bucket.utilizationPct}%</strong>
                <small>
                  {bucket.occupiedCourtHours}/{bucket.capacityCourtHours}h
                </small>
              </div>
            );
          })}
        </div>
        <div className={styles.simulatorBar}>
          <div className={styles.simulatorCopy}>
            <strong>
              Off-Peak Opportunity: +{formatMoney(simulatedRevenuePaise)}{" "}
              projected
            </strong>
            <span>
              Filling {targetFillPct}% of {payload.summary.offPeakOpenCourtHours}{" "}
              quiet court-hours ({simulatedHours} bookings @ ₹500/hr)
            </span>
          </div>
          <div
            className={styles.windowGroup}
            role="group"
            aria-label="Target off-peak fill rate"
          >
            {([20, 35, 50] as const).map((pct) => (
              <button
                key={pct}
                type="button"
                className={styles.windowButton}
                aria-pressed={targetFillPct === pct}
                onClick={() => setTargetFillPct(pct)}
              >
                {pct}% fill
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className={styles.twoCol}>
        <section className={styles.panel} aria-labelledby="daily-trend-heading">
          <div className={styles.panelHeader}>
            <div>
              <h2 id="daily-trend-heading">
                {showMonthly
                  ? "Monthly Net Revenue & Occupancy"
                  : "Daily Net Revenue"}
              </h2>
              <p>
                {showMonthly
                  ? `${payload.startDate} through ${payload.endDate} · settled receipts minus refunds.`
                  : "Settled receipts minus refunds per IST calendar day."}
              </p>
            </div>
          </div>
          <div className={styles.barList}>
            {showMonthly
              ? payload.monthlyTrends.map((month) => {
                  const pct = Math.max(
                    4,
                    Math.round((month.netRevenuePaise / maxMonthlyRevenue) * 100),
                  );
                  return (
                    <div key={month.monthKey} className={styles.barRow}>
                      <span className={styles.barLabel}>{month.label}</span>
                      <div className={styles.barTrack} aria-hidden="true">
                        <div className={styles.barFill} style={{ width: `${pct}%` }} />
                      </div>
                      <span className={styles.barMeta}>
                        {formatMoney(month.netRevenuePaise)} ({month.utilizationPct}%)
                      </span>
                    </div>
                  );
                })
              : payload.dailyTrends.slice(-10).map((day) => {
                  const pct = Math.max(
                    4,
                    Math.round((day.netRevenuePaise / maxDailyRevenue) * 100),
                  );
                  return (
                    <div key={day.date} className={styles.barRow}>
                      <span className={styles.barLabel}>{day.label}</span>
                      <div className={styles.barTrack} aria-hidden="true">
                        <div className={styles.barFill} style={{ width: `${pct}%` }} />
                      </div>
                      <span className={styles.barMeta}>
                        {formatMoney(day.netRevenuePaise)} ({day.utilizationPct}%)
                      </span>
                    </div>
                  );
                })}
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="source-mix-heading">
          <div className={styles.panelHeader}>
            <div>
              <h2 id="source-mix-heading">Booking Source Mix & Courts</h2>
              <p>Direct vs. aggregator volume and 4-court balance.</p>
            </div>
          </div>
          <div className={styles.barList}>
            {payload.sourceMix.length === 0 ? (
              <p className={styles.trustNote}>
                No settled bookings recorded in this window.
              </p>
            ) : (
              payload.sourceMix.map((item) => (
                <div key={item.source} className={styles.barRow}>
                  <span className={styles.barLabel}>{item.label}</span>
                  <div className={styles.barTrack} aria-hidden="true">
                    <div
                      className={`${styles.barFill} ${styles.barFillGreen}`}
                      style={{ width: `${Math.max(6, item.sharePct)}%` }}
                    />
                  </div>
                  <span className={styles.barMeta}>
                    {item.bookingCount} ({item.sharePct}%)
                  </span>
                </div>
              ))
            )}
          </div>
          <div className={styles.courtGrid}>
            {payload.courtPerformance.map((court) => (
              <article key={court.courtId} className={styles.courtCard}>
                <div className={styles.courtCardTop}>
                  <strong>{court.courtName}</strong>
                  <span>{court.utilizationPct}%</span>
                </div>
                <div className={styles.barTrack} aria-hidden="true">
                  <div
                    className={styles.barFill}
                    style={{ width: `${Math.max(4, court.utilizationPct)}%` }}
                  />
                </div>
                <div className={styles.courtMeta}>
                  <span>
                    {court.occupiedHours}/{court.capacityHours} hrs
                  </span>
                  <span>{formatMoney(court.revenuePaise)}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className={styles.panel} aria-labelledby="vip-leaderboard-heading">
        <div className={styles.panelHeader}>
          <div>
            <h2 id="vip-leaderboard-heading">
              Top VIP &amp; Frequent Players
            </h2>
            <p>
              Most active court players across {payload.windowLabel} — starred
              for priority front-desk recognition.
            </p>
          </div>
        </div>
        <div className={styles.leaderboard}>
          {payload.topPlayers.length === 0 ? (
            <p className={styles.trustNote}>
              No settled player bookings recorded in this window.
            </p>
          ) : (
            payload.topPlayers.map((player) => {
              const isVip = player.tier !== "player";
              return (
                <div
                  key={player.key}
                  className={`${styles.leaderRow} ${isVip ? styles.leaderRowVip : ""}`}
                >
                  <div className={styles.leaderIdentity}>
                    <strong>
                      {isVip ? (
                        <Star
                          size={14}
                          fill="currentColor"
                          style={{ color: "#c78b0e" }}
                          aria-hidden="true"
                        />
                      ) : null}
                      {player.name}
                    </strong>
                    {player.tier === "vip_member" ? (
                      <span className={styles.leaderTierBadge}>VIP Member</span>
                    ) : player.tier === "vip_regular" ? (
                      <span className={styles.leaderTierBadge}>
                        VIP Regular
                      </span>
                    ) : null}
                  </div>
                  <span className={styles.leaderStats}>
                    {player.bookingCount}{" "}
                    {player.bookingCount === 1 ? "session" : "sessions"} ·{" "}
                    {formatMoney(player.revenuePaise)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="automation-heading">
        <div className={styles.panelHeader}>
          <div>
            <h2 id="automation-heading">Automated Outreach Drafts</h2>
            <p>
              Actionable outreach generated from occupancy gaps, idle memberships,
              renewals, and repeat non-members.
            </p>
          </div>
        </div>
        <p className={styles.trustNote}>
          Human-in-the-loop safety: messages are never auto-sent. Review, edit,
          and copy or launch WhatsApp manually.
        </p>
        {payload.automationDrafts.length === 0 ? (
          <p className={styles.trustNote}>
            No urgent outreach items flagged for this window.
          </p>
        ) : (
          <div className={styles.draftGrid}>
            {payload.automationDrafts.map((draft) => {
              const value = editedDrafts[draft.id] ?? draft.draftMessage;
              const priorityClass =
                draft.priority === "high"
                  ? styles.priorityHigh
                  : draft.priority === "medium"
                    ? styles.priorityMedium
                    : styles.priorityLow;
              const liveWhatsappHref = buildWhatsAppHref(
                draft.recipientPhone,
                value,
              );
              return (
                <article key={draft.id} className={styles.draftCard}>
                  <div className={styles.draftTop}>
                    <div className={styles.draftTitleGroup}>
                      <span className={`${styles.priorityBadge} ${priorityClass}`}>
                        {draft.priority}
                      </span>
                      <h3>{draft.title}</h3>
                    </div>
                    <span className={styles.impactTag}>{draft.impactLabel}</span>
                  </div>
                  <p className={styles.draftSummary}>{draft.summary}</p>
                  <textarea
                    className={styles.draftTextarea}
                    aria-label={`Draft message for ${draft.title}`}
                    value={value}
                    onChange={(event) =>
                      setEditedDrafts((prev) => ({
                        ...prev,
                        [draft.id]: event.target.value,
                      }))
                    }
                  />
                  <div className={styles.draftActions}>
                    <button
                      type="button"
                      className={styles.copyButton}
                      onClick={() => void copyDraft(draft)}
                    >
                      {copiedId === draft.id ? (
                        <>
                          <Check size={15} /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={15} /> Copy message
                        </>
                      )}
                    </button>
                    {!demoMode && liveWhatsappHref ? (
                      <a
                        href={liveWhatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.whatsappLink}
                      >
                        Open in WhatsApp <ExternalLink size={14} />
                      </a>
                    ) : !demoMode ? (
                      <span className={styles.trustNote}>
                        {draft.channel === "broadcast"
                          ? "Broadcast draft — copy to send in your club WhatsApp group"
                          : "No phone on file — copy draft to send via WhatsApp or email"}
                      </span>
                    ) : null}
                    {demoMode ? (
                      <span className={styles.trustNote}>
                        Sample contact — external send disabled in walkthrough
                      </span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
