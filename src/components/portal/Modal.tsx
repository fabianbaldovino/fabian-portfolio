"use client";

import { useEffect, useRef } from "react";

/**
 * Janela sobre a tela, com o <dialog> do navegador: o foco entra nela, fica
 * preso enquanto está aberta, volta para onde estava e o Esc fecha.
 */
export default function Modal({ labelledBy, onClose, children }: { labelledBy: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    return () => {
      d.close();
      back?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        // O segundo Esc seguido fecha o <dialog> sem avisar: quem decide é sempre o onClose.
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[min(480px,calc(100vw-2rem))] max-h-[calc(100svh-2rem)] rolagem p-0 bg-[var(--panel)] text-foreground border border-[var(--line)] rounded-[4px] backdrop:bg-black/75"
    >
      <div className="p-6 lg:p-7">{children}</div>
    </dialog>
  );
}
