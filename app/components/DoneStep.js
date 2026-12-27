import { useState } from "react";
import styles from "../page.module.css";
import { connectCanvaPopup, importDeckToCanva } from "@/lib/canva/browser";
import { downloadBlob } from "@/lib/client/files";
import { createGuard, send } from "@/lib/client/http";

export default function DoneStep({ deck, canva, setCanva, onAnother, onAuthError }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [guard] = useState(createGuard);

  const openInCanva = () => guard(async () => {
    setError("");
    setUrl("");
    setBusy(true);
    try {
      if (!canva.connected) {
        setStatus("Waiting for Canva sign-in...");
        const ok = await connectCanvaPopup();
        if (!ok) throw new Error("Canva sign-in did not finish. If your account is not allowed yet, upload the downloaded file at canva.com.");
        setCanva((c) => ({ ...c, connected: true }));
      }
      setUrl(await importDeckToCanva(deck.blob, deck.title, setStatus));
    } catch (err) {
      if (err.needsConnect) setCanva((c) => ({ ...c, connected: false }));
      setError(err.message || "Canva import failed.");
      // The Canva helper does not say when the app sign-in expired, so ask.
      await send("/api/options").catch((probe) => probe.name === "AuthError" && onAuthError());
    }
    setStatus("");
    setBusy(false);
  });

  return (
    <div className={styles.card}>
      <h2 tabIndex={-1}>Your PowerPoint is ready</h2>
      <p className={styles.field}>The file was downloaded: <strong>{deck.name}</strong>. Look in your Downloads folder.</p>
      {deck.notice && <div className={styles.warn} role="alert">{deck.notice}</div>}
      <p className={`${styles.hint} ${styles.field}`}>The quiz slides show no answers. The answer key is at the end of the file, and each slide has notes for you in the speaker notes.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => downloadBlob(deck.blob, deck.name)}>Download again</button>
        {canva.enabled && (
          <button type="button" className={styles.btn} onClick={openInCanva} disabled={busy}>
            {busy ? "Sending to Canva..." : canva.connected ? "Open in Canva" : "Connect Canva and open"}
          </button>
        )}
        <button type="button" className={styles.btn} onClick={onAnother}>Make another</button>
      </div>
      {canva.enabled && (
        <>
          <p className={`${styles.hint} ${styles.spaced}`} role="status">{status}</p>
          {error && <div className={styles.err} role="alert">{error}</div>}
          {url && <p><a className={styles.link} href={url} target="_blank" rel="noopener noreferrer">Your deck is ready in Canva. Open it.</a></p>}
          <p className={styles.hint}>Prefer to do it by hand? In Canva, choose Upload and pick the downloaded file.</p>
        </>
      )}
    </div>
  );
}
