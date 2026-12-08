import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import * as AppModule from "./App";
// @ts-ignore
import "./styles.css";

const RootApp = (AppModule as any).default || (AppModule as any).App;

function BackendStatusBadge() {
  const [online, setOnline] = useState<boolean | null>(null);

  const checkHealth = async () => {
    setOnline(null);
    const baseUrl =
      (import.meta as any).env?.VITE_API_URL || "http://localhost:8000";
    try {
      const res = await fetch(`${baseUrl}/openapi.json`);
      setOnline(res.ok);
    } catch {
      setOnline(false);
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const isOnline = online === true;
  const isChecking = online === null;

  return (
    <button
      type="button"
      onClick={checkHealth}
      title="Click to re-check FastAPI backend"
      style={{
        position: "fixed",
        bottom: "16px",
        right: "16px",
        zIndex: 9999,
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "7px 14px",
        borderRadius: "999px",
        fontSize: "11px",
        fontWeight: 700,
        letterSpacing: "0.02em",
        background: isChecking
          ? "rgba(13, 36, 49, 0.9)"
          : isOnline
          ? "rgba(10, 46, 44, 0.92)"
          : "rgba(56, 20, 28, 0.92)",
        color: isChecking ? "#91a8b1" : isOnline ? "#5ce0c1" : "#ff9c9c",
        border: `1px solid ${
          isChecking
            ? "rgba(145, 168, 177, 0.25)"
            : isOnline
            ? "rgba(92, 224, 193, 0.35)"
            : "rgba(255, 156, 156, 0.35)"
        }`,
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.28)",
        backdropFilter: "blur(12px)",
        cursor: "pointer",
      }}
    >
      <span
        style={{
          width: "7px",
          height: "7px",
          borderRadius: "50%",
          background: isChecking ? "#e8bc70" : isOnline ? "#5ce0c1" : "#ff6b6b",
          boxShadow: isOnline ? "0 0 8px #5ce0c1" : "none",
        }}
      />
      {isChecking
        ? "Checking..."
        : isOnline
        ? "Backend: Running"
        : "Backend: Offline"}
    </button>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RootApp />
    <BackendStatusBadge />
  </React.StrictMode>
);
