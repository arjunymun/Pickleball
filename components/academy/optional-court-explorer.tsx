"use client";

import dynamic from "next/dynamic";
import { Box, ChevronDown } from "lucide-react";
import { useState } from "react";
import styles from "./home.module.css";

const CourtExplorer = dynamic(
  () => import("./court-explorer").then((module) => module.CourtExplorer),
  {
    ssr: false,
    loading: () => (
      <p className={styles.explorerLoading} role="status">
        Loading 3D court model…
      </p>
    ),
  },
);

export function OptionalCourtExplorer() {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.courtUtility}>
      <button
        className={styles.explorerToggle}
        type="button"
        aria-expanded={open}
        aria-controls="optional-court-view"
        onClick={() => setOpen(!open)}
      >
        <div className={styles.explorerToggleCopy}>
          <span className={styles.explorerBadge}>
            <Box size={15} aria-hidden="true" />
            Interactive 3D Venue Tour
          </span>
          <strong>Explore Courts 01–04 in day &amp; floodlight view</strong>
          <span>
            Inspect court layout, center net line, and lighting angles before
            you book.
          </span>
        </div>
        <span className={styles.explorerToggleAction}>
          <span>{open ? "Hide 3D view" : "Launch 3D view"}</span>
          <ChevronDown
            size={20}
            style={{ rotate: open ? "180deg" : "0deg" }}
            aria-hidden="true"
          />
        </span>
      </button>
      <div id="optional-court-view" hidden={!open}>
        {open && <CourtExplorer />}
      </div>
    </div>
  );
}
