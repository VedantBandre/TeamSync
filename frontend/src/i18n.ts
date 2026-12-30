import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { access } from "./locales/access";
import { management } from "./locales/management";
import { tasks } from "./locales/tasks";
import { workspace } from "./locales/workspace";
import { messages } from "./locales/messages";

const german = {
  ...access,
  ...management,
  ...tasks,
  ...workspace,
  ...messages,
};
export type Language = "en" | "de";
type Phrase = keyof typeof german;
const storageKey = "teamsync.language";

function preferredLanguage(): Language {
  try {
    return localStorage.getItem(storageKey) === "de" ? "de" : "en";
  } catch {
    return "en";
  }
}

function translator(language: Language) {
  function t(phrase: Phrase, values?: Record<string, string | number>) {
    const text = language === "de" ? german[phrase] : phrase;
    if (!values) return text;
    // Interpolate once so braces in a display name or task title stay literal.
    return text.replace(/\{(\w+)\}/g, (token, key: string) =>
      Object.hasOwn(values, key) ? String(values[key]) : token,
    );
  }

  // API and validation messages can also contain unknown server text.
  function translateMessage(message: string): string {
    if (language === "en") return message;
    if (Object.hasOwn(german, message)) return german[message as Phrase];
    return message
      .split(/(?<=[.!?]) (?=[A-Z])/)
      .map((part) => {
        if (Object.hasOwn(german, part)) return german[part as Phrase];
        return part
          .replace(
            /^Ensure this field has no more than (\d+) characters\.$/,
            "Dieses Feld darf höchstens $1 Zeichen enthalten.",
          )
          .replace(
            /^Ensure this field has at least (\d+) characters\.$/,
            "Dieses Feld muss mindestens $1 Zeichen enthalten.",
          )
          .replace(
            /^Expected available in (\d+) seconds?\.$/,
            (_, count) =>
              `Versuche es in ${count} ${count === "1" ? "Sekunde" : "Sekunden"} erneut.`,
          );
      })
      .join(" ");
  }
  return {
    language,
    locale: language === "de" ? "de-DE" : "en-US",
    t,
    translateMessage,
  };
}

export const LanguageContext = createContext<
  ReturnType<typeof translator> & {
    setLanguage: (language: Language) => void;
  }
>({
  ...translator("en"),
  setLanguage: () => {},
});

export function useLanguagePreference() {
  const [language, setLanguage] = useState(preferredLanguage);
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // Private browsing may disable storage. Keep the current selection in memory.
    }
  }, [language]);
  return useMemo(() => ({ ...translator(language), setLanguage }), [language]);
}

export function useLanguage() {
  return useContext(LanguageContext);
}
