"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { PortfolioProject } from "@/lib/constants/portfolioProjects";

/**
 * Índice de filmes. No computador, a lista ocupa a altura que sobrar e cada linha
 * cresce junto (sem vão, com 3 ou 30 filmes); ao lado, a tela mostra o filme da
 * linha em foco, trocando por fusão. No celular, cada filme vem com o seu quadro.
 */
export default function ProjectIndex({ projects }: { projects: PortfolioProject[] }) {
  const [active, setActive] = useState(0);
  const current = projects[active];

  return (
    <div className="sala-support flex-1 flex flex-col lg:flex-row gap-8 lg:gap-[clamp(24px,3vw,56px)] min-h-0">
      <ol className="flex-1 flex flex-col border-t border-[var(--line)] min-w-0">
        {projects.map((p, i) => {
          const on = i === active;
          return (
            <li key={p.slug} className="flex-1 flex border-b border-[var(--line)]">
              <Link
                href={`/projetos/${p.slug}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                aria-label={`Ver caso completo: ${p.name}, ${p.client}`}
                className="press group flex-1 flex items-center gap-4 lg:gap-6 py-4 lg:py-2 min-h-[56px] rounded-[2px]"
              >
                <span className="lg:hidden relative block w-[104px] sm:w-[144px] aspect-video overflow-hidden rounded-[2px] bg-card shrink-0">
                  <Image src={p.imgSrc} alt="" fill sizes="144px" className="object-cover" />
                </span>
                <span className="flex-1 min-w-0 flex flex-col lg:flex-row lg:items-baseline lg:justify-between gap-1 lg:gap-6">
                  <span
                    className={`shrink-0 max-w-full font-light tracking-[-0.02em] leading-[1.05] text-[1.375rem] sm:text-[1.625rem] lg:text-[clamp(1.375rem,min(2.3vw,4.2vh),2.5rem)] transition-colors duration-[240ms] truncate ${
                      on ? "text-foreground" : "lg:text-[var(--muted)]"
                    }`}
                  >
                    {p.client}
                  </span>
                  <span className="min-w-0 text-[0.75rem] lg:text-[0.6875rem] lg:uppercase lg:tracking-[0.14em] text-[var(--muted)] leading-snug lg:truncate">
                    {p.deliverable}
                  </span>
                </span>
                <ArrowRight
                  size={18}
                  aria-hidden="true"
                  className={`hidden lg:block shrink-0 transition-[opacity,transform] duration-[240ms] ease-[var(--ease-out-strong)] ${
                    on ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-1"
                  }`}
                />
              </Link>
            </li>
          );
        })}
      </ol>

      {/* A tela: só no computador, da altura da lista. */}
      <figure
        aria-hidden="true"
        className="sala-curtain hidden lg:block relative shrink-0 w-[clamp(360px,44vw,880px)] min-h-[320px] overflow-hidden rounded-[3px] bg-card"
      >
        {projects.map((p, i) => (
          <Image
            key={p.slug}
            src={p.imgSrc}
            alt=""
            fill
            priority={i === 0}
            sizes="44vw"
            className={`object-cover transition-[opacity,transform] duration-[700ms] ease-[var(--ease-out-strong)] ${
              i === active ? "opacity-100 scale-100" : "opacity-0 scale-[1.03]"
            }`}
          />
        ))}
        <figcaption className="absolute inset-x-0 bottom-0 px-5 pb-4 pt-20 bg-gradient-to-t from-black/75 via-black/25 to-transparent">
          <span className="block text-[0.9375rem] leading-tight">{current.name}</span>
          <span className="block text-[0.6875rem] uppercase tracking-[0.14em] text-foreground/60 mt-1.5">
            {current.tags.join(" · ")} · {current.city}
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
