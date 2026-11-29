import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import SalaShell from "@/components/sala/SalaShell";
import { Breadcrumb, CtaBand, FilmRows, PageTitle, Section, bodyText, goldButton, h2Class, leadText, meta, quietLink } from "@/components/sala/ui";
import { especialidades } from "@/lib/constants/especialidades";
import { portfolioProjects } from "@/lib/constants/portfolioProjects";
import { whatsappUrl, LOCAL_PAGE_PATH, SCHEMA_IDS } from "@/lib/constants/business";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Renderiza **negrito**, *itálico* e [texto](/link) dentro de um parágrafo. */
function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      return (
        <Link
          key={i}
          href={link[2]}
          className={`text-foreground ${quietLink}`}
        >
          {link[1]}
        </Link>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-normal text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={i} className="italic text-foreground/95">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export async function generateStaticParams() {
  return especialidades.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const esp = especialidades.find((e) => e.slug === slug);

  if (!esp) {
    return { title: "Especialidade não encontrada | Fabian Baldovino" };
  }

  return {
    title: esp.metaTitle,
    description: esp.metaDescription,
    keywords: esp.keywords,
    alternates: {
      canonical: `https://www.fabian.art.br/especialidades/${esp.slug}`,
    },
    openGraph: {
      title: esp.metaTitle,
      description: esp.metaDescription,
      url: `https://www.fabian.art.br/especialidades/${esp.slug}`,
      type: "website",
      siteName: "Fabian Baldovino",
      locale: "pt_BR",
      images: [
        {
          url: `https://www.fabian.art.br${esp.imgSrc}`,
          width: 1200,
          height: 630,
          alt: `${esp.name} — ${esp.tagline}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: esp.metaTitle,
      description: esp.metaDescription,
      images: [`https://www.fabian.art.br${esp.imgSrc}`],
    },
  };
}

export default async function EspecialidadePage({ params }: PageProps) {
  const { slug } = await params;
  const esp = especialidades.find((e) => e.slug === slug);

  if (!esp) {
    notFound();
  }

  const cases = esp.relatedCases
    .map((s) => portfolioProjects.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const url = `https://www.fabian.art.br/especialidades/${esp.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        serviceType: esp.name,
        name: esp.metaTitle,
        description: esp.metaDescription,
        url,
        image: `https://www.fabian.art.br${esp.imgSrc}`,
        provider: { "@id": SCHEMA_IDS.business },
        areaServed: [
          { "@type": "City", name: "Porto Alegre" },
          { "@type": "State", name: "Rio Grande do Sul" },
          { "@type": "Country", name: "Brasil" },
        ],
        keywords: esp.keywords.join(", "),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Início",
            item: "https://www.fabian.art.br",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Especialidades",
            item: "https://www.fabian.art.br/especialidades",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: esp.name,
            item: url,
          },
        ],
      },
    ],
  };

  const whatsappEsp = whatsappUrl(
    `Olá Fabian, vi a página de ${esp.name} no seu site e gostaria de conversar sobre um projeto para minha marca.`
  );

  // O corpo vira seções de leitura: título à esquerda, texto à direita.
  const blocos = esp.content.reduce<{ title: string; blocks: string[] }[]>((acc, block) => {
    if (block.startsWith("### ")) acc.push({ title: block.slice(4), blocks: [] });
    else if (acc.length === 0) acc.push({ title: "", blocks: [block] });
    else acc[acc.length - 1].blocks.push(block);
    return acc;
  }, []);

  return (
    <SalaShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="flex-1 flex flex-col">
        <Breadcrumb
          items={[
            { label: "Início", href: "/" },
            { label: "Especialidades", href: "/especialidades" },
            { label: esp.name },
          ]}
        />

        <div className="flex flex-col lg:flex-row gap-10 lg:gap-[clamp(32px,4.5vw,88px)] pb-12 lg:pb-[clamp(48px,8vh,96px)]">
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-10">
            <header>
              <PageTitle>{esp.name}</PageTitle>
              <p className={`sala-late ${meta} mt-5`}>{esp.tagline}</p>
            </header>
            <div className="sala-support flex flex-col gap-5 max-w-[60ch]">
              <p className={leadText}>{esp.intro}</p>
              <p className="text-[0.9375rem] font-light leading-relaxed text-[var(--muted)]">
                Atendimento:{" "}
                <Link href={LOCAL_PAGE_PATH} className={`text-foreground ${quietLink}`}>
                  produtora de vídeo em Porto Alegre
                </Link>
                , com projetos em todo o Rio Grande do Sul e no Brasil.
              </p>
            </div>
            <div className="sala-support flex flex-col gap-3">
              <p className="text-[0.875rem] text-[var(--muted)]">Quer avaliar se esse é o formato certo para sua marca?</p>
              <a href={whatsappEsp} target="_blank" rel="noopener noreferrer" className={`${goldButton} self-start`}>
                Conversar no WhatsApp
              </a>
            </div>
          </div>

          <figure className="sala-curtain relative w-full aspect-[4/3] sm:aspect-video lg:aspect-auto lg:w-[clamp(260px,23vw,380px)] lg:min-h-[calc(clamp(260px,23vw,380px)*1.42)] shrink-0 overflow-hidden rounded-[3px] bg-card">
            <Image
              src={esp.imgSrc}
              alt={`${esp.name} — ${esp.tagline}. Fabian Baldovino, brand filmmaker em Porto Alegre.`}
              fill
              priority
              quality={85}
              sizes="(max-width: 1024px) 100vw, 380px"
              className="object-cover object-[50%_35%]"
            />
          </figure>
        </div>

        {/* Corpo */}
        <article>
          {blocos.map((b, i) => (
            <section
              key={i}
              className="grid lg:grid-cols-12 gap-5 lg:gap-8 border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)]"
            >
              {b.title ? (
                <h2 className={`lg:col-span-4 lg:sticky lg:top-8 self-start ${h2Class}`}>{b.title}</h2>
              ) : null}
              <div className={`flex flex-col gap-5 max-w-[66ch] ${b.title ? "lg:col-span-8" : "lg:col-start-5 lg:col-span-8"}`}>
                {b.blocks.map((block, j) =>
                  block.startsWith("- ") ? (
                    <p key={j} className={`${bodyText} pl-5 relative`}>
                      <span aria-hidden="true" className="absolute left-0 text-[var(--muted)]">–</span>
                      {renderInline(block.slice(2))}
                    </p>
                  ) : (
                    <p key={j} className={bodyText}>
                      {renderInline(block)}
                    </p>
                  )
                )}
              </div>
            </section>
          ))}
        </article>

        {/* Cases que comprovam */}
        {cases.length > 0 && (
          <Section wide title="Cases nesse formato">
            <FilmRows projects={cases} />
          </Section>
        )}

        <CtaBand
          title="Quer avaliar se esse é o formato certo para sua marca?"
          text="Atendo poucas marcas por vez para cuidar de cada detalhe com autoria e equipe própria."
          href={whatsappEsp}
          label="Conversar no WhatsApp"
        />
      </main>
    </SalaShell>
  );
}
