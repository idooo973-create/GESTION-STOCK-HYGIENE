import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// Enregistrement du Service Worker (PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => console.log("✓ Service Worker enregistré:", reg.scope))
      .catch((err) => console.warn("Service Worker non enregistré:", err));
  });
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
