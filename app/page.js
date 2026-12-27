"use client";

import { useSyncExternalStore } from "react";
import App from "./components/App";

const never = () => () => {};

// The app reads the saved draft from the browser, so it starts only there.
export default function Home() {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return inBrowser ? <App /> : null;
}
