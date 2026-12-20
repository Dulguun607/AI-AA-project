"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("ulmur.theme", next ? "dark" : "light"); } catch { /* алгасна */ }
    setDark(next);
  };
  return { dark, toggle };
}

/** Цэсний мөр хэлбэрийн сэлгүүр */
export function ThemeMenuItem() {
  const { dark, toggle } = useTheme();
  return (
    <button role="menuitemcheckbox" aria-checked={dark} onClick={toggle} className="flex w-full items-center gap-2 px-4 py-2 text-left text-small hover:bg-bg">
      <Icon name={dark ? "sun" : "moon"} className="h-4 w-4" />{dark ? "Цайвар горим" : "Харанхуй горим"}
    </button>
  );
}

/** Жижиг дугуй товч */
export function ThemeButton() {
  const { dark, toggle } = useTheme();
  return (
    <button onClick={toggle} aria-label={dark ? "Цайвар горим" : "Харанхуй горим"} title={dark ? "Цайвар горим" : "Харанхуй горим"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-2 hover:bg-bg hover:text-text">
      <Icon name={dark ? "sun" : "moon"} className="h-[18px] w-[18px]" />
    </button>
  );
}
