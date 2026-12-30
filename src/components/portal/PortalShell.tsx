"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setSession, usePortalData } from "@/lib/portal/store";

export const meta = "text-[0.6875rem] uppercase tracking-[0.14em] text-[var(--muted)]";
export const goldButton =
  "press inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[3px] bg-brand-accent hover:bg-[#d3b06c] text-brand-dark text-[0.9375rem] font-medium shrink-0 disabled:opacity-40 disabled:pointer-events-none";
export const lineButton =
  "press inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[3px] border border-[var(--line)] hover:border-foreground/40 text-foreground text-[0.9375rem] shrink-0 disabled:opacity-40 disabled:pointer-events-none";
export const field =
  "w-full bg-transparent border border-[var(--line)] focus:border-brand-accent/70 rounded-[3px] px-3.5 py-2.5 text-[0.9375rem] text-foreground placeholder:text-[var(--muted)]/70 outline-none transition-colors duration-200";

/**
 * Moldura da área do cliente: a mesma sala preta do site, com um menu
 * enxuto (marca, quem está logado, sair). Sem o menu público do site.
 */
export default function PortalShell({
  who,
  children,
}: {
  who?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { reset } = usePortalData();

  return (
    <div className="sala portal relative isolate flex flex-col min-h-[100svh] px-5 md:px-8 lg:px-[clamp(24px,3vw,48px)] bg-background">
      <div aria-hidden="true" className="sala-grain pointer-events-none fixed inset-0 z-50" />

      <div className="-mx-5 md:-mx-8 lg:-mx-[clamp(24px,3vw,48px)] px-5 md:px-8 lg:px-[clamp(24px,3vw,48px)] py-2 bg-brand-accent/10 border-b border-brand-accent/25 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[0.8125rem] text-foreground/85">
        <span>
          <strong className="font-medium text-brand-accent">Protótipo.</strong> Dados de exemplo, salvos só neste navegador.
        </span>
        <button
          type="button"
          onClick={() => {
            reset();
            router.refresh();
          }}
          className="underline underline-offset-4 decoration-foreground/30 hover:decoration-foreground"
        >
          Recomeçar o exemplo
        </button>
      </div>

      <header className="border-b border-[var(--line)]">
        <nav className="flex items-center justify-between h-16" aria-label="Área do cliente">
          <Link href="/cliente" className="press flex items-center gap-2.5 py-2 rounded-sm">
            <Image src="/logo/monograma-dourado.svg" alt="" width={28} height={28} unoptimized className="h-7 w-7" />
            <span className="text-[1rem] uppercase tracking-[0.02em]">
              <span className="font-light italic">Fabian</span> <span className="font-medium">Baldovino</span>
            </span>
            <span className="hidden sm:inline text-[var(--muted)] text-[0.875rem] pl-3 ml-1 border-l border-[var(--line)]">
              Área do cliente
            </span>
          </Link>
          {who && (
            <div className="flex items-center gap-4 text-[0.875rem]">
              <span className="hidden sm:inline text-[var(--muted)]">{who}</span>
              <button
                type="button"
                onClick={() => {
                  setSession(null);
                  router.push("/cliente");
                }}
                className="text-[var(--muted)] hover:text-foreground transition-colors duration-200"
              >
                Sair
              </button>
            </div>
          )}
        </nav>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <footer className="border-t border-[var(--line)] py-5 flex flex-wrap justify-between gap-2 text-[0.8125rem] text-[var(--muted)]">
        <span>Fabian Baldovino · Produtora audiovisual · Porto Alegre, RS</span>
        <a href="mailto:contato@fabian.art.br" className="hover:text-foreground transition-colors duration-200">
          contato@fabian.art.br
        </a>
      </footer>
    </div>
  );
}

/** "Refação 1 de 2": pontos cheios são as rodadas já usadas. */
export function RoundsMeter({ used, total, compact = false }: { used: number; total: number; compact?: boolean }) {
  const over = used > total;
  const left = Math.max(0, total - used);
  return (
    <div className="flex items-center gap-3" aria-label={`${used} de ${total} refações usadas`}>
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: Math.max(total, used) }).map((_, i) => (
          <span
            key={i}
            className={`h-2 w-5 rounded-[1px] ${
              i < used ? (i >= total ? "bg-red-400/80" : "bg-brand-accent") : "border border-foreground/30"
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
  const color = status === "aprovado" ? "bg-emerald-400" : status === "aguardando" ? "bg-brand-accent" : "bg-foreground/40";
  return <span aria-hidden="true" className={`inline-block h-1.5 w-1.5 rounded-full ${color}`} />;
}
