import { conteudos } from "@/lib/constants/conteudos";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { toSchemaDateTime } from "@/lib/schema/date";
import { business, whatsappUrl, LOCAL_PAGE_PATH, SCHEMA_IDS } from "@/lib/constants/business";
import SalaShell from "@/components/sala/SalaShell";
import { Breadcrumb, goldButton, meta, quietLink } from "@/components/sala/ui";

function renderFormattedText(text: string) {
  // Inclui [texto](/destino): sem isto os links dos artigos vazavam como
  // markdown cru na página e não geravam <a> nenhum para o rastreador.
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="font-normal text-foreground">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("[") && part.endsWith(")")) {
      const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (match) {
        const [, rotulo, destino] = match;
        const externo = /^https?:\/\//.test(destino);
        return externo ? (
          <a
            key={i}
            href={destino}
            target="_blank"
            rel="noopener noreferrer"
            className={`text-foreground ${quietLink}`}
          >
            {rotulo}
          </a>
        ) : (
          <Link
            key={i}
            href={destino}
            className={`text-foreground ${quietLink}`}
          >
            {rotulo}
          </Link>
        );
      }
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={i} className="font-display italic text-[1.08em] text-foreground">{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

export async function generateStaticParams() {
  return conteudos.map((c) => ({
    slug: c.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const conteudo = conteudos.find((c) => c.slug === slug);
  if (!conteudo) return {};

    return {
    title: `${conteudo.title} | Fabian Baldovino`,
    description: conteudo.excerpt,
    alternates: {
      canonical: `/conteudo/${slug}`,
    },
    openGraph: {
      title: conteudo.title,
      description: conteudo.excerpt,
      url: `https://www.fabian.art.br/conteudo/${slug}`,
      type: "article",
      publishedTime: conteudo.date,
      authors: ["Fabian Baldovino"],
      siteName: "Fabian Baldovino",
      locale: "pt_BR",
      images: [
        {
          url: conteudo.coverImage ? `https://www.fabian.art.br${conteudo.coverImage}` : `https://www.fabian.art.br/og-image.jpg`,
          width: 1200,
          height: 630,
          alt: conteudo.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: conteudo.title,
      description: conteudo.excerpt,
      images: [conteudo.coverImage ? `https://www.fabian.art.br${conteudo.coverImage}` : `https://www.fabian.art.br/og-image.jpg`],
    },
  };
}

export default async function ConteudoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const conteudo = conteudos.find((c) => c.slug === slug);

  if (!conteudo) {
    notFound();
  }

  // Schema Markup for SEO
    const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `https://www.fabian.art.br/conteudo/${slug}#article`,
      "headline": conteudo.title,
      "description": conteudo.excerpt,
      "image": conteudo.coverImage ? "https://www.fabian.art.br" + conteudo.coverImage : "https://www.fabian.art.br/og-image.jpg",
      "datePublished": toSchemaDateTime(conteudo.date),
      "dateModified": toSchemaDateTime(conteudo.updated ?? conteudo.date),
      // Mesmos @id do grafo global (lib/schema/site.ts): o autor do artigo é
      // a mesma entidade do Person e do Perfil da Empresa.
      "author": {
        "@id": SCHEMA_IDS.person,
        "name": business.name,
        "url": `${business.url}/sobre`
      },
      "publisher": {
        "@id": SCHEMA_IDS.business,
        "name": business.name
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": `https://www.fabian.art.br/conteudo/${slug}`
      }
    }
  ];

  if (conteudo.youtubeId) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "VideoObject",
      "name": conteudo.title,
      "description": conteudo.excerpt,
      "thumbnailUrl": `https://img.youtube.com/vi/${conteudo.youtubeId}/maxresdefault.jpg`,
      "uploadDate": toSchemaDateTime(conteudo.date),
      "embedUrl": `https://www.youtube.com/embed/${conteudo.youtubeId}`
    });
  }

  // Seções do artigo ("### ") para o sumário lateral; o id casa com o do <h2>.
  const secoes = conteudo.content
    .map((bloco, idx) => ({ bloco, idx }))
    .filter(({ bloco }) => bloco.startsWith("### "))
    .map(({ bloco, idx }) => ({
      id: `secao-${idx}`,
      titulo: bloco.slice(4).replace(/\*/g, ""),
    }));

  const whatsappArtigo = whatsappUrl("Olá Fabian, li o artigo no seu site e gostaria de conversar sobre um projeto.");
  const temSumario = secoes.length > 1;

  return (
    <SalaShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="flex-1 flex flex-col">
        <Breadcrumb items={[{ label: "Início", href: "/" }, { label: "Artigos", href: "/conteudo" }, { label: conteudo.title }]} />

        <header className="grid lg:grid-cols-12 gap-x-8 pt-4 pb-10 lg:pb-[clamp(40px,7vh,80px)]">
          <div className="lg:col-start-4 lg:col-span-9">
            <h1 className="sala-support font-light tracking-[-0.03em] leading-[1.05] text-balance text-[clamp(2rem,7.4vw,2.75rem)] lg:text-[clamp(2.5rem,min(3.8vw,7.4vh),4.25rem)] max-w-[22ch]">
              {conteudo.title}
            </h1>
            <p className={`sala-late ${meta} mt-6 leading-relaxed`}>
              <time dateTime={conteudo.date}>
                {new Date(conteudo.date + "T12:00:00").toLocaleDateString("pt-BR", { year: "numeric", month: "long", day: "numeric" })}
              </time>
              {conteudo.tags.length > 0 && <> · {conteudo.tags.join(" · ")}</>}
            </p>
          </div>
        </header>

        {conteudo.youtubeId && (
          <div className="sala-curtain relative w-full aspect-video rounded-[3px] overflow-hidden bg-black mb-12 lg:mb-[clamp(48px,8vh,96px)]">
            <iframe
              src={`https://www.youtube.com/embed/${conteudo.youtubeId}`}
              title={conteudo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full"
            ></iframe>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-x-8 gap-y-10 border-t border-[var(--line)] pt-10 lg:pt-14 pb-12 lg:pb-[clamp(48px,8vh,96px)]">
          {/* Sumário: acompanha a leitura na coluna da esquerda */}
          {temSumario && (
            <nav aria-label="Neste artigo" className="hidden lg:flex lg:col-span-3 flex-col gap-5 sticky top-8 self-start">
              <h2 className={meta}>Neste artigo</h2>
              <ol className="flex flex-col gap-3 border-l border-[var(--line)]">
                {secoes.map((secao) => (
                  <li key={secao.id}>
                    <a
                      href={`#${secao.id}`}
                      className="block -ml-px pl-4 border-l border-transparent hover:border-foreground text-[0.875rem] leading-snug text-[var(--muted)] hover:text-foreground transition-colors duration-200"
                    >
                      {secao.titulo}
                    </a>
                  </li>
                ))}
              </ol>
              <a href={whatsappArtigo} target="_blank" rel="noopener noreferrer" className={`${goldButton} self-start mt-2`}>
                Falar no WhatsApp
              </a>
            </nav>
          )}

          <div className="lg:col-start-4 lg:col-span-8 flex flex-col gap-10 min-w-0">
            <article className="text-[1.0625rem] lg:text-[1.1875rem] text-foreground/85 leading-[1.75] font-light max-w-[68ch]">
              {conteudo.content.map((paragraph, idx) => {
                if (paragraph.startsWith("### ")) {
                  return (
                    <h2
                      key={idx}
                      id={`secao-${idx}`}
                      className="text-[1.5rem] lg:text-[1.875rem] font-light tracking-[-0.02em] leading-tight text-foreground mt-14 first:mt-0 mb-5 scroll-mt-8"
                    >
                      {renderFormattedText(paragraph.replace("### ", ""))}
                    </h2>
                  );
                }
                if (paragraph.startsWith("> ")) {
                  return (
                    <blockquote key={idx} className="my-10 font-display italic text-[1.5rem] lg:text-[1.75rem] leading-[1.3] text-foreground">
                      {renderFormattedText(paragraph.replace("> ", ""))}
                    </blockquote>
                  );
                }
                if (paragraph.startsWith("- ")) {
                  return (
                    <p key={idx} className="mb-2 pl-5 relative">
                      <span aria-hidden="true" className="absolute left-0 text-[var(--muted)]">–</span>
                      {renderFormattedText(paragraph.slice(2))}
                    </p>
                  );
                }
                if (paragraph.startsWith("Fotografia:") || paragraph.startsWith("Trilha Sonora") || paragraph.startsWith("Motion Graphics:")) {
                  const [title, ...rest] = paragraph.split(":");
                  return (
                    <p key={idx} className="mb-6">
                      <strong className="font-normal text-foreground">{title}:</strong> {renderFormattedText(rest.join(":"))}
                    </p>
                  );
                }
                return <p key={idx} className="mb-6">{renderFormattedText(paragraph)}</p>;
              })}
            </article>

            {/* Player do Instagram, depois do texto (não cobre a leitura) */}
            {conteudo.instagramUrl && (
              <div className="w-full max-w-[400px] rounded-[3px] overflow-hidden bg-black">
                <iframe
                  src={`${conteudo.instagramUrl.replace(/\/$/, "")}/embed`}
                  title={conteudo.title}
                  loading="lazy"
                  className="w-full block border-none"
                  style={{ aspectRatio: "4 / 5" }}
                ></iframe>
              </div>
            )}
          </div>
        </div>

        {/* Autor e contato */}
        <section aria-label="Sobre o autor" className="border-t border-[var(--line)] grid lg:grid-cols-12 gap-x-8 gap-y-6 py-10 lg:py-[clamp(40px,7vh,80px)]">
          <div className="lg:col-span-3 flex items-center gap-4">
            <span className="relative block w-16 h-16 rounded-full overflow-hidden shrink-0 bg-card">
              <Image
                src="/FOTOS/fabian_baldovino_retrato_brand_filmmaker_porto_alegre_2026.webp"
                alt="Fabian Baldovino"
                fill
                sizes="64px"
                className="object-cover"
                style={{ objectPosition: "50% 22%" }}
              />
            </span>
            <h2 className="text-[1.25rem] font-light tracking-[-0.01em] leading-tight">Fabian Baldovino</h2>
          </div>
          <div className="lg:col-start-4 lg:col-span-9 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-[62ch]">
              <p className="text-[1rem] font-light leading-relaxed text-foreground/85">
                Brand filmmaker e autor de <em className="font-display italic text-[1.08em]">O Código Brasil</em>. Se o conteúdo gerou valor para você, considere estruturar a narrativa da sua própria empresa com uma produção de nível cinematográfico.
              </p>
              {/* Links internos de autoria: todo artigo aponta para /sobre e para a página local. */}
              <p className="mt-3 text-[0.9375rem] flex flex-wrap gap-x-5 gap-y-1">
                <Link href="/sobre" className={quietLink}>Conheça Fabian Baldovino</Link>
                <Link href={LOCAL_PAGE_PATH} className={quietLink}>Produtora de vídeo em {business.city}</Link>
              </p>
            </div>
            <a href={whatsappArtigo} target="_blank" rel="noopener noreferrer" className={`${goldButton} self-start lg:self-auto`}>
              Falar com Fabian via WhatsApp
            </a>
          </div>
        </section>
      </main>
    </SalaShell>
  );
}
