import { initializeTheme } from "./lib/theme";
import "@fontsource-variable/geist/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./workspace.css";
import "./board.css";
import "./dialogs.css";
import "./access.css";
import "./account.css";
import "./invitations.css";

initializeTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
