import { spaceQueryClient } from "@hatch/space-sdk/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./theme.css";

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// If you edit this file: keep `<QueryClientProvider client={spaceQueryClient}>`
// wrapping the app (every space shares the SDK's QueryClient), and keep
// BOTH the `hatch-space-root` class AND the `data-hatch-space-root`
// attribute on the outer div. The SDK styles select on
// `.hatch-space-root[data-hatch-space-root]` to apply mobile safe-area
// insets (notches, gesture bars, etc.), correct viewport sizing, and the
// hosting header/chrome offsets — dropping either breaks layout silently.
/* Last-resort error screen: a crash must never leave a blank page.
   Plain words, one reload button, saved data untouched. */
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Something went wrong / Kuch ghalat ho gaya</h1>
          <p style={{ marginTop: 10, lineHeight: 1.6 }}>Your saved data is safe. Please reload the page. / Aap ka saved data mehfooz hai. Page dobara load karein.</p>
          <button type="button" onClick={() => window.location.reload()}
            style={{ marginTop: 18, minHeight: 52, padding: "12px 28px", borderRadius: 16, border: "none", background: "#1d4ed8", color: "#fff", fontSize: 17, fontWeight: 800 }}>
            Reload / Dobara load karein
          </button>
        </div>
      </div>
    );
  }
}

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        <ErrorBoundary><App /></ErrorBoundary>
      </div>
    </QueryClientProvider>
  </StrictMode>,
);
