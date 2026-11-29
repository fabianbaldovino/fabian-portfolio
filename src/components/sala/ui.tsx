import Image from "next/image";
import Link from "next/link";
import type { PortfolioProject } from "@/lib/constants/portfolioProjects";

/**
 * Peças da sala para páginas de texto: o mesmo vocabulário da home e dos cases
 * (linhas finas, título leve, uma palavra em serifa, dourado só no botão).
 */

export const meta = "text-[0.6875rem] uppercase tracking-[0.14em] text-[var(--muted)]";
export const goldButton =
  "press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[3px] bg-brand-accent hover:bg-[#d3b06c] text-brand-dark text-[0.9375rem] font-medium shrink-0";
export const quietLink =
  "underline underline-offset-[5px] decoration-1 decoration-foreground/30 hover:decoration-foreground transition-colors duration-200";
export const bodyText = "text-[1.0625rem] lg:text-[1.125rem] font-light leading-[1.7] text-foreground/85";
export const leadText = "text-[1.125rem] lg:text-[1.3125rem] font-light leading-[1.55] text-foreground/90";
export const h2Class = "text-[1.5rem] lg:text-[1.75rem] font-light tracking-[-0.02em] leading-tight";
export const h3Class = "text-[1.125rem] lg:text-[1.25rem] font-normal tracking-[-0.01em] leading-snug";

/** Palavra de ênfase: Instrument Serif itálica, uma por título. */
export function Em({ children }: { children: React.ReactNode }) {
  return <em className="font-display italic font-normal text-[1.1em] tracking-[-0.01em] leading-none">{children}</em>;
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className={`${meta} flex flex-wrap items-center gap-2 py-5 lg:py-[clamp(14px,2.6vh,24px)]`}>
      {items.map((item, i) => (
        <span key={item.label} className="flex items-center gap-2 min-w-0">
          {i > 0 && <span aria-hidden="true" className="opacity-50">/</span>}
          {item.href ? (
            <Link href={item.href} className="hover:text-foreground transition-colors duration-200">
              {item.label}
            </Link>
          ) : (
            <span className="text-foreground/85 truncate">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <h1
      className={`sala-support font-light text-foreground tracking-[-0.035em] leading-[1.02] text-balance text-[clamp(2.25rem,8.6vw,3.25rem)] lg:text-[clamp(2.75rem,min(4.4vw,8.4vh),5.25rem)] ${className}`}
    >
      {children}
    </h1>
  );
}

/**
 * Seção de leitura: título à esquerda (acompanha a rolagem), conteúdo à direita.
 * Sem cartões: uma linha fina separa uma seção da outra.
 */
export function Section({
  title,
  id,
  intro,
  children,
  wide = false,
}: {
  title: React.ReactNode;
  id?: string;
  intro?: React.ReactNode;
  children?: React.ReactNode;
  /** Conteúdo ocupa a largura toda abaixo do título (listas e grades). */
  wide?: boolean;
}) {
  if (wide) {
    return (
      <section id={id} className="border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)] scroll-mt-6">
        <div className="grid lg:grid-cols-12 gap-5 lg:gap-8 mb-8 lg:mb-12">
          <h2 className={`lg:col-span-4 ${h2Class}`}>{title}</h2>
          {intro && <div className={`lg:col-span-8 max-w-[62ch] ${bodyText} text-[var(--muted)]`}>{intro}</div>}
        </div>
        {children}
      </section>
    );
  }
  return (
    <section id={id} className="grid lg:grid-cols-12 gap-5 lg:gap-8 border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)] scroll-mt-6">
      <h2 className={`lg:col-span-4 lg:sticky lg:top-8 self-start ${h2Class}`}>{title}</h2>
      <div className="lg:col-span-8 flex flex-col gap-5 max-w-[66ch]">
        {intro && <div className={`${bodyText} text-[var(--muted)]`}>{intro}</div>}
        {children}
      </div>
    </section>
  );
}

/** Lista de filmes em linhas, com o quadro de cada um. Sem órfãos em nenhuma quantidade. */
export function FilmRows({ projects, showCity = false }: { projects: PortfolioProject[]; showCity?: boolean }) {
  return (
    <ul className="border-t border-[var(--line)]">
      {projects.map((c) => (
        <li key={c.slug} className="border-b border-[var(--line)]">
          <Link
            href={`/projetos/${c.slug}`}
            className="press group flex items-center gap-4 sm:gap-6 py-4 rounded-[2px]"
          >
            <span className="relative block w-[104px] sm:w-[160px] aspect-video overflow-hidden rounded-[2px] bg-card shrink-0">
              <Image
                src={c.imgSrc}
                alt={`${c.name} — ${c.client}${showCity ? `, ${c.city}` : ""}. Produção de Fabian Baldovino`}
                fill
                sizes="160px"
                className="object-cover brightness-[0.8] group-hover:brightness-100 transition-[filter] duration-[240ms]"
              />
            </span>
            <span className="flex-1 min-w-0 flex flex-col lg:flex-row lg:items-baseline lg:justify-between gap-1 lg:gap-8">
              <span className="min-w-0">
                <span className="block text-[1.25rem] sm:text-[1.5rem] font-light tracking-[-0.02em] leading-tight">{c.client}</span>
                <span className="block text-[0.875rem] text-[var(--muted)] mt-1 leading-snug">{c.name}</span>
              </span>
              <span className={`${meta} lg:text-right shrink-0`}>
                {c.deliverable}
                {showCity && <span className="hidden sm:inline"> · {c.city}</span>}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Fechamento de página: pergunta, uma frase e o botão dourado. */
export function CtaBand({
  title,
  text,
  href,
  label = "Falar no WhatsApp",
  children,
}: {
  title: React.ReactNode;
  text?: React.ReactNode;
  href: string;
  label?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label="Contato"
      className="border-t border-[var(--line)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 py-10 lg:py-[clamp(32px,6vh,72px)]"
    >
      <div className="min-w-0">
        <h2 className="text-[1.625rem] lg:text-[clamp(1.75rem,2.6vw,2.5rem)] font-light tracking-[-0.025em] leading-tight">{title}</h2>
        {text && <div className="mt-3 text-[0.9375rem] font-light leading-relaxed text-[var(--muted)] max-w-[56ch]">{text}</div>}
      </div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
        <a href={href} target="_blank" rel="noopener noreferrer" className={goldButton}>
          {label}
        </a>
        {children}
      </div>
    </section>
  );
}
