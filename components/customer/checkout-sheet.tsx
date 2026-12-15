"use client";

import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { ACADEMY, formatMoney } from "@/lib/academy/config";
import styles from "./academy-customer.module.css";

export type CheckoutPaymentMethod = "upi" | "card" | "netbanking";

export function CheckoutSheet({
  open,
  title,
  subtitle,
  amountPaise,
  busy,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  subtitle: string;
  amountPaise: number;
  busy: boolean;
  onClose: () => void;
  onConfirm: (method: CheckoutPaymentMethod) => void | Promise<void>;
}) {
  const [method, setMethod] = useState<CheckoutPaymentMethod>("upi");
  const [upiId, setUpiId] = useState("");
  const [bank, setBank] = useState("HDFC Bank");

  if (!open) return null;

  return (
    <div
      className={styles.checkoutBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="academy-checkout-title"
    >
      <div className={styles.checkoutModal}>
        <div className={styles.checkoutHeader}>
          <div>
            <strong id="academy-checkout-title">{ACADEMY.name}</strong>
            <span>
              <LockKeyhole
                size={12}
                style={{ verticalAlign: "-1px", marginRight: 5 }}
              />
              Secured by Razorpay · {formatMoney(amountPaise)}
            </span>
          </div>
          <button
            type="button"
            className={styles.checkoutClose}
            aria-label="Close payment checkout"
            disabled={busy}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className={styles.checkoutBody}>
          <div className={styles.checkoutMeta}>
            <strong>{title}</strong>
            <span>{subtitle}</span>
            <strong>Total payable: {formatMoney(amountPaise)}</strong>
          </div>

          <div
            className={styles.checkoutTabs}
            role="group"
            aria-label="Choose payment method"
          >
            {(
              [
                ["upi", "UPI"],
                ["card", "Card"],
                ["netbanking", "Netbanking"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={styles.checkoutTab}
                aria-pressed={method === value}
                disabled={busy}
                onClick={() => setMethod(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {method === "upi" ? (
            <div className={styles.checkoutFields}>
              <div className={styles.upiChips}>
                <span>GPay</span>
                <span>PhonePe</span>
                <span>Paytm</span>
                <span>BHIM</span>
              </div>
              <label className={styles.field}>
                UPI ID / VPA
                <input
                  type="text"
                  className="academy-input"
                  value={upiId}
                  placeholder="yourname@okhdfcbank"
                  disabled={busy}
                  onChange={(event) => setUpiId(event.target.value)}
                />
              </label>
            </div>
          ) : method === "card" ? (
            <div className={styles.checkoutFields}>
              <label className={styles.field}>
                Card number
                <input
                  type="text"
                  className="academy-input"
                  placeholder="4111 •••• •••• 1111"
                  disabled={busy}
                />
              </label>
              <div className={styles.cardRow}>
                <label className={styles.field}>
                  Expiry
                  <input
                    type="text"
                    className="academy-input"
                    placeholder="MM / YY"
                    disabled={busy}
                  />
                </label>
                <label className={styles.field}>
                  CVV
                  <input
                    type="password"
                    className="academy-input"
                    placeholder="CVV"
                    disabled={busy}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className={styles.checkoutFields}>
              <label className={styles.field}>
                Select bank
                <select
                  className="academy-input"
                  value={bank}
                  disabled={busy}
                  onChange={(event) => setBank(event.target.value)}
                >
                  <option value="HDFC Bank">HDFC Bank</option>
                  <option value="ICICI Bank">ICICI Bank</option>
                  <option value="State Bank of India">
                    State Bank of India
                  </option>
                  <option value="Axis Bank">Axis Bank</option>
                </select>
              </label>
            </div>
          )}

          <button
            type="button"
            className={`academy-button ${styles.fullButton}`}
            disabled={busy}
            onClick={() => void onConfirm(method)}
          >
            {busy ? "Verifying payment…" : `Pay ${formatMoney(amountPaise)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
