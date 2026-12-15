"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import styles from "@/components/admin/operations.module.css";

export function LockPortalButton() {
  const [busy, setBusy] = useState(false);

  async function lockPortal() {
    if (busy) return;
    setBusy(true);
    try {
      await fetch("/api/admin/access", { method: "DELETE" });
    } finally {
      window.location.reload();
    }
  }

  return (
    <button
      type="button"
      className={styles.lockButton}
      disabled={busy}
      onClick={() => void lockPortal()}
      title="Lock operations portal"
    >
      <Lock size={14} aria-hidden="true" />
      <span>{busy ? "Locking…" : "Lock portal"}</span>
    </button>
  );
}
