import { conteudos } from "@/lib/constants/conteudos";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import SalaShell from "@/components/sala/SalaShell";
import { Breadcrumb, Em, PageTitle, leadText, meta, quietLink } from "@/components/sala/ui";

export const metadata: Metadata = {
  title: "Artigos sobre vídeo e marca | Fabian Baldovino",
  description: "Como empresas usam vídeo para ganhar confiança e vender sem baixar preço: artigos de Fabian Baldovino, brand filmmaker em Porto Alegre.",
  alternates: {
    canonical: "https://www.fabian.art.br/conteudo",
  },
  openGraph: {
    type: "website",
    url: "https://www.fabian.art.br/conteudo",
    title: "Artigos sobre vídeo e marca | Fabian Baldovino",
    description: "Como empresas usam vídeo para ganhar confiança e vender sem baixar preço: artigos de Fabian Baldovino, brand filmmaker em Porto Alegre.",
    siteName: "Fabian Baldovino",
    locale: "pt_BR",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Fabian Baldovino — Artigos sobre vídeo e marca",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Artigos sobre vídeo e marca | Fabian Baldovino",
    description: "Como empresas usam vídeo para ganhar confiança e vender sem baixar preço: artigos de Fabian Baldovino, brand filmmaker em Porto Alegre.",
    images: ["/og-image.jpg"],
  },
};

const dataLonga = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

export default function JournalHub() {
  return (
    <SalaShell>
      <main className="flex-1 flex flex-col">
        <Breadcrumb items={[{ label: "Início", href: "/" }, { label: "Artigos" }]} />

        <header className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-end pt-4 pb-12 lg:pb-[clamp(40px,7vh,80px)]">
          <PageTitle className="lg:col-span-7">
            Artigos sobre vídeo e <Em>marca</Em>
          </PageTitle>
          <div className="sala-support lg:col-span-5 flex flex-col gap-3">
            <p className={leadText}>
              Estratégias visuais para fortalecer marcas.{" "}
              <a href="https://ocodigobrasil.com.br" target="_blank" rel="noopener noreferrer" className={`text-foreground ${quietLink}`}>
                O Código Brasil, manifesto de Fabian Baldovino
              </a>
              .
            </p>
            <p className={meta}>
              <span className="tabular-nums">{conteudos.length}</span> publicações · artigos e vídeos
            </p>
          </div>
        </header>

        <ul className="sala-late border-t border-[var(--line)] mb-12 lg:mb-[clamp(48px,8vh,96px)]" aria-label="Artigos publicados">
          {conteudos.map((item) => {
            const thumb = item.coverImage ?? (item.youtubeId ? `https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg` : undefined);
            return (
              <li key={item.slug} className="border-b border-[var(--line)]">
                <Link
                  href={`/conteudo/${item.slug}`}
                  className="press group grid grid-cols-1 sm:grid-cols-[1fr_168px] lg:grid-cols-12 gap-x-8 gap-y-3 py-6 lg:py-8 rounded-[2px]"
                >
                  <time dateTime={item.date} className={`${meta} lg:col-span-2 lg:pt-2`}>
                    {dataLonga(item.date)}
                  </time>
                  <article className="sm:col-start-1 sm:row-start-2 lg:row-start-1 lg:col-start-3 lg:col-span-7 min-w-0">
                    <h2 className="text-[1.375rem] lg:text-[clamp(1.5rem,2vw,2rem)] font-light tracking-[-0.02em] leading-[1.15] text-balance">
                      {item.title}
                    </h2>
                    <p className="mt-3 text-[0.9375rem] font-light leading-relaxed text-[var(--muted)] group-hover:text-foreground/85 transition-colors duration-[240ms] line-clamp-3 max-w-[68ch]">
                      {item.excerpt}
                    </p>
                    <p className={`${meta} mt-4`}>{item.tags.slice(0, 3).join(" · ")}</p>
                  </article>
                  {thumb ? (
                    <span className="relative block w-full sm:row-span-2 sm:col-start-2 sm:row-start-1 lg:row-span-1 lg:col-start-10 lg:col-span-3 aspect-video overflow-hidden rounded-[2px] bg-card">
                      <Image
                        src={thumb}
                        fill
                        sizes="(max-width: 640px) 100vw, 320px"
                        className="object-cover brightness-[0.8] group-hover:brightness-100 transition-[filter] duration-[240ms]"
                        alt={item.title}
                      />
                      {(item.youtubeId || item.instagramUrl) && (
                        <span className={`absolute left-2 bottom-2 ${meta} text-foreground/90 bg-black/60 px-1.5 py-0.5 rounded-[2px]`}>
                          {item.youtubeId ? "YouTube" : "Instagram"}
                        </span>
                      )}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </SalaShell>
  );
}
