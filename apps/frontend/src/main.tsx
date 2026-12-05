import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Router from "./router";
import "./main.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("root element not found");

createRoot(rootEl).render(
  <StrictMode>
    <Router />
  </StrictMode>,
);
