"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import SalaNav from "./SalaNav";
import ReelScreen from "./ReelScreen";
import { portfolioProjects } from "@/lib/constants/portfolioProjects";
import { business, LOCAL_PAGE_PATH, whatsappUrl } from "@/lib/constants/business";
import { socials } from "@/lib/constants/socials";

/** Três filmes na faixa de créditos, escolhidos por slug. */
const RECENTES = ["termolar", "seival-sul-mineradora", "quick-house"]
  .map((slug) => portfolioProjects.find((p) => p.slug === slug))
  .filter((p): p is (typeof portfolioProjects)[number] => Boolean(p));

/**
 * Logos como linha de créditos parada. A altura de cada um é ajustada pela
 * proporção (logos largos ficam mais baixos) para todos terem o mesmo peso visual.
 */
const CREDITOS = [
  { file: "copelmi", name: "Copelmi", ratio: 3.21 },
  { file: "seival", name: "Seival Sul Mineração", ratio: 1.85 },
  { file: "quick-house", name: "Quick House", ratio: 4.56 },
  { file: "termolar", name: "Termolar", ratio: 1.69 },
  { file: "wedy", name: "Wedy Nutrition", ratio: 2.01 },
  { file: "pucrs", name: "PUCRS", ratio: 3.92 },
  { file: "canoas", name: "Prefeitura de Canoas", ratio: 2.54 },
].map((l) => {
  const h = 24 * Math.sqrt(2.5 / l.ratio);
  return { ...l, h: Math.round(h * 10) / 10, w: Math.round(h * l.ratio) };
});

// Só a primeira entrada na home toca a abertura; voltar pela navegação interna não repete.
let aberturaTocada = false;

export default function SalaHome() {
  const rootRef = useRef<HTMLDivElement>(null);
  const ambientRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (aberturaTocada) rootRef.current?.classList.add("sala-seen");
    aberturaTocada = true;
  }, []);

  const meta = "text-[0.6875rem] uppercase tracking-[0.14em] text-[var(--muted)]";
  const footLink = "hover:text-foreground transition-colors duration-200";
  const dot = <span aria-hidden="true" className="opacity-40">·</span>;

  return (
    <div
      ref={rootRef}
      className="sala relative isolate flex flex-col min-h-[100svh] lg:h-[100svh] lg:overflow-hidden px-5 md:px-8 lg:px-[clamp(24px,3vw,48px)] bg-background"
    >
      {/* Luz que vaza da tela do reel */}
      <div ref={ambientRef} aria-hidden="true" className="sala-ambient pointer-events-none absolute inset-0 -z-10" />
      {/* Grão de película */}
      <div aria-hidden="true" className="sala-grain pointer-events-none fixed inset-0 z-50" />

      <SalaNav />

      <main className="relative flex flex-col lg:flex-row lg:items-stretch flex-1 min-h-0 gap-10 lg:gap-[clamp(32px,4vw,72px)] pt-10 pb-12 lg:py-[clamp(16px,4.2vh,48px)]">
        {/* Título e chamada: ancorados embaixo, como letreiro de filme */}
        <section aria-labelledby="sala-titulo" className="flex flex-col justify-end lg:justify-between flex-1 min-w-0">
          <div>
          <h1
            id="sala-titulo"
            className="font-light text-foreground tracking-[-0.035em] leading-[0.98] text-[clamp(2.25rem,9.4vw,3.5rem)] lg:text-[clamp(2.75rem,min(5.1vw,9.4vh),6rem)] lg:whitespace-nowrap"
          >
            <span className="sala-line block overflow-hidden pb-[0.1em] -mb-[0.1em]">
              <span>Seu cliente decide</span>
            </span>
            <span className="sala-line block overflow-hidden pb-[0.1em] -mb-[0.1em] pr-[0.1em]">
              <span>
                <em className="font-display italic font-normal text-[1.12em] tracking-[-0.01em] leading-none">em segundos</em> se
              </span>
            </span>
            <span className="sala-line block overflow-hidden pb-[0.1em] -mb-[0.1em]">
              <span>confia em você.</span>
            </span>
          </h1>
          <p className={`sala-late ${meta} mt-[clamp(14px,2.4vh,24px)]`}>
            Direção de {business.name} · <span className="tabular-nums">+15</span> anos · <span className="tabular-nums">+100</span> marcas
          </p>
          </div>

          <div className="sala-support mt-10 lg:mt-0">
            <p className="mt-[clamp(18px,3.4vh,36px)] lg:mt-0 max-w-[44ch] text-[1.0625rem] lg:text-[clamp(1rem,2.15vh,1.25rem)] leading-[1.55] text-[var(--muted)] font-light">
              Filmes de marca e vídeos institucionais para empresas de Porto Alegre e do RS. Eu dirijo o filme que faz
              essa decisão pender para o seu lado, para você <span className="text-foreground">defender seu preço</span> sem
              guerra de desconto.
            </p>

            <div className="flex flex-wrap items-center gap-x-7 gap-y-4 mt-[clamp(18px,3.2vh,32px)]">
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex items-center justify-center h-12 px-6 rounded-[3px] bg-brand-accent hover:bg-[#d3b06c] text-brand-dark text-[0.9375rem] font-medium"
              >
                Falar no WhatsApp
              </a>
              <Link
                href="/projetos"
                className="press group inline-flex items-center gap-2 min-h-11 text-[0.9375rem] underline underline-offset-[6px] decoration-1 decoration-foreground/30 hover:decoration-foreground"
              >
                Ver projetos
                <ArrowRight size={16} aria-hidden="true" className="opacity-70 group-hover:opacity-100 transition-opacity duration-200" />
              </Link>
            </div>

            <p className={`${meta} mt-[clamp(18px,3.4vh,36px)] leading-relaxed`}>
              <Link href={LOCAL_PAGE_PATH} className="hover:text-foreground transition-colors duration-200">
                Produtora de vídeo em Porto Alegre, RS
              </Link>{" "}
              · Método{" "}
              <a
                href="https://ocodigobrasil.com.br"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors duration-200"
              >
                O Código Brasil
              </a>
            </p>
          </div>
        </section>

        {/* A tela: o reel em altura total */}
        <div className="flex justify-center lg:justify-end h-[min(78svh,640px)] lg:h-auto lg:min-h-0 shrink-0">
          <ReelScreen ambientRef={ambientRef} />
        </div>

        {/* Telas largas: os filmes recentes ao lado do reel, da altura dele */}
        <aside
          aria-label="Filmes recentes"
          className="sala-late hidden xl:flex flex-col justify-between shrink-0 w-[min(19vw,calc((100svh-362px)*0.5926))]"
        >
          {RECENTES.map((p) => (
            <Link key={p.slug} href={`/projetos/${p.slug}`} className="press group flex flex-col gap-2 rounded-[2px]">
              <span className="relative block w-full aspect-video overflow-hidden rounded-[2px] bg-card">
                <Image
                  src={p.imgSrc}
                  alt=""
                  fill
                  sizes="300px"
                  className="object-cover brightness-[0.72] group-hover:brightness-100 transition-[filter] duration-[240ms]"
                />
              </span>
              <span className="flex flex-col min-w-0">
                <span className="text-[0.875rem] font-medium leading-tight truncate">{p.client}</span>
                <span className="text-[0.75rem] text-[var(--muted)] leading-tight truncate mt-0.5">{p.tags[0]}</span>
              </span>
            </Link>
          ))}
        </aside>
      </main>

      {/* Créditos: filmes recentes e marcas */}
      <section
        aria-label="Filmes recentes e marcas atendidas"
        className="sala-late relative border-t border-[var(--line)] py-6 lg:py-[clamp(10px,2vh,20px)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 lg:gap-10"
      >
        <ul className="xl:hidden flex flex-col sm:flex-row gap-4 sm:gap-[clamp(16px,2.2vw,32px)]">
          {RECENTES.map((p) => (
            <li key={p.slug}>
              <Link href={`/projetos/${p.slug}`} className="press group flex items-center gap-3 rounded-[2px]">
                <span className="relative block w-[112px] sm:w-[clamp(84px,7.2vw,120px)] aspect-video overflow-hidden rounded-[2px] bg-card shrink-0">
                  <Image
                    src={p.imgSrc}
                    alt=""
                    fill
                    sizes="120px"
                    className="object-cover brightness-[0.72] group-hover:brightness-100 transition-[filter] duration-[240ms]"
                  />
                </span>
                <span className="flex flex-col min-w-0">
                  <span className="text-[0.875rem] font-medium leading-tight sm:whitespace-nowrap">{p.client}</span>
                  <span className="text-[0.75rem] text-[var(--muted)] leading-snug mt-0.5 sm:whitespace-nowrap">
                    <span className="sm:hidden">{p.deliverable}</span>
                    <span className="hidden sm:inline">{p.tags[0]}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/projetos"
          className="press hidden lg:inline-flex xl:hidden items-center gap-2 text-[0.875rem] text-[var(--muted)] hover:text-foreground transition-colors duration-200 whitespace-nowrap"
        >
          Todos os projetos
          <ArrowRight size={14} aria-hidden="true" />
        </Link>

        <ul className="flex lg:hidden xl:flex flex-wrap lg:flex-nowrap items-center justify-center lg:justify-end xl:justify-between xl:w-full gap-x-[clamp(18px,2.2vw,32px)] gap-y-5" aria-label="Marcas atendidas">
          {CREDITOS.map((l) => (
            <li key={l.file} className="flex items-center">
              <Image
                src={`/marcas/creditos/${l.file}.webp`}
                alt={l.name}
                width={l.w}
                height={l.h}
                unoptimized
                style={{ width: l.w, height: l.h }}
                className="opacity-60"
              />
            </li>
          ))}
        </ul>
      </section>

      {/* Rodapé: NAP idêntico ao Perfil da Empresa no Google */}
      <footer className="relative border-t border-[var(--line)] py-3 pb-24 md:pb-3 text-[0.6875rem] text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 justify-center lg:justify-between">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 justify-center">
            <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className={footLink}>
              WhatsApp <span className="tabular-nums">{business.phone}</span>
            </a>
            {dot}
            <a href={`mailto:${business.email}`} className={footLink}>{business.email}</a>
            {dot}
            <Link href={LOCAL_PAGE_PATH} className={footLink}>Produtora de vídeo em {business.city}</Link>
            {business.googleMapsUrl && (
              <>
                {dot}
                <a href={business.googleMapsUrl} target="_blank" rel="noopener noreferrer" className={footLink}>Google Maps</a>
              </>
            )}
            {business.googleReviewUrl && (
              <>
                {dot}
                <a href={business.googleReviewUrl} target="_blank" rel="noopener noreferrer" className={footLink}>Avalie no Google</a>
              </>
            )}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 justify-center">
            <Link href="/o-codigo-brasil" className={footLink}>Método</Link>
            {dot}
            <Link href="/conteudo" className={footLink}>Artigos</Link>
            {dot}
            <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className={footLink}>Instagram</a>
            {dot}
            <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" className={footLink}>LinkedIn</a>
            {dot}
            <span>&copy; 2026 {business.name}</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
