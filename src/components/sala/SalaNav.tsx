"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useNavAction } from "@/hooks/useNavAction";

/** Menu principal. Porto Alegre fica por ser a página-âncora do SEO local. */
const PRIMARY = [
  { href: "/projetos", title: "Projetos", label: "Ver projetos" },
  { href: "/especialidades", title: "Especialidades", label: "Especialidades: brand film, brand documentary, teaser e novela vertical" },
  { href: "/produtora-de-video-porto-alegre", title: "Porto Alegre", label: "Produtora de vídeo em Porto Alegre" },
  { href: "/conteudo", title: "Artigos", label: "Artigos sobre vídeo, marca e comportamento de compra" },
  { href: "/sobre", title: "Sobre", label: "Sobre Fabian Baldovino" },
];

/** No celular o painel tem espaço para tudo. */
const SECONDARY = [
  { href: "/o-codigo-brasil", title: "Método", label: "Método e Manifesto O Código Brasil" },
];

export default function SalaNav() {
  const [open, setOpen] = useState(false);
  const { dispatchAction } = useNavAction();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openContact = () => {
    setOpen(false);
    dispatchAction("contact");
  };

  const linkClass =
    "text-[0.9375rem] text-[var(--muted)] hover:text-foreground transition-colors duration-200";

  return (
    <header className="relative z-30 border-b border-[var(--line)]">
      <nav
        className="relative z-10 flex items-center justify-between h-16 lg:h-[clamp(56px,9vh,76px)]"
        aria-label="Navegação principal"
      >
        <Link
          href="/"
          className="press flex items-center gap-2.5 py-2 rounded-sm"
          aria-label="Fabian Baldovino, página inicial"
        >
          <Image src="/logo/monograma-dourado.svg" alt="" width={32} height={32} unoptimized priority className="h-7 w-7" />
          <span className="text-[1.0625rem] uppercase tracking-[0.02em]">
            <span className="font-light italic">Fabian</span> <span className="font-medium">Baldovino</span>
          </span>
        </Link>

        <ul className="hidden lg:flex items-center gap-[clamp(1.25rem,2.6vw,2.5rem)]">
          {PRIMARY.map((item) => (
            <li key={item.href}>
              <Link href={item.href} aria-label={item.label} className={linkClass}>
                {item.title}
              </Link>
            </li>
          ))}
          <li>
            <button type="button" onClick={openContact} className={`${linkClass} cursor-pointer`}>
              Contato
            </button>
          </li>
          <li className="pl-[clamp(1.25rem,2.6vw,2.5rem)] border-l border-[var(--line)]">
            {/* <a> de propósito: /cliente tem CSP própria, que só vale carregando a página inteira. */}
            <a href="/cliente" rel="nofollow" className={linkClass}>
              Área do cliente
            </a>
          </li>
        </ul>

        <button
          type="button"
          className="press lg:hidden text-[0.9375rem] min-h-11 px-1 cursor-pointer"
          aria-expanded={open}
          aria-controls="sala-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Fechar" : "Menu"}
        </button>
      </nav>

      {/* Painel do celular: cobre a tela por baixo do menu; os itens já estão lá, sem cascata. */}
      <div
        id="sala-menu"
        hidden={!open}
        className="lg:hidden fixed inset-0 bg-background px-5 pt-24 pb-24 overflow-y-auto sala-menu-panel"
      >
        <ul className="flex flex-col">
          {[...PRIMARY, ...SECONDARY].map((item) => (
            <li key={item.href} className="border-b border-[var(--line)]">
              <Link
                href={item.href}
                aria-label={item.label}
                onClick={() => setOpen(false)}
                className="flex items-center min-h-14 text-[1.75rem] font-light tracking-[-0.02em]"
              >
                {item.title}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={openContact}
              className="flex items-center w-full min-h-14 text-[1.75rem] font-light tracking-[-0.02em] cursor-pointer"
            >
              Contato
            </button>
          </li>
          <li className="border-t border-[var(--line)] mt-6">
            <a href="/cliente" rel="nofollow" className="flex items-center min-h-14 text-[1.125rem] text-brand-accent">
              Área do cliente
            </a>
          </li>
        </ul>
      </div>
    </header>
  );
}
