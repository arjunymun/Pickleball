"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { AcademyBrand } from "@/components/academy/brand";
import { ACADEMY } from "@/lib/academy/config";
import { useIsClient } from "@/lib/academy/use-is-client";
import styles from "@/components/admin/operations.module.css";

export function OwnerAccessGate() {
  const isClient = useIsClient();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const deniedFromUrl =
    isClient &&
    new URLSearchParams(window.location.search).get("access") === "denied";
  const displayError =
    error ||
    (deniedFromUrl
      ? "That access link could not be verified. Check your owner access key."
      : "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(payload?.error || "Invalid owner access key.");
        return;
      }
      window.location.replace(window.location.pathname || "/admin");
    } catch {
      setError("Unable to reach the authorization endpoint. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.ownerGateShell}>
      <main id="main-content" className={styles.ownerGateCard}>
        <div className={styles.ownerGateBrandRow}>
          <AcademyBrand />
          <span className={styles.ownerGatePill}>
            <ShieldCheck size={14} aria-hidden="true" />
            Owner only
          </span>
        </div>

        <div className={styles.ownerGateIcon} aria-hidden="true">
          <Lock size={24} />
        </div>

        <p className={styles.ownerGateEyebrow}>Restricted Operations Portal</p>
        <h1>Owner authorization required.</h1>
        <p className={styles.ownerGateLead}>
          This console manages daily court inventory, receipts, member records,
          and analytics for {ACADEMY.name}. Enter your owner access key to
          unlock this session.
        </p>

        <form className={styles.ownerGateForm} onSubmit={(e) => void handleSubmit(e)}>
          <label className={styles.ownerGateField}>
            Owner access key
            <input
              type="password"
              name="ownerAccessKey"
              autoComplete="current-password"
              required
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                if (error) setError("");
              }}
              placeholder="Enter owner key"
              disabled={busy}
            />
          </label>

          {displayError && (
            <p className={styles.ownerGateError} role="alert">
              {displayError}
            </p>
          )}

          <button
            type="submit"
            className={styles.ownerGateSubmit}
            disabled={busy || !code.trim()}
          >
            {busy ? "Verifying key…" : "Unlock Operations Portal"}
          </button>
        </form>

        <div className={styles.ownerGateFooter}>
          <p>
            Invited interviewer or reviewer? Open the private access link or
            enter the key shared by Arjun Yadav.
          </p>
          <Link href="/" className={styles.ownerGateBack}>
            <ArrowLeft size={15} aria-hidden="true" />
            Return to {ACADEMY.name}
          </Link>
        </div>
      </main>
    </div>
  );
}
