import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import SalaShell from "@/components/sala/SalaShell";
import { portfolioProjects } from "@/lib/constants/portfolioProjects";
import { especialidades } from "@/lib/constants/especialidades";
import { toSchemaDateTime } from "@/lib/schema/date";
import { business, whatsappUrl, LOCAL_PAGE_PATH, SCHEMA_IDS } from "@/lib/constants/business";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Renderiza **negrito** e *itálico* dentro de um parágrafo. */
function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={i} className="font-display italic text-[1.08em] text-foreground">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export async function generateStaticParams() {
  return portfolioProjects.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = portfolioProjects.find((p) => p.slug === slug);

  if (!project) {
    return {
      title: "Projeto não encontrado | Fabian Baldovino",
    };
  }

  const title = `${project.seoTitle ?? `${project.name} | Projetos`} | Fabian Baldovino`;
  const description = `${project.deliverable} para ${project.client} (${project.city}). ${project.description.slice(0, 140)}...`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://www.fabian.art.br/projetos/${project.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.fabian.art.br/projetos/${project.slug}`,
      type: "article",
      siteName: "Fabian Baldovino",
      locale: "pt_BR",
      images: [
        {
          url: project.imgSrc,
          width: 1200,
          height: 630,
          alt: `${project.name} — ${project.client}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [project.imgSrc],
    },
  };
}

export default async function ProjectCasePage({ params }: PageProps) {
  const { slug } = await params;
  const project = portfolioProjects.find((p) => p.slug === slug);

  if (!project) {
    notFound();
  }

  const especialidade = project.especialidade
    ? especialidades.find((e) => e.slug === project.especialidade)
    : undefined;

  // Datetime ISO 8601 com fuso: o Google recusa "2026-01" ou data sem hora/fuso.
  const uploadDate = project.youtubeUploadDate ? toSchemaDateTime(project.youtubeUploadDate) : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `https://www.fabian.art.br/projetos/${project.slug}#work`,
        "name": project.name,
        "headline": `${project.name} para ${project.client}`,
        "locationCreated": { "@type": "Place", "name": project.city },
        "description": project.description,
        "image": `https://www.fabian.art.br${project.imgSrc}`,
        "creator": { "@id": SCHEMA_IDS.person },
        "publisher": { "@id": SCHEMA_IDS.business },
        "keywords": project.tags.join(", ")
      },
      // Vídeos do case: habilita a página na aba Vídeos do Google.
      ...(uploadDate
        ? (project.youtubeIds ?? []).map((id, idx) => ({
            "@type": "VideoObject",
            "@id": `https://www.fabian.art.br/projetos/${project.slug}#video-${idx + 1}`,
            "name": `${project.client}: ${project.name} (filme ${idx + 1})`,
            "description": project.description,
            "thumbnailUrl": `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
            "uploadDate": uploadDate,
            "embedUrl": `https://www.youtube.com/embed/${id}`,
            "contentUrl": `https://www.youtube.com/watch?v=${id}`,
            "creator": { "@id": SCHEMA_IDS.person },
            "isPartOf": { "@id": `https://www.fabian.art.br/projetos/${project.slug}#work` },
          }))
        : []),
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Início",
            "item": "https://www.fabian.art.br"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Projetos",
            "item": "https://www.fabian.art.br/projetos"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": project.name,
            "item": `https://www.fabian.art.br/projetos/${project.slug}`
          }
        ]
      }
    ]
  };

  const index = portfolioProjects.findIndex((p) => p.slug === project.slug);
  const next = portfolioProjects[(index + 1) % portfolioProjects.length];
  const vertical = project.orientation === "vertical";
  const igUrls = project.instagramUrls ?? [];
  const ytIds = project.youtubeIds ?? [];
  const itemNoun = project.videoNoun ?? "Episódio";
  // Filme vertical com uma peça só: o próprio filme abre a página, no lugar da foto.
  const filmInHero = vertical && igUrls.length === 1 && ytIds.length === 0;
  const singleFilm = !filmInHero && igUrls.length === 1 && ytIds.length === 0;
  const showFilms = !filmInHero && (igUrls.length > 0 || ytIds.length > 0);

  const whatsappCase = whatsappUrl(
    `Olá Fabian, vi o projeto ${project.name} (${project.client}) no seu site e gostaria de conversar sobre um projeto similar para minha marca.`
  );

  const sections = (project.narrative ?? []).reduce<{ title: string; blocks: string[] }[]>((acc, block) => {
    if (block.startsWith("### ")) acc.push({ title: block.slice(4), blocks: [] });
    else if (acc.length === 0) acc.push({ title: "", blocks: [block] });
    else acc[acc.length - 1].blocks.push(block);
    return acc;
  }, []);

  const meta = "text-[0.6875rem] uppercase tracking-[0.14em] text-[var(--muted)]";
  const goldButton =
    "press inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[3px] bg-brand-accent hover:bg-[#d3b06c] text-brand-dark text-[0.9375rem] font-medium shrink-0";
  const quietLink = "underline underline-offset-[5px] decoration-1 decoration-foreground/30 hover:decoration-foreground transition-colors duration-200";
  const heroAlt = `${project.name} — Obra audiovisual para ${project.client} por Fabian Baldovino`;

  const credits = [
    { label: "Cliente", value: project.client },
    { label: "Cidade", value: project.city },
    { label: "Entrega", value: project.deliverable },
    ...(especialidade
      ? [{
          label: "Formato",
          value: (
            <Link href={`/especialidades/${especialidade.slug}`} className={quietLink}>
              {especialidade.name}
            </Link>
          ),
        }]
      : []),
    { label: "Direção", value: "Fabian Baldovino" },
  ];

  const claquete = (
    <p className={meta}>
      {project.client} <span aria-hidden="true" className="opacity-50">—</span> {project.tags[0]}{" "}
      <span aria-hidden="true" className="opacity-50">—</span> {project.city}
    </p>
  );

  const title = (
    <h1 className="mt-4 font-light tracking-[-0.03em] leading-[1.02] text-[clamp(2rem,7.4vw,2.75rem)] lg:text-[clamp(2.5rem,min(3.9vw,7.6vh),4.5rem)] max-w-[20ch] text-balance">
      {project.name}
    </h1>
  );

  const lead = (
    <div className="flex flex-col gap-5 max-w-[60ch]">
      <p className="text-[1.125rem] lg:text-[1.3125rem] font-light leading-[1.55] text-foreground/90">{project.description}</p>
      <p className="text-[0.9375rem] font-light leading-relaxed text-[var(--muted)]">
        Produção:{" "}
        <Link href={LOCAL_PAGE_PATH} className={`text-foreground ${quietLink}`}>
          produtora de vídeo em Porto Alegre
        </Link>
        , com atuação em todo o Rio Grande do Sul e no Brasil.
      </p>
    </div>
  );

  const creditCols = credits.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4";

  return (
    <SalaShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="flex-1 flex flex-col">
        <nav aria-label="Breadcrumb" className={`${meta} flex items-center gap-2 py-5 lg:py-[clamp(14px,2.6vh,24px)]`}>
          <Link href="/" className="hover:text-foreground transition-colors duration-200">Início</Link>
          <span aria-hidden="true" className="opacity-50">/</span>
          <Link href="/projetos" className="hover:text-foreground transition-colors duration-200">Projetos</Link>
          <span aria-hidden="true" className="opacity-50">/</span>
          <span className="text-foreground/85 truncate">{project.client}</span>
        </nav>

        {vertical ? (
          /* Filme vertical: o quadro 9:16 de um lado, a ficha do outro, da mesma altura. */
          <div
            className={`flex flex-col lg:flex-row gap-10 lg:gap-[clamp(32px,4.5vw,88px)] pb-14 lg:pb-[clamp(40px,8vh,96px)] ${
              filmInHero ? "" : "lg:min-h-[calc(clamp(300px,27vw,440px)*16/9)]"
            }`}
          >
            {filmInHero ? (
              <figure className="sala-curtain w-full max-w-[420px] mx-auto lg:mx-0 lg:w-[clamp(300px,27vw,440px)] lg:max-w-none shrink-0 self-start">
                <div className="rounded-[3px] overflow-hidden bg-black">
                  <iframe
                    src={`${igUrls[0].replace(/\/+$/, "")}/embed`}
                    title={`${project.client} — ${itemNoun} 01`}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="w-full block border-none"
                    style={{ aspectRatio: "560 / 925" }}
                  />
                </div>
              </figure>
            ) : (
              <figure className="sala-curtain relative w-full max-w-[420px] mx-auto lg:mx-0 aspect-[9/16] lg:aspect-auto lg:w-[clamp(300px,27vw,440px)] lg:max-w-none shrink-0 overflow-hidden rounded-[3px] bg-card">
                <Image src={project.imgSrc} alt={heroAlt} fill priority quality={85} sizes="(max-width: 1024px) 420px, 440px" className="object-cover" />
              </figure>
            )}
            <div className="sala-support flex-1 min-w-0 flex flex-col justify-between gap-10">
              <header>
                {claquete}
                {title}
              </header>
              {lead}
              <div className="flex flex-col gap-8">
                <dl className="grid grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-5 border-t border-[var(--line)] pt-6">
                  {credits.map((c) => (
                    <div key={c.label} className="min-w-0">
                      <dt className={meta}>{c.label}</dt>
                      <dd className="mt-1.5 text-[0.9375rem]">{c.value}</dd>
                    </div>
                  ))}
                </dl>
                <a href={whatsappCase} target="_blank" rel="noopener noreferrer" className={`${goldButton} self-start`}>
                  Conversar no WhatsApp
                </a>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filme horizontal: o quadro abre como tela, na largura toda. */}
            <figure className="sala-curtain relative w-full aspect-video lg:aspect-auto lg:h-[min(66svh,780px)] overflow-hidden rounded-[3px] bg-card">
              <Image src={project.imgSrc} alt={heroAlt} fill priority quality={85} sizes="100vw" className="object-cover" />
            </figure>

            <header className="sala-support flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8 pt-8 lg:pt-[clamp(28px,5vh,56px)] pb-8 lg:pb-[clamp(28px,5vh,56px)]">
              <div className="min-w-0">
                {claquete}
                {title}
              </div>
              <a href={whatsappCase} target="_blank" rel="noopener noreferrer" className={`${goldButton} self-start lg:self-auto`}>
                Conversar no WhatsApp
              </a>
            </header>

            <dl className={`grid grid-cols-2 ${creditCols} border-y border-[var(--line)]`}>
              {credits.map((c, i) => (
                <div
                  key={c.label}
                  className={`min-w-0 py-5 pr-4 lg:px-6 lg:first:pl-0 ${i > 0 ? "lg:border-l border-[var(--line)]" : ""} ${
                    credits.length === 5 && i === 4 ? "col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  <dt className={meta}>{c.label}</dt>
                  <dd className="mt-1.5 text-[0.9375rem]">{c.value}</dd>
                </div>
              ))}
            </dl>

            <section aria-labelledby="obra" className="grid lg:grid-cols-12 gap-6 lg:gap-8 py-14 lg:py-[clamp(48px,9vh,112px)]">
              <h2 id="obra" className="lg:col-span-4 text-[1.5rem] lg:text-[1.75rem] font-light tracking-[-0.02em] leading-tight">
                Direção estratégica e obra
              </h2>
              <div className="lg:col-span-8">{lead}</div>
            </section>
          </>
        )}

        {/* Narrativa do case: principal ativo de SEO da página. */}
        {sections.length > 0 && (
          <article>
            {sections.map((section, i) => (
              <section
                key={i}
                className="grid lg:grid-cols-12 gap-5 lg:gap-8 border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)]"
              >
                {section.title && (
                  <h2 className="lg:col-span-4 lg:sticky lg:top-8 self-start text-[1.5rem] lg:text-[1.75rem] font-light tracking-[-0.02em] leading-tight">
                    {section.title}
                  </h2>
                )}
                <div className={`flex flex-col gap-5 max-w-[66ch] ${section.title ? "lg:col-span-8" : "lg:col-start-5 lg:col-span-8"}`}>
                  {section.blocks.map((block, j) => (
                    <p key={j} className="text-[1.0625rem] lg:text-[1.125rem] font-light leading-[1.7] text-foreground/85">
                      {renderInline(block)}
                    </p>
                  ))}
                  {section.title === "O resultado" && (
                    <a
                      href={whatsappUrl(
                        `Olá Fabian, vi o projeto ${project.name} (${project.client}) no seu site e gostaria de conversar sobre um projeto similar para minha empresa.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`press group mt-3 inline-flex items-center gap-2 self-start text-[0.9375rem] ${quietLink}`}
                    >
                      Quer um filme assim para a sua empresa?
                      <ArrowUpRight size={16} aria-hidden="true" className="opacity-70 group-hover:opacity-100 transition-opacity duration-200" />
                    </a>
                  )}
                </div>
              </section>
            ))}
          </article>
        )}

        {/* Os filmes, tocando aqui mesmo: nenhum link leva para fora do site. */}
        {showFilms ? (
          <section
            aria-labelledby="filmes"
            className={`border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)] ${
              singleFilm ? "grid lg:grid-cols-12 gap-8" : "flex flex-col gap-8 lg:gap-10"
            }`}
          >
            <div className={singleFilm ? "lg:col-span-7 flex flex-col justify-between gap-8" : "flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2"}>
              <h2 id="filmes" className="text-[1.5rem] lg:text-[1.75rem] font-light tracking-[-0.02em] leading-tight">
                {singleFilm ? "Assistir ao filme" : "Assistir aos filmes"}
              </h2>
              {singleFilm ? (
                <div className="flex flex-col gap-5 max-w-[44ch]">
                  <p className="text-[1.0625rem] font-light leading-[1.6] text-[var(--muted)]">
                    Interessado em uma produção no mesmo padrão para sua marca?
                  </p>
                  <a href={whatsappCase} target="_blank" rel="noopener noreferrer" className={`${goldButton} self-start`}>
                    Conversar no WhatsApp
                  </a>
                </div>
              ) : (
                <p className={meta}>
                  <span className="tabular-nums">{igUrls.length + ytIds.length}</span>{" "}
                  {igUrls.length > 0 ? `${itemNoun.toLowerCase()}${igUrls.length + ytIds.length > 1 ? "s" : ""} no Instagram` : "no YouTube"}
                </p>
              )}
            </div>

            {igUrls.length > 0 && (
              <div
                className={
                  singleFilm
                    ? "lg:col-span-5 w-full max-w-[420px] lg:max-w-none mx-auto lg:mx-0"
                    : `grid grid-cols-1 gap-x-6 gap-y-10 ${
                        igUrls.length === 2 ? "md:grid-cols-2" : igUrls.length === 3 ? "lg:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4"
                      }`
                }
              >
                {igUrls.map((url, idx) => {
                  const num = String(idx + 1).padStart(2, "0");
                  return (
                    <figure key={url} className="min-w-0">
                      <figcaption className={`${meta} flex items-center justify-between mb-3`}>
                        <span className="text-foreground/85">
                          {itemNoun} <span className="tabular-nums">{num}</span>
                        </span>
                        <span>Instagram</span>
                      </figcaption>
                      <div className="rounded-[3px] overflow-hidden bg-black">
                        <iframe
                          src={`${url.replace(/\/+$/, "")}/embed`}
                          title={`${project.client} — ${itemNoun} ${num}`}
                          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                          allowFullScreen
                          loading="lazy"
                          className="w-full block border-none"
                          style={{ aspectRatio: "560 / 925" }}
                        />
                      </div>
                    </figure>
                  );
                })}
              </div>
            )}

            {ytIds.length > 0 && (
              <div className={`grid grid-cols-1 gap-6 ${ytIds.length > 1 ? "lg:grid-cols-2" : ""}`}>
                {ytIds.map((id, idx) => (
                  <div key={id} className="w-full aspect-video rounded-[3px] overflow-hidden bg-black">
                    <iframe
                      src={`https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`}
                      title={`${project.client} — Filme ${idx + 1}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      loading="lazy"
                      className="w-full h-full border-none block"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {/* Próximo filme: a sessão continua. */}
        <Link
          href={`/projetos/${next.slug}`}
          className="press group border-t border-[var(--line)] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-6 py-10 lg:py-[clamp(32px,6vh,72px)] rounded-[2px]"
        >
          <span className="min-w-0">
            <span className={`${meta} inline-flex items-center gap-2`}>
              Próximo filme
              <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-[240ms] ease-[var(--ease-out-strong)] group-hover:translate-x-1" />
            </span>
            <span className="block mt-3 font-light tracking-[-0.03em] leading-[1] text-[clamp(2.25rem,6vw,5rem)]">{next.client}</span>
            <span className="block mt-3 text-[0.9375rem] text-[var(--muted)]">{next.deliverable}</span>
          </span>
          <span className="relative block w-full sm:w-[clamp(220px,28vw,420px)] aspect-video overflow-hidden rounded-[3px] bg-card shrink-0">
            <Image
              src={next.imgSrc}
              alt=""
              fill
              sizes="(max-width: 640px) 100vw, 420px"
              className="object-cover brightness-[0.72] group-hover:brightness-100 transition-[filter] duration-[240ms]"
            />
          </span>
        </Link>

        {/* Fechamento */}
        <section
          aria-label="Contato"
          className="border-t border-[var(--line)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 py-10 lg:py-[clamp(28px,5vh,56px)]"
        >
          <div>
            <h2 className="text-[1.5rem] lg:text-[clamp(1.5rem,2.2vw,2rem)] font-light tracking-[-0.02em] leading-tight">
              Pronto para{" "}
              <em className="font-display italic font-normal text-[1.12em] tracking-[-0.01em]">valorizar</em> a sua marca?
            </h2>
            <p className="mt-2 text-[0.9375rem] font-light text-[var(--muted)] max-w-[52ch]">
              Atendo poucas marcas por vez para cuidar de cada detalhe com autoria e equipe própria.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
            <a href={whatsappCase} target="_blank" rel="noopener noreferrer" className={goldButton}>
              Conversar no WhatsApp
            </a>
            {business.googleReviewUrl && (
              <a
                href={business.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[0.875rem] text-[var(--muted)] hover:text-foreground transition-colors duration-200"
              >
                Fez parte deste projeto? <span className="underline underline-offset-4">Avalie no Google</span>
              </a>
            )}
          </div>
        </section>
      </main>
    </SalaShell>
  );
}
