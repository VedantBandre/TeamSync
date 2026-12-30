import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLanguage } from "../i18n";

export function ThemeToggle() {
  const { t } = useLanguage();
  const [dark, setDark] = useState(
    () => document.documentElement.dataset.theme === "dark",
  );
  return (
    <button
      className="theme-toggle"
      type="button"
      title={t(dark ? "Switch to light mode" : "Switch to dark mode")}
      aria-label={t("Dark mode")}
      aria-pressed={dark}
      onClick={() => {
        const next = !dark;
        setDark(next);
        document.documentElement.dataset.theme = next ? "dark" : "light";
        try {
          localStorage.setItem("teamsync.theme", next ? "dark" : "light");
        } catch {
          /* The toggle still works without storage. */
        }
      }}
    >
      <Sun size={17} aria-hidden="true" />
      <Moon size={17} aria-hidden="true" />
    </button>
  );
}
