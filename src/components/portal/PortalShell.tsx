"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/portal/firebase";

export const meta = "text-[0.8125rem] text-[var(--muted)]";
export const goldButton =
  "press inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[3px] bg-brand-accent hover:bg-[#d3b06c] text-brand-dark text-[0.9375rem] font-medium shrink-0 disabled:opacity-40 disabled:pointer-events-none";
export const lineButton =
  "press inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[3px] border border-[var(--control)] hover:border-foreground/70 hover:bg-foreground/[0.04] text-foreground text-[0.9375rem] shrink-0 disabled:opacity-40 disabled:pointer-events-none";
export const field =
  "w-full bg-transparent border border-[var(--control)] hover:border-foreground/60 focus:border-brand-accent rounded-[3px] px-3.5 py-2.5 text-[0.9375rem] text-foreground placeholder:text-[var(--muted)] outline-none transition-colors duration-200";
/** Ação discreta só de texto, com área de toque de 44px. */
export const textButton =
  "inline-flex items-center gap-1.5 min-h-11 text-[0.875rem] text-[var(--muted)] hover:text-foreground transition-colors duration-200";

/**
 * Moldura da área do cliente: a mesma sala preta do site, com um menu
 * enxuto (marca, quem está logado, ajuda, sair). No computador a tela inteira
 * cabe na janela e só as listas rolam por dentro.
 */
export default function PortalShell({
  who,
  children,
}: {
  who?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  return (
    <div className="sala portal [overflow-wrap:anywhere] relative isolate flex flex-col min-h-[100svh] tela:h-[100svh] tela:overflow-hidden bg-background">
      <div aria-hidden="true" className="sala-grain pointer-events-none fixed inset-0 z-50" />

      <header className="shrink-0 border-b border-[var(--line)] px-4 md:px-6">
        <nav className="flex items-center justify-between gap-4 h-14" aria-label="Área do cliente">
          <Link href="/cliente" className="press flex shrink-0 items-center gap-2.5 min-h-11 rounded-sm">
            <Image src="/logo/monograma-dourado.svg" alt="" width={28} height={28} unoptimized className="h-7 w-7" />
            <span className="text-[1rem] uppercase tracking-[0.02em]">
              <span className="font-light italic">Fabian</span> <span className="font-medium">Baldovino</span>
            </span>
            <span className="hidden md:inline text-[var(--muted)] text-[0.875rem] pl-3 ml-1 border-l border-[var(--line)]">
              Área do cliente
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-5">
            {who && (
              <span className="hidden sm:block truncate text-[0.875rem] text-[var(--muted)]" title={who}>
                {who}
              </span>
            )}
            <a href="mailto:contato@fabian.art.br" title="contato@fabian.art.br" className={`${textButton} hidden sm:inline-flex`}>
              Ajuda
            </a>
            {who !== undefined && (
              <button
                type="button"
                onClick={async () => {
                  await signOut(auth);
                  router.push("/cliente");
                }}
                className={`${textButton} shrink-0 min-w-11 justify-end`}
              >
                Sair
              </button>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1 flex flex-col tela:min-h-0">{children}</main>
    </div>
  );
}

/** "Refação 1 de 2": pontos cheios são as rodadas já usadas. */
export function RoundsMeter({ used, total, compact = false }: { used: number; total: number; compact?: boolean }) {
  const over = used > total;
  const left = Math.max(0, total - used);
  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap" aria-label={`${used} de ${total} refações usadas`}>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: Math.max(total, used) }).map((_, i) => (
          <span
            key={i}
            className={`h-2 w-4 rounded-[1px] ${
              i < used ? (i >= total ? "bg-red-400/80" : "bg-brand-accent") : "border border-foreground/50"
            }`}
          />
        ))}
      </div>
      <span className="text-[0.875rem] tabular-nums">
        <span className="text-foreground">
          {used} de {total}
        </span>
        {!compact && (
          <span className="text-[var(--muted)]">
            {" "}
            {over ? "· acima do contrato" : left === 0 ? "· nenhuma restante" : `· ${left} ${left === 1 ? "restante" : "restantes"}`}
          </span>
        )}
      </span>
    </div>
  );
}

export function StatusDot({ status }: { status: "aguardando" | "em_refacao" | "aprovado" }) {
  const color = status === "aprovado" ? "bg-emerald-400" : status === "aguardando" ? "bg-brand-accent" : "bg-foreground/50";
  return <span aria-hidden="true" className={`inline-block shrink-0 h-2 w-2 rounded-full ${color}`} />;
}
