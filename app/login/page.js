"use client";

import { useState, useSyncExternalStore } from "react";
import styles from "../page.module.css";
import Header from "../components/Header";
import { createGuard, errorText } from "@/lib/client/http";

const never = () => () => {};
const sessionExpired = () => new URLSearchParams(window.location.search).has("expired");

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [guard] = useState(createGuard);
  const expired = useSyncExternalStore(never, sessionExpired, () => false);

  const signIn = (e) => {
    e.preventDefault();
    guard(async () => {
      setError("");
      setBusy(true);
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        });
        if (res.ok) {
          window.location.assign("/");
          return;
        }
        setError(errorText(res.status, await res.text()));
        document.getElementById("password").focus();
      } catch {
        setError("Could not reach the server. Check your connection.");
      }
      setBusy(false);
    });
  };

  return (
    <div className={styles.wrap}>
      <Header />
      <main>
        <form className={styles.card} onSubmit={signIn}>
          <h2>Sign in</h2>
          <p className={`${styles.hint} ${styles.field}`}>Enter the school access password.</p>
          {expired && <div className={styles.warn} role="status">Your sign-in expired. Sign in again to continue. What you typed is kept in this tab.</div>}
          {error && <div className={styles.err} role="alert">{error}</div>}
          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className={styles.actions}>
            <button type="submit" className={styles.primary} disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
