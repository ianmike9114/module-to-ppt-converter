"use client";

import { useState } from "react";
import styles from "../page.module.css";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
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
      const json = await res.json().catch(() => ({}));
      setError(json.error || "Could not sign in.");
    } catch {
      setError("Could not reach the server. Check your connection.");
    }
    setBusy(false);
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Module → PPT Converter</h1>
      <p className={styles.subtitle}>Enter the access password to continue.</p>
      <form onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className={styles.submit} disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
}
