"use client";

import { useEffect, useSyncExternalStore } from "react";
import styles from "../page.module.css";

const KEY = "ppt-mode";
const EVENT = "ppt-mode-change";

function isDark() {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function subscribe(update) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", update);
  window.addEventListener(EVENT, update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener(EVENT, update);
  };
}

function setMode(mode) {
  document.documentElement.dataset.theme = mode;
  window.dispatchEvent(new Event(EVENT));
}

export default function Header({ onSignOut }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "dark" || saved === "light") setMode(saved);
    } catch {
      // Blocked storage: follow the device.
    }
  }, []);

  function toggle() {
    const mode = dark ? "light" : "dark";
    setMode(mode);
    try {
      localStorage.setItem(KEY, mode);
    } catch {
      // The choice then lasts until the page is closed.
    }
  }

  return (
    <header className={styles.top}>
      <h1>DepEd PPT Generator</h1>
      <div className={styles.actions}>
        <button type="button" className={styles.ghost} onClick={toggle}>
          {dark ? "Light mode" : "Dark mode"}
        </button>
        {onSignOut && (
          <button type="button" className={styles.btn} onClick={onSignOut}>
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
