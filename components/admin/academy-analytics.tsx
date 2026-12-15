"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import {
  buildAnalyticsCsv,
  type AdminAnalyticsPayload,
  type AnalyticsWindowDays,
  type AnalyticsWindowOption,
} from "@/lib/academy/analytics";
import { academyFetch } from "@/lib/academy/client";
import { getSandboxAnalytics, useSandboxVersion } from "@/lib/academy/sandbox-store";
import { useAdminWorkspaceMode } from "./admin-workspace-context";
import { formatCourtTime, indiaDate } from "@/lib/academy/time";
import { AnalyticsBoard } from "./analytics-board";
import analyticsStyles from "./analytics.module.css";
import styles from "./operations.module.css";

const LIVE_WINDOWS: AnalyticsWindowDays[] = [7, 14, 30];
const LOCAL_WINDOWS: Array<{ value: AnalyticsWindowOption; label: string }> = [
  { value: 7, label: "7d" },
  { value: 14, label: "14d" },
  { value: 30, label: "30d" },
  { value: 90, label: "90d" },
  { value: "all", label: "Since Apr 2026" },
];

export function AcademyAnalytics() {
  const workspaceMode = useAdminWorkspaceMode();
  const [windowOption, setWindowOption] = useState<AnalyticsWindowOption>(14);
  const [payload, setPayload] = useState<AdminAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const sandboxVersion = useSandboxVersion();
  const requestVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError("");
    try {
      const endDate = indiaDate();
      const apiDays: AnalyticsWindowDays =
        windowOption === 7 || windowOption === 14 || windowOption === 30
          ? windowOption
          : 30;
      const result =
        workspaceMode === "local"
          ? getSandboxAnalytics(windowOption, endDate)
          : await academyFetch<AdminAnalyticsPayload>(
              `/api/admin/analytics?days=${apiDays}&endDate=${encodeURIComponent(endDate)}`,
            );
      if (version === requestVersion.current) setPayload(result);
    } catch (failure) {
      if (version === requestVersion.current) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Unable to load academy analytics.",
        );
      }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [windowOption, workspaceMode]);

  useEffect(() => {
    void load();
    return () => {
      requestVersion.current += 1;
    };
  }, [load]);

  useEffect(() => {
    if (sandboxVersion > 0 && workspaceMode === "local") {
      void load();
    }
  }, [sandboxVersion, load, workspaceMode]);

  function downloadCsv() {
    if (!payload) return;
    const csv = buildAnalyticsCsv(payload);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `doon-academy-analytics-${payload.startDate}-to-${payload.endDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <p className="academy-eyebrow">Front desk · analytics & insights</p>
          <h1>Revenue, occupancy & retention.</h1>
          <p>
            Multi-day court utilization, channel mix, and human-approved outreach
            drafts from live academy records.
          </p>
        </div>
        <div className={styles.actions}>
          <div className={analyticsStyles.windowGroup} role="group" aria-label="Analytics window">
            {(workspaceMode === "local"
              ? LOCAL_WINDOWS
              : LIVE_WINDOWS.map((d) => ({ value: d, label: `${d}d` }))
            ).map((option) => (
              <button
                key={String(option.value)}
                type="button"
                className={analyticsStyles.windowButton}
                aria-pressed={windowOption === option.value}
                disabled={loading}
                onClick={() => setWindowOption(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="academy-button-secondary"
            disabled={loading}
            onClick={() => void load()}
          >
            Refresh
          </button>
          <button
            type="button"
            className="academy-button"
            disabled={!payload || loading}
            onClick={downloadCsv}
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="academy-alert" role="alert">
          <strong>Analytics unavailable.</strong> {error}{" "}
          <button type="button" onClick={() => void load()} disabled={loading}>
            Retry
          </button>
        </div>
      )}

      {payload ? (
        <>
          <AnalyticsBoard key={`${payload.windowDays}-${payload.generatedAt}`} payload={payload} />
          <p className={styles.footnote}>
            Window {payload.startDate} to {payload.endDate} IST · updated{" "}
            {formatCourtTime(payload.generatedAt)} IST.
          </p>
        </>
      ) : (
        <p className={styles.empty} role="status">
          {loading
            ? "Aggregating club schedule and membership history…"
            : "Connect to the academy service to load analytics."}
        </p>
      )}
    </>
  );
}
