import "./lib/alexa-storage";
import { StrictMode, Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { queryClient } from "./lib/query-client";
import { installSessionHandlers } from "./lib/session";
import { isKioskRoute } from "./lib/cloud";
import { startAlexaKeepAlive } from "./lib/alexa-keepalive";
import "./index.css";

// Error boundary to catch React rendering errors
class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null; errorInfo: ErrorInfo | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[OpenFrame] React error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  override render() {
    if (this.state.error) {
      return (
        <pre
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "#1a1a2e",
            color: "#ff6b6b",
            padding: "20px",
            fontSize: "14px",
            fontFamily: "monospace",
            whiteSpace: "pre-wrap",
            overflow: "auto",
            zIndex: 99999,
          }}
        >
          {`OpenFrame Error:\n\n${this.state.error.toString()}\n\n${this.state.error.stack || ""}\n\nComponent Stack:\n${this.state.errorInfo?.componentStack || "N/A"}`}
        </pre>
      );
    }
    return this.props.children;
  }
}

// A session that can no longer be refreshed ends through the one sign-out path
installSessionHandlers();

// Earlier versions' service worker kept API responses in this cache, which
// everyone using this browser shares: remove what's left of it
if ("caches" in window) {
  caches.delete("api-cache").catch(() => {});
}

// In cloud mode, the SPA is served under /app/
const basePath = import.meta.env.VITE_BASE_PATH || "/";
const basename = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;

// Kiosk displays size everything from the screen size (index.css); set it
// before the first render so a TV never paints at the app's size first
if (isKioskRoute()) {
  document.documentElement.classList.add("kiosk-scale");
  // Launched from the Echo Show skill: keep the Alexa session open until "Alexa, stop"
  void startAlexaKeepAlive();
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename={basename || undefined}>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
);
