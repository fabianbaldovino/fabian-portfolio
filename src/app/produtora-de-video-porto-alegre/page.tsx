import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import SalaShell from "@/components/sala/SalaShell";
import { Breadcrumb, CtaBand, Em, FilmRows, PageTitle, Section, bodyText, goldButton, h3Class, leadText, meta, quietLink } from "@/components/sala/ui";
import { portfolioProjects } from "@/lib/constants/portfolioProjects";
import { especialidades } from "@/lib/constants/especialidades";
import {
  business,
  whatsappUrl,
  LOCAL_PAGE_URL,
  SCHEMA_IDS,
} from "@/lib/constants/business";

/* ══════════════════════════════════════════════════════════
   PÁGINA LOCAL PRINCIPAL
   Alvo: "produtora de vídeo porto alegre", "produção audiovisual
   porto alegre", "vídeo institucional porto alegre".
   É a página que sustenta o Perfil da Empresa no Google: o H1 e o
   title usam o termo literal; o texto liga o termo genérico ao
   diferencial (brand film / O Código Brasil).
   Regra: uma página forte por cidade. Não criar páginas por bairro
   com texto repetido (o Google trata como doorway page).
══════════════════════════════════════════════════════════ */

const TITLE = "Produtora de Vídeo em Porto Alegre | Fabian Baldovino";
const DESCRIPTION =
  "Produtora de vídeo e produção audiovisual em Porto Alegre, RS. Vídeo institucional, brand film, documentário de marca e vídeos para redes sociais para empresas gaúchas, desde 2011.";
const HERO_IMG = "/FOTOS/fabian_baldovino_casa_de_cultura_mario_quintana_porto_alegre_rs.webp";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "produtora de vídeo Porto Alegre",
    "produção audiovisual Porto Alegre",
    "vídeo institucional Porto Alegre",
    "produtora de vídeo RS",
    "brand film Porto Alegre",
    "vídeo para empresas Porto Alegre",
  ],
  alternates: { canonical: LOCAL_PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: LOCAL_PAGE_URL,
    type: "website",
    siteName: "Fabian Baldovino",
    locale: "pt_BR",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Fabian Baldovino — produtora de vídeo em Porto Alegre",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-image.jpg"],
  },
};

const servicos = especialidades.map((e) => ({
  name: e.name,
  text: e.tagline + ".",
  href: `/especialidades/${e.slug}`,
}));

const setores = [
  {
    title: "Indústria, mineração e energia",
    text: "Operações grandes que costumam ser mostradas com vídeos frios, cheios de máquinas e números. Aqui o filme mostra o peso real da operação para investidores, parceiros e a comunidade ao redor.",
    links: [
      { label: "Copelmi", href: "/projetos/copelmi" },
      { label: "Seival Sul (Candiota)", href: "/projetos/seival-sul-mineradora" },
      { label: "Vídeo para indústrias no RS", href: "/conteudo/video-institucional-para-industrias-rs" },
    ],
  },
  {
    title: "Construção e incorporadoras",
    text: "Quem constrói para clientes exigentes precisa transmitir precisão antes da primeira reunião. O filme mostra o raciocínio por trás da obra, não só o resultado.",
    links: [
      { label: "Quick House (Canoas)", href: "/projetos/quick-house" },
      { label: "Vídeo para construtoras", href: "/conteudo/video-para-construtoras-e-incorporadoras-porto-alegre" },
    ],
  },
  {
    title: "Marcas de consumo e varejo",
    text: "Produtos que disputam atenção no celular. Campanhas e séries verticais que prendem nos primeiros segundos e criam vínculo com a marca.",
    links: [
      { label: "Termolar", href: "/projetos/termolar" },
      { label: "Wedy Nutrition", href: "/projetos/wedy-nutrition" },
      { label: "Flex Full (Fábrica de Suplementos)", href: "/projetos/flex-full" },
    ],
  },
  {
    title: "Gastronomia e hospitalidade",
    text: "O cliente não escolhe só pelo prato, escolhe pelo clima do lugar. Filmes curtos para redes que mostram o ritual, não só a receita.",
    links: [{ label: "Ristorante Fontana", href: "/projetos/ristorante-fontana" }],
  },
  {
    title: "Empresas com história para contar",
    text: "Aniversário de 30, 50 anos, sucessão familiar, legado. O formato certo é o documentário de marca.",
    links: [
      { label: "Brand Documentary", href: "/especialidades/brand-documentary" },
      { label: "Vídeo comemorativo de empresa", href: "/conteudo/video-comemorativo-historia-da-empresa" },
    ],
  },
];

const etapas = [
  {
    title: "Conversa e briefing",
    text: "Eu entendo o que a empresa precisa provocar em quem assiste, onde o vídeo vai circular e qual é o prazo. Desse encontro sai o orçamento.",
  },
  {
    title: "Leitura do código",
    text: "Antes da câmera, a pesquisa. Com o método O Código Brasil, identifico o que o seu público sente sobre a sua categoria e qual história a marca pode contar com verdade.",
  },
  {
    title: "Roteiro e filmagem",
    text: "Roteiro aprovado, locações e equipe definidas. Gravo em Porto Alegre, na Região Metropolitana, na Serra, no interior do RS ou onde a história estiver.",
  },
  {
    title: "Montagem e entrega",
    text: "Montagem, cor, trilha e versões para cada canal: site, YouTube, apresentações comerciais, Reels e anúncios. Você recebe o filme pronto para publicar.",
  },
];

const faq = [
  {
    q: "Quanto custa um vídeo institucional em Porto Alegre?",
    a: "Depende de quantos dias de filmagem o projeto exige, do tamanho da equipe, de locações, elenco e do trabalho de pós-produção (montagem, cor, trilha e animações). Por isso cada orçamento é feito a partir do briefing. Mande pelo WhatsApp o objetivo do vídeo, onde ele vai ser usado e o prazo, e respondo com uma proposta.",
    link: {
      href: "/conteudo/quanto-custa-video-institucional-em-porto-alegre",
      label: "Veja o que define o preço de um vídeo institucional",
    },
  },
  {
    q: "Quanto tempo leva para produzir um vídeo?",
    a: "Varia com o formato. Peças curtas para redes sociais e teasers saem mais rápido; um brand film ou um documentário de marca passa por pesquisa, roteiro, pré-produção, filmagem e montagem. O cronograma com a data de cada etapa vem junto com o orçamento.",
  },
  {
    q: "Qual a diferença entre vídeo institucional e brand film?",
    a: "O vídeo institucional costuma listar o que a empresa faz: estrutura, números, diferenciais. O brand film conta por que a marca existe, com linguagem de cinema, e faz o público sentir isso. Os dois formatos são produzidos aqui; o que muda é o objetivo.",
    link: {
      href: "/conteudo/video-institucional-vs-brand-film-a-diferenca-real",
      label: "Leia a comparação completa",
    },
  },
  {
    q: "Vocês atendem empresas fora de Porto Alegre?",
    a: "Sim. A base é Porto Alegre, e atendo toda a Região Metropolitana, a Serra Gaúcha, o Litoral e o interior do Rio Grande do Sul. Projetos em outros estados também são atendidos, com deslocamento da equipe incluído no orçamento.",
  },
  {
    q: "Vocês fazem vídeos para Instagram, Reels e anúncios?",
    a: "Sim. Produzo campanhas para Meta Ads, teasers verticais e novelas verticais em episódios, pensadas para prender a atenção no celular desde o primeiro segundo.",
    link: { href: "/especialidades/novela-vertical", label: "Conheça a novela vertical" },
  },
  {
    q: "O que é O Código Brasil?",
    a: "É o método de leitura cultural criado por Fabian Baldovino. Ele parte de como o brasileiro decide, pela emoção e pelo pertencimento, e transforma isso em roteiro. É o que diferencia um filme que o público lembra de um vídeo que ele pula.",
    link: { href: "/o-codigo-brasil", label: "Conheça o método" },
  },
];

export default function ProdutoraDeVideoPortoAlegre() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${LOCAL_PAGE_URL}#page`,
        url: LOCAL_PAGE_URL,
        name: TITLE,
        description: DESCRIPTION,
        inLanguage: "pt-BR",
        about: { "@id": SCHEMA_IDS.business },
        isPartOf: { "@id": SCHEMA_IDS.website },
        primaryImageOfPage: `${business.url}${HERO_IMG}`,
      },
      {
        "@type": "FAQPage",
        "@id": `${LOCAL_PAGE_URL}#faq`,
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: business.url },
          {
            "@type": "ListItem",
            position: 2,
            name: "Produtora de Vídeo em Porto Alegre",
            item: LOCAL_PAGE_URL,
          },
        ],
      },
    ],
  };

  const ctaUrl = whatsappUrl(
    "Olá Fabian, encontrei seu site procurando uma produtora de vídeo em Porto Alegre e gostaria de um orçamento."
  );

  return (
    <SalaShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="flex-1 flex flex-col">
        <Breadcrumb items={[{ label: "Início", href: "/" }, { label: "Porto Alegre" }]} />

        {/* Abertura: o texto e um quadro de bastidor, da mesma altura. */}
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-[clamp(32px,4.5vw,88px)] pb-12 lg:pb-[clamp(48px,8vh,96px)]">
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-10">
            <header>
              <PageTitle>
                Produtora de Vídeo em <Em>Porto Alegre</Em>
              </PageTitle>
              <p className={`sala-late ${meta} mt-5`}>
                Produção audiovisual e brand filmmaking · RS · desde {business.foundingYear}
              </p>
            </header>
            <div className="sala-support flex flex-col gap-5 max-w-[60ch]">
              <p className={leadText}>
                Eu dirijo vídeo institucional, brand film, documentário de marca e vídeos para redes sociais para
                empresas de Porto Alegre e de todo o Rio Grande do Sul. A diferença está antes da câmera: cada roteiro
                nasce de uma leitura de como o seu cliente decide, para que o filme seja lembrado, e não pulado.
              </p>
              <p className="text-[0.9375rem] font-light leading-relaxed text-[var(--muted)]">
                Direção de Fabian Baldovino, brand filmmaker e criador do método{" "}
                <Link href="/o-codigo-brasil" className={`text-foreground ${quietLink}`}>
                  O Código Brasil
                </Link>
                .
              </p>
            </div>
            <div className="sala-support flex flex-wrap items-center gap-x-7 gap-y-4">
              <a href={ctaUrl} target="_blank" rel="noopener noreferrer" className={goldButton}>
                Pedir orçamento no WhatsApp
              </a>
              <a href="#cases" className={`text-[0.9375rem] ${quietLink}`}>
                Ver cases
              </a>
            </div>
          </div>

          <figure className="sala-curtain relative w-full aspect-[4/3] sm:aspect-video lg:aspect-auto lg:w-[clamp(260px,23vw,380px)] lg:min-h-[calc(clamp(260px,23vw,380px)*1.42)] shrink-0 overflow-hidden rounded-[3px] bg-card">
            <Image
              src={HERO_IMG}
              alt="Fabian Baldovino na Casa de Cultura Mario Quintana, Porto Alegre — produtora de vídeo e brand filmmaking"
              fill
              priority
              quality={85}
              sizes="(max-width: 1024px) 100vw, 380px"
              className="object-cover object-[50%_35%]"
            />
            <figcaption className={`absolute left-3 bottom-3 ${meta} text-foreground/90 bg-black/55 px-2 py-1 rounded-[2px]`}>
              {business.city}, {business.region}
            </figcaption>
          </figure>
        </div>

        {/* Serviços */}
        <Section
          wide
          title="Produtora audiovisual em Porto Alegre para empresas"
          intro="Cada formato resolve um problema diferente. A escolha depende de quem precisa ser convencido, de quanto tempo você tem para isso e de onde o vídeo vai circular."
        >
          <ul className="border-t border-[var(--line)]">
            {servicos.map((s) => (
              <li key={s.name} className="border-b border-[var(--line)]">
                <Link
                  href={s.href}
                  className="press group grid grid-cols-1 lg:grid-cols-12 gap-1 lg:gap-8 items-baseline py-5 lg:py-6 rounded-[2px]"
                >
                  <h3 className="lg:col-span-4 text-[1.375rem] lg:text-[1.75rem] font-light tracking-[-0.02em] leading-tight">
                    {s.name}
                  </h3>
                  <p className="lg:col-span-7 text-[0.9375rem] font-light leading-relaxed text-[var(--muted)] group-hover:text-foreground/85 transition-colors duration-[240ms]">
                    {s.text}
                  </p>
                  <span aria-hidden="true" className="hidden lg:block lg:col-span-1 text-right text-[var(--muted)] group-hover:text-foreground transition-[color,transform] duration-[240ms] group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        {/* Cases */}
        <Section
          wide
          id="cases"
          title="Cases"
          intro="Indústria, mineração, construção, nutrição e gastronomia. Alguns dos filmes que dirigi e o que cada um precisava resolver."
        >
          <FilmRows projects={portfolioProjects} showCity />
        </Section>

        {/* Para quem eu filmo: um bloco por setor, cada um ligado ao case que o comprova */}
        <Section
          wide
          title="Para quem eu filmo"
          intro="Cada setor tem um jeito próprio de ganhar confiança. O filme precisa falar a língua de quem decide naquele mercado."
        >
          <ul className="border-t border-[var(--line)]">
            {setores.map((s) => (
              <li key={s.title} className="grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-8 py-6 border-b border-[var(--line)]">
                <h3 className={`lg:col-span-4 ${h3Class}`}>{s.title}</h3>
                <p className="lg:col-span-5 text-[0.9375rem] font-light leading-relaxed text-foreground/80">{s.text}</p>
                <p className="lg:col-span-3 flex flex-wrap lg:flex-col gap-x-4 gap-y-1.5 text-[0.875rem]">
                  {s.links.map((l) => (
                    <Link key={l.href} href={l.href} className={`self-start ${quietLink}`}>
                      {l.label}
                    </Link>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        {/* Processo */}
        <Section wide title="Como funciona a produção">
          <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-x-8 gap-y-10 border-t border-[var(--line)] pt-8">
            {etapas.map((e, i) => (
              <li key={e.title} className="flex flex-col gap-3">
                <span className={`${meta} tabular-nums`}>{String(i + 1).padStart(2, "0")}</span>
                <h3 className={h3Class}>{e.title}</h3>
                <p className="text-[0.9375rem] font-light leading-relaxed text-[var(--muted)]">{e.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* Por que local */}
        <Section title={<>Por que uma produtora de vídeo de <Em>Porto Alegre</Em></>}>
          <p className={bodyText}>
            Uma marca gaúcha fala com um público que tem códigos próprios: o chimarrão oferecido na roda, a
            desconfiança com quem promete demais, o orgulho do que é feito aqui. Um filme que ignora isso pode ser
            tecnicamente perfeito e ainda assim soar como propaganda de outro lugar.
          </p>
          <p className={bodyText}>
            Produzir daqui também é prático. A equipe, os equipamentos e as locações estão perto, o que reduz custo
            de deslocamento e permite acompanhar a filmagem de perto. E quando a história pede outra paisagem, a
            Serra, o Pampa ou o Litoral estão a poucas horas.
          </p>
          <p className={bodyText}>
            Desde {business.foundingYear} eu dirijo filmes para marcas do Rio Grande do Sul e de outros estados. O
            trabalho combina linguagem de cinema com pesquisa de comportamento, para que o vídeo da sua empresa seja
            assistido até o fim e faça o cliente confiar antes mesmo da primeira reunião.
          </p>
        </Section>

        {/* Abrangência */}
        <Section
          title="Onde eu atendo"
          intro="Minha base é Porto Alegre, e eu vou até a sua empresa. Atendo todo o Rio Grande do Sul, e a equipe se desloca para onde a história estiver."
        >
          <dl className="border-t border-[var(--line)] text-[0.9375rem] font-light leading-relaxed">
            {[
              { k: "Porto Alegre", v: <>todos os bairros.</> },
              {
                k: "Região Metropolitana",
                v: (
                  <>
                    Canoas, Novo Hamburgo, São Leopoldo, Gravataí, Cachoeirinha e Viamão. Em Canoas, dirigi os filmes da{" "}
                    <Link href="/projetos/quick-house" className={quietLink}>Quick House</Link>.
                  </>
                ),
              },
              { k: "Serra Gaúcha", v: <>Caxias do Sul, Bento Gonçalves e Gramado.</> },
              {
                k: "Sul do estado",
                v: (
                  <>
                    Pelotas, Rio Grande e a região da Campanha. Em Candiota, filmei a operação da{" "}
                    <Link href="/projetos/seival-sul-mineradora" className={quietLink}>Seival Sul</Link>.
                  </>
                ),
              },
              { k: "Norte e interior", v: <>Passo Fundo e demais cidades do interior, com deslocamento no orçamento.</> },
              { k: "Litoral", v: <>sob consulta.</> },
            ].map((row) => (
              <div key={row.k} className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-1 sm:gap-6 py-4 border-b border-[var(--line)]">
                <dt className="text-foreground font-normal">{row.k}</dt>
                <dd className="text-foreground/80">{row.v}</dd>
              </div>
            ))}
          </dl>
        </Section>

        {/* FAQ */}
        <Section title="Perguntas frequentes">
          <div className="border-t border-[var(--line)]">
            {faq.map((f) => (
              <details key={f.q} className="group border-b border-[var(--line)]">
                <summary className="cursor-pointer list-none flex items-start justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                  <h3 className="text-[1.0625rem] lg:text-[1.125rem] font-normal leading-snug">{f.q}</h3>
                  <span
                    aria-hidden="true"
                    className="text-[var(--muted)] text-xl leading-none mt-0.5 transition-transform duration-[240ms] ease-[var(--ease-out-strong)] group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <div className="pb-6 -mt-1 flex flex-col gap-3 max-w-[62ch]">
                  <p className="text-[0.9375rem] font-light leading-relaxed text-foreground/80">{f.a}</p>
                  {f.link && (
                    <Link href={f.link.href} className={`self-start text-[0.9375rem] ${quietLink}`}>
                      {f.link.label}
                    </Link>
                  )}
                </div>
              </details>
            ))}
          </div>
        </Section>

        {/* Contato / NAP */}
        <CtaBand
          title={<>Vamos conversar sobre o seu <Em>filme</Em></>}
          href={ctaUrl}
          label="Pedir orçamento"
          text={
            <>
              <p>
                {business.name} · {business.city}, {business.region} ·{" "}
                <a href={whatsappUrl()} className="hover:text-foreground transition-colors duration-200">{business.phone}</a> ·{" "}
                <a href={`mailto:${business.email}`} className="hover:text-foreground transition-colors duration-200">{business.email}</a>
              </p>
              {(business.googleMapsUrl || business.googleReviewUrl) && (
                <p className="flex flex-wrap gap-x-5 gap-y-1 mt-2">
                  {business.googleMapsUrl && (
                    <a href={business.googleMapsUrl} target="_blank" rel="noopener noreferrer" className={quietLink}>
                      Ver no Google Maps
                    </a>
                  )}
                  {business.googleReviewUrl && (
                    <a href={business.googleReviewUrl} target="_blank" rel="noopener noreferrer" className={quietLink}>
                      Já trabalhou comigo? Avalie no Google
                    </a>
                  )}
                </p>
              )}
            </>
          }
        />
      </main>
    </SalaShell>
  );
}
