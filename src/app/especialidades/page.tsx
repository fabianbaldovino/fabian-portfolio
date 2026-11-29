import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import SalaShell from "@/components/sala/SalaShell";
import { Breadcrumb, CtaBand, Em, PageTitle, bodyText, meta, quietLink } from "@/components/sala/ui";
import { especialidades } from "@/lib/constants/especialidades";
import { LOCAL_PAGE_PATH, whatsappUrl } from "@/lib/constants/business";

export const metadata: Metadata = {
  title: "Especialidades — Vídeo Institucional, Brand Film e Novela Vertical | Fabian Baldovino",
  description:
    "Vídeo institucional, brand film, brand documentary, teaser cinematográfico e novela vertical. Cinco formatos audiovisuais para empresas, por Fabian Baldovino em Porto Alegre, RS.",
  alternates: {
    canonical: "https://www.fabian.art.br/especialidades",
  },
  openGraph: {
    title: "Especialidades | Fabian Baldovino",
    description:
      "Vídeo institucional, brand film, brand documentary, teaser cinematográfico e novela vertical. Cinco formatos audiovisuais para empresas.",
    url: "https://www.fabian.art.br/especialidades",
    type: "website",
    siteName: "Fabian Baldovino",
    locale: "pt_BR",
  },
};

export default function EspecialidadesHub() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": "https://www.fabian.art.br/especialidades#page",
        name: "Especialidades",
        description:
          "Formatos de narrativa audiovisual para marcas: brand film, brand documentary, teaser cinematográfico e novela vertical.",
        url: "https://www.fabian.art.br/especialidades",
      },
      {
        "@type": "ItemList",
        itemListElement: especialidades.map((e, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: e.name,
          item: `https://www.fabian.art.br/especialidades/${e.slug}`,
        })),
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
        ],
      },
    ],
  };

  return (
    <SalaShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="flex-1 flex flex-col">
        <Breadcrumb items={[{ label: "Início", href: "/" }, { label: "Especialidades" }]} />

        <header className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start pt-4 pb-12 lg:pb-[clamp(40px,7vh,80px)]">
          <PageTitle className="lg:col-span-6">
            Que tipo de filme sua empresa <Em>precisa</Em>?
          </PageTitle>
          <div className="sala-support lg:col-start-8 lg:col-span-5 lg:pt-3 flex flex-col gap-4">
            <p className={bodyText}>
              São formatos diferentes, cada um para um objetivo: apresentar a empresa, contar sua história, vender
              com emoção ou falar com quem está no celular. A escolha depende de quem precisa ser convencido, de
              quanto tempo você tem para isso e de onde o filme vai ser visto.
            </p>
            <p className="text-[0.9375rem] font-light text-[var(--muted)]">
              Todos os formatos são produzidos a partir de Porto Alegre.{" "}
              <Link href={LOCAL_PAGE_PATH} className={`text-foreground ${quietLink}`}>
                Conheça a produtora de vídeo em Porto Alegre
              </Link>
              .
            </p>
          </div>
        </header>

        <ul className="sala-late border-t border-[var(--line)]">
          {especialidades.map((item) => (
            <li key={item.slug} className="border-b border-[var(--line)]">
              <Link
                href={`/especialidades/${item.slug}`}
                className="press group grid grid-cols-[72px_1fr] sm:grid-cols-[96px_1fr] lg:grid-cols-12 gap-x-5 lg:gap-x-8 gap-y-2 items-center py-5 lg:py-6 rounded-[2px]"
              >
                <span className="row-span-3 lg:row-span-1 lg:col-span-1 relative block w-full aspect-[3/4] overflow-hidden rounded-[2px] bg-card">
                  <Image
                    src={item.imgSrc}
                    alt={`${item.name} — ${item.tagline}`}
                    fill
                    sizes="96px"
                    className="object-cover brightness-[0.8] group-hover:brightness-100 transition-[filter] duration-[240ms]"
                  />
                </span>
                <h2 className="lg:col-span-4 text-[1.5rem] lg:text-[clamp(1.75rem,2.4vw,2.5rem)] font-light tracking-[-0.025em] leading-[1.05]">
                  {item.name}
                </h2>
                <span className="lg:col-span-7 flex flex-col gap-2">
                  <span className={meta}>{item.tagline}</span>
                  <span className="text-[0.9375rem] font-light leading-relaxed text-[var(--muted)] group-hover:text-foreground/85 transition-colors duration-[240ms] line-clamp-3 lg:line-clamp-none max-w-[70ch]">
                    {item.intro}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <CtaBand
          title={<>Não sabe qual formato é o <Em>seu</Em>?</>}
          text="Conte o que a sua empresa precisa provocar em quem assiste. Eu indico o formato e mando a proposta por escrito."
          href={whatsappUrl("Olá Fabian, vi as especialidades no seu site e gostaria de ajuda para escolher o formato certo para minha empresa.")}
        />
      </main>
    </SalaShell>
  );
}
