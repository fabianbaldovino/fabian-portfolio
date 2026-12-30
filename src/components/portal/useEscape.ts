"use client";

import { useEffect } from "react";

/** Fecha a janela aberta com a tecla Esc. */
export function useEscape(onEscape: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onEscape]);
}
