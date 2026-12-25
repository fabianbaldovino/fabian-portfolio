import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import SalaShell from "@/components/sala/SalaShell";
import { Breadcrumb, CtaBand, Em, PageTitle, bodyText, h2Class, h3Class, leadText, meta, quietLink } from "@/components/sala/ui";
import { business, whatsappUrl, LOCAL_PAGE_PATH, SCHEMA_IDS } from "@/lib/constants/business";
import { socials } from "@/lib/constants/socials";

export const metadata: Metadata = {
  title: "Fabian Baldovino | Diretor Audiovisual e Brand Filmmaker em Porto Alegre",
  description: "Conheça Fabian Baldovino, diretor audiovisual e brand filmmaker em Porto Alegre, RS, criador da metodologia O Código Brasil. Cinema e antropologia a serviço da verdade das marcas.",
  alternates: {
    canonical: "/sobre",
  },
  openGraph: {
    type: "website",
    url: "https://www.fabian.art.br/sobre",
    title: "Fabian Baldovino | Diretor Audiovisual e Brand Filmmaker em Porto Alegre",
    description: "Conheça Fabian Baldovino, diretor audiovisual e brand filmmaker em Porto Alegre, RS, criador da metodologia O Código Brasil. Cinema e antropologia a serviço da verdade das marcas.",
    siteName: "Fabian Baldovino",
    locale: "pt_BR",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Fabian Baldovino — Brand Filmmaker Porto Alegre",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fabian Baldovino | Diretor Audiovisual e Brand Filmmaker em Porto Alegre",
    description: "Conheça Fabian Baldovino, diretor audiovisual e brand filmmaker em Porto Alegre, RS, criador da metodologia O Código Brasil. Cinema e antropologia a serviço da verdade das marcas.",
    images: ["/og-image.jpg"],
  },
};

const SOBRE_URL = `${business.url}/sobre`;

// ProfilePage aponta para o mesmo Person do grafo global (lib/schema/site.ts).
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": `${SOBRE_URL}#page`,
      url: SOBRE_URL,
      name: "Fabian Baldovino | Diretor Audiovisual e Brand Filmmaker em Porto Alegre",
      inLanguage: "pt-BR",
      isPartOf: { "@id": SCHEMA_IDS.website },
      mainEntity: { "@id": SCHEMA_IDS.person },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: business.url },
        { "@type": "ListItem", position: 2, name: "Sobre", item: SOBRE_URL },
      ],
    },
  ],
};

const PRESS = [
  { src: "/marcas/RBS_TV.png", alt: "RBS TV" },
  { src: "/marcas/zero_hora.png", alt: "Zero Hora" },
  { src: "/marcas/correio_do_povo_novo.png", alt: "Correio do Povo" },
];

const EMPRESAS = [
  {
    titulo: "Para quem dirigi",
    desc: "Copelmi, Seival Sul Mineração, Quick House, Termolar, Wedy Nutrition e Ristorante Fontana, entre mais de 100 marcas e instituições desde 2011.",
    href: "/projetos",
    link: "Ver os projetos",
  },
  {
    titulo: "Setores",
    desc: "Indústria, mineração e energia, construção, bens de consumo, nutrição e gastronomia, em Porto Alegre, na Região Metropolitana, na Serra e no interior do RS.",
    href: LOCAL_PAGE_PATH,
    link: "Produtora de vídeo em Porto Alegre",
  },
  {
    titulo: "O que eu entrego",
    desc: "Vídeo institucional, brand film, documentário de marca e séries para o celular. Da pesquisa ao filme pronto, com direção minha em cada etapa e proposta por escrito antes de começar.",
    href: "/especialidades",
    link: "Ver os formatos",
  },
];

const FOTOS = [
  { src: "/FOTOS/educacao/cinema.jpg", alt: "Fabian Baldovino apresentando o projeto Curta nas Escolas", caption: "Curta nas Escolas — 8 curtas com 450 crianças" },
  { src: "/FOTOS/educacao/fabian_baldovino_CECE.jpg", alt: "Fabian Baldovino falando sobre o projeto de curtas nas escolas de Porto Alegre", caption: "1ª Mostra de Curtas na Câmara Municipal" },
  { src: "/FOTOS/educacao/educa_cinema.jpg", alt: "Oficina de cinema com alunos da rede pública de Porto Alegre", caption: "2011 · Educação pública em Porto Alegre" },
  { src: "/FOTOS/educacao/fabian_baldovino_CECE_2.jpg", alt: "Fabian Baldovino apresentando o projeto Curta nas Escolas na Cece da Câmara Municipal", caption: "Apresentação na Cece — Câmara Municipal (2011)" },
  { src: "/FOTOS/educacao/prefeitura_porto_alegre.jpg", alt: "Registro do projeto de curtas em escolas com a Prefeitura de Porto Alegre", caption: "Prefeitura de Porto Alegre — educação e cultura" },
];

const MARCOS = [
  { ano: "2011 · Origem", titulo: "Ciências Sociais e o primeiro documentário", desc: "O Aquartelamento da Democracia no Brasil — uma jornada de 1920 até os dias atuais, feito durante o curso de Ciências Sociais." },
  { ano: "2011 · Educação", titulo: "Curta nas Escolas", desc: "Como educador social na rede municipal: 8 curtas com 450 crianças na Escola Ana Íris do Amaral e a 1ª Mostra de Curtas na Câmara Municipal de Porto Alegre." },
  { ano: "2011 · UFRGS", titulo: "Palestra na Faculdade de Educação", desc: "Palestrante do curso de Especialização em Educação em Saúde Mental Coletiva — 2h na UFRGS." },
  { ano: "2011 · Ofício CECE", titulo: "Chamado da Câmara para debater", desc: "Convite oficial da Comissão de Educação, Cultura, Esporte e Juventude da Câmara Municipal para apresentar o projeto Curta nas Escolas." },
  { ano: "2011 · Imprensa", titulo: "Cobertura dos curtas", desc: "Jornal da Capital, Correio do Povo e Prefeitura de Porto Alegre noticiaram a mostra dos alunos das escolas municipais." },
  { ano: "Hoje", titulo: "+100 marcas e DRT nacional", desc: "Direção com equipe própria para +100 marcas e instituições, com DRT 0014530/RS — diretor de fotografia e produtor executivo." },
];

export default function SobrePage() {
  return (
    <SalaShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <main className="flex-1 flex flex-col">
        <Breadcrumb items={[{ label: "Início", href: "/" }, { label: "Sobre" }]} />

        {/* Assinatura: retrato pequeno ao lado do nome, como crédito de direção. */}
        <header className="flex flex-col sm:flex-row sm:items-end gap-6 sm:gap-8 lg:gap-10 pt-4 pb-12 lg:pb-[clamp(48px,8vh,96px)]">
          <figure className="sala-curtain relative w-[132px] sm:w-[160px] lg:w-[clamp(160px,12vw,200px)] aspect-[4/5] overflow-hidden rounded-[3px] bg-card shrink-0">
            <Image
              src="/FOTOS/fabian_baldovino_retrato_brand_filmmaker_porto_alegre_2026.webp"
              alt="Fabian Baldovino — Brand Filmmaker em Porto Alegre, RS"
              fill
              priority
              sizes="200px"
              className="object-cover"
              style={{ objectPosition: "50% 22%" }}
            />
          </figure>
          <div className="min-w-0">
            <PageTitle>
              Fabian <Em>Baldovino</Em>
            </PageTitle>
            <p className={`sala-late ${meta} mt-4`}>Brand filmmaker · +15 anos · +100 marcas · Porto Alegre, RS</p>
            {/* Cobertura da imprensa: veículos que noticiaram, não clientes */}
            <div className="sala-late flex flex-wrap items-center gap-x-6 gap-y-3 mt-5">
              <span className={meta}>Na imprensa</span>
              {PRESS.map((logo) => (
                <Image
                  key={logo.alt}
                  src={logo.src}
                  alt={`${logo.alt} — veículo que noticiou o trabalho de Fabian Baldovino`}
                  width={120}
                  height={32}
                  className="h-5 w-auto object-contain opacity-60 brightness-0 invert"
                />
              ))}
            </div>
          </div>
        </header>

        {/* Bio: a frase-tese acompanha a leitura à esquerda. */}
        <section aria-label="Quem dirige" className="grid lg:grid-cols-12 gap-8 border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)]">
          <blockquote className="order-last lg:order-none lg:col-span-4 lg:sticky lg:top-8 self-start font-display italic text-[1.5rem] lg:text-[clamp(1.5rem,1.9vw,2rem)] leading-[1.25] text-foreground/90 max-w-[28ch]">
            &ldquo;Quando você para de tentar convencer com argumentos lógicos e começa a se conectar com a vontade de pertencer, o preço deixa de ser uma barreira e a confiança toma o seu lugar.&rdquo;
          </blockquote>
          <div className="lg:col-span-8 flex flex-col gap-6 max-w-[64ch]">
            <p className={leadText}>
              Sou Fabian Baldovino, diretor audiovisual e filmmaker de marcas em Porto Alegre. Desde <strong className="font-normal text-foreground">2011</strong> dirijo, com equipe própria e parceiros de captação, filmes para <strong className="font-normal text-foreground">mais de 100 marcas e instituições</strong>. Passei pelos cursos de <strong className="font-normal text-foreground">Ciências Sociais, Filosofia e Pedagogia</strong> e comecei fazendo documentário e oficina de cinema em escolas públicas da rede municipal. Hoje uno técnica de cinema e antropologia do consumo em cada filme.
            </p>
            <p className={bodyText}>
              Escrevi o Manifesto <strong className="font-normal text-foreground">O Código Brasil</strong> para entender uma coisa simples: por que o brasileiro confia — ou não — em uma marca. A resposta é que a pessoa decide sentindo primeiro, e só depois raciocina.
            </p>
            <p className={bodyText}>
              Essa forma de ver as pessoas mudou o meu jeito de trabalhar. Cada cena é uma forma de conversar de verdade com quem vai assistir. Não quero fazer só um vídeo bonito: quero mostrar o valor real da sua marca e aproximar quem assiste dela.
            </p>
            <p className={`${meta} leading-relaxed`}>
              Direção de cena · Estratégia visual · Narrativa de marca · Porto Alegre · Neuromarketing
            </p>
            <ul className="flex flex-col sm:flex-row sm:flex-wrap gap-x-7 gap-y-3 text-[0.9375rem]">
              <li><Link href="/projetos" className={quietLink}>Ver Projetos</Link></li>
              <li>
                <Link href="https://ocodigobrasil.com.br" target="_blank" rel="noopener noreferrer" className={quietLink}>
                  O Código Brasil, manifesto de Fabian Baldovino
                </Link>
              </li>
              <li><Link href={LOCAL_PAGE_PATH} className={quietLink}>Produtora de vídeo em {business.city}</Link></li>
            </ul>
            {/* Perfis: rel="me" confirma ao Google que são da mesma pessoa */}
            <p className="text-[0.875rem] text-[var(--muted)]">
              <a href={socials.linkedin} target="_blank" rel="me noopener noreferrer" className="hover:text-foreground transition-colors duration-200">LinkedIn</a>
              {" · "}
              <a href={socials.instagram} target="_blank" rel="me noopener noreferrer" className="hover:text-foreground transition-colors duration-200">Instagram</a>
              {" · "}
              <a href={socials.youtube} target="_blank" rel="me noopener noreferrer" className="hover:text-foreground transition-colors duration-200">YouTube</a>
            </p>
          </div>
        </section>

        {/* Trabalho para empresas: o que o decisor quer ver primeiro */}
        <section aria-labelledby="empresas" className="border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)]">
          <h2 id="empresas" className={`${h2Class} mb-8 lg:mb-12`}>Filmes para empresas do Rio Grande do Sul</h2>
          <ul className="grid grid-cols-1 md:grid-cols-3 border-t border-[var(--line)] md:border-t-0">
            {EMPRESAS.map((item, i) => (
              <li
                key={item.titulo}
                className={`flex flex-col gap-3 py-6 md:py-0 border-b border-[var(--line)] md:border-b-0 md:px-8 md:first:pl-0 ${i > 0 ? "md:border-l" : ""}`}
              >
                <h3 className={h3Class}>{item.titulo}</h3>
                <p className="flex-1 text-[0.9375rem] font-light leading-relaxed text-[var(--muted)]">{item.desc}</p>
                <Link href={item.href} className={`self-start text-[0.9375rem] ${quietLink}`}>{item.link}</Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Trajetória: marcos verificados */}
        <section aria-labelledby="origem" className="border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)]">
          <div className="grid lg:grid-cols-12 gap-5 lg:gap-8 mb-8 lg:mb-12">
            <h2 id="origem" className={`lg:col-span-4 ${h2Class}`}>
              A origem do <Em>método</Em>
            </h2>
            <p className={`lg:col-span-8 max-w-[62ch] ${bodyText} text-[var(--muted)]`}>
              Antes das marcas, Ciências Sociais, documentário e cinema em escolas públicas. Foi ali que aprendi a ouvir antes de filmar.
            </p>
          </div>

          {/* Acervo original das oficinas de cinema em escolas (2011) */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4 mb-12 lg:mb-16">
            {FOTOS.map((foto, i) => (
              <figure key={foto.src} className={`m-0 min-w-0 ${i === 0 ? "col-span-2 lg:col-span-1" : ""}`}>
                <span className={`relative block ${i === 0 ? "aspect-video lg:aspect-[4/3]" : "aspect-[4/3]"} overflow-hidden rounded-[2px] bg-card`}>
                  <Image src={foto.src} alt={foto.alt} fill sizes="(max-width: 1024px) 50vw, 20vw" className="object-cover" />
                </span>
                <figcaption className="mt-2 text-[0.75rem] leading-snug text-[var(--muted)]">{foto.caption}</figcaption>
              </figure>
            ))}
          </div>

          <ol className="border-t border-[var(--line)]">
            {MARCOS.map((m) => (
              <li
                key={m.titulo}
                className="grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-8 py-5 lg:py-6 border-b border-[var(--line)]"
              >
                <span className={`${meta} lg:col-span-2 lg:pt-1.5`}>{m.ano}</span>
                <h3 className={`${h3Class} lg:col-span-4`}>{m.titulo}</h3>
                <p className="lg:col-span-6 text-[0.9375rem] font-light leading-relaxed text-[var(--muted)] max-w-[60ch]">{m.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <CtaBand
          title={<>Vamos conversar sobre a sua <Em>marca</Em>?</>}
          text="Atendo poucas marcas por vez para cuidar do seu filme de perto, do começo ao fim."
          href={whatsappUrl()}
        />
      </main>
    </SalaShell>
  );
}
