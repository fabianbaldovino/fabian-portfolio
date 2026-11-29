"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import SalaShell from "@/components/sala/SalaShell";
import { Breadcrumb, Em, PageTitle, bodyText, goldButton, h2Class, leadText, meta, quietLink } from "@/components/sala/ui";
import { whatsappUrl } from "@/lib/constants/business";

const etapas = [
  {
    titulo: "Imersão",
    desc: "Briefing focado na decisão que o filme precisa provocar no seu cliente — não no que a marca quer dizer.",
  },
  {
    titulo: "Narrativa",
    desc: "Roteiro, estrutura e referências visuais aprovadas antes de qualquer câmera ligar.",
  },
  {
    titulo: "Captação",
    desc: "Direção no set com equipe própria e parceiros de captação conforme o projeto.",
  },
  {
    titulo: "Pós-produção",
    desc: "Montagem, cor e som com padrão cinematográfico.",
  },
  {
    titulo: "Entrega",
    desc: "Arquivos finais prontos para cada canal — do site ao social — nos formatos definidos no briefing.",
  },
];

const estrutura = [
  "Câmera Cinema Line da Sony",
  "Drone 4K",
  "Equipe própria",
  "DRT 0014530/RS",
  "Porto Alegre + operações nacionais",
  "Atuação em Porto Alegre, Rio Grande do Sul e todo o Brasil",
  "Espanhol nativo",
];

export default function OCodigoBrasilPage() {
  const [formData, setFormData] = useState({ name: "", company: "", role: "" });

  const handleWhatsAppRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.company || !formData.role) return;

    const message = `Olá Fabian. Sou ${formData.name}, ${formData.role} da ${formData.company}. Gostaria de solicitar o meu acesso gratuito ao manifesto 'O Código Brasil'.`;
    window.open(whatsappUrl(message), "_blank");
  };

  const field =
    "w-full bg-transparent border-0 border-b border-[var(--line)] focus:border-foreground/60 rounded-none px-0 py-3 text-[1rem] font-light text-foreground placeholder:text-foreground/35 focus:outline-none transition-colors duration-200";

  return (
    <SalaShell>
      <main className="flex-1 flex flex-col">
        <Breadcrumb items={[{ label: "Início", href: "/" }, { label: "Método" }]} />

        {/* BLOCO 1 — MÉTODO: como operamos */}
        <section
          aria-label="Método de trabalho"
          className="flex flex-col lg:flex-row gap-10 lg:gap-[clamp(32px,4.5vw,88px)] pb-12 lg:pb-[clamp(48px,8vh,96px)]"
        >
          <div className="flex-1 min-w-0 flex flex-col gap-10">
            <header className="flex flex-col gap-6">
              <PageTitle>
                Do briefing à entrega, com <Em>equipe própria</Em>.
              </PageTitle>
              <p className={`sala-support ${leadText} max-w-[58ch]`}>
                Direção de Fabian Baldovino com equipe própria e parceiros de captação conforme o projeto — de Porto
                Alegre para o Rio Grande do Sul e todo o Brasil. Câmera{" "}
                <strong className="font-normal text-foreground">Cinema Line da Sony</strong> e{" "}
                <strong className="font-normal text-foreground">drone 4K</strong>.
              </p>
            </header>

            <ol className="sala-late border-t border-[var(--line)]">
              {etapas.map((etapa, i) => (
                <li
                  key={etapa.titulo}
                  className="grid grid-cols-[2.5rem_1fr] lg:grid-cols-[3rem_minmax(0,11rem)_1fr] gap-x-4 lg:gap-x-8 gap-y-1 py-4 lg:py-5 border-b border-[var(--line)]"
                >
                  <span className={`${meta} tabular-nums pt-1`}>0{i + 1}</span>
                  <h2 className="text-[1.125rem] lg:text-[1.25rem] font-normal tracking-[-0.01em] leading-snug">{etapa.titulo}</h2>
                  <p className="col-start-2 lg:col-start-3 text-[0.9375rem] font-light leading-relaxed text-[var(--muted)]">
                    {etapa.desc}
                  </p>
                </li>
              ))}
            </ol>

            <p className={`sala-late ${meta} leading-relaxed`}>
              <span className="text-foreground/85">Estrutura</span> · {estrutura.join(" · ")}
            </p>
          </div>

          {/* Foto de set: prova visual do método */}
          <figure className="sala-curtain relative w-full aspect-[4/3] sm:aspect-video lg:aspect-auto lg:w-[clamp(260px,23vw,380px)] lg:min-h-[calc(clamp(260px,23vw,380px)*1.42)] shrink-0 overflow-hidden rounded-[3px] bg-card">
            <Image
              src="/FOTOS/fabian_baldovino_parque_moinhos_de_vento_porto_alegre_rs.webp"
              alt="Fabian Baldovino na câmera cinema durante gravação — Porto Alegre, RS"
              fill
              priority
              className="object-cover object-[50%_30%]"
              sizes="(max-width: 1024px) 100vw, 380px"
            />
          </figure>
        </section>

        {/* BLOCO 2 — MANIFESTO O CÓDIGO BRASIL */}
        <section aria-label="Manifesto O Código Brasil" className="border-t border-[var(--line)] py-12 lg:py-[clamp(48px,8vh,96px)]">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8">
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-end gap-6 sm:gap-8 lg:gap-10 mb-10 lg:mb-12">
                <figure className="relative w-[132px] sm:w-[150px] lg:w-[clamp(150px,11vw,190px)] aspect-[794/1123] overflow-hidden rounded-[2px] bg-card shrink-0 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]">
                  <Image
                    src="/FOTOS/capa_manifesto_o_codigo_brasil_fabian_baldovino.png"
                    alt="Capa do Manifesto O Código Brasil — Fabian Baldovino"
                    fill
                    sizes="190px"
                    className="object-cover"
                  />
                </figure>
                <div className="min-w-0 flex flex-col gap-5">
                  <h2 className="font-light tracking-[-0.03em] leading-[1.05] text-balance text-[clamp(2rem,6.4vw,2.5rem)] lg:text-[clamp(2.25rem,2.9vw,3.25rem)]">
                    Como o brasileiro decide em quem <Em>confiar</Em>.
                  </h2>
                  <p className="font-display italic text-[1.25rem] lg:text-[1.5rem] leading-[1.35] text-foreground/90 max-w-[46ch]">
                    &ldquo;No Brasil, o melhor produto nem sempre vence. Vence a empresa em quem o cliente sente que pode confiar.&rdquo;
                  </p>
                </div>
              </div>
              <p className={bodyText}>
                Para quem compra no Brasil, existem dois lugares: a <strong className="font-normal text-foreground tracking-wide">RUA</strong> (o espaço impessoal, frio, a burocracia e a hostilidade) e a <strong className="font-normal text-foreground tracking-wide">CASA</strong> (o espaço quente, o afeto, a lealdade e a proteção).
              </p>
              <p className={bodyText}>
                O cliente não compra só o produto. Ele compra a segurança de estar em boas mãos. A empresa que consegue parecer casa, e não rua, deixa de ser comparada só pelo preço.
              </p>
              <p className={`${bodyText} text-foreground`}>
                É essa leitura que vem antes de cada roteiro meu: o que o seu cliente sente sobre o seu setor, e qual história a sua empresa pode contar com verdade para ganhar a confiança dele.
              </p>
            </div>

            {/* Pedido do manifesto */}
            <div className="lg:col-start-8 lg:col-span-5 flex flex-col lg:pt-2">
              <h3 className={h2Class}>Acesso ao Manifesto</h3>
              <p className="mt-3 text-[0.9375rem] font-light leading-relaxed text-[var(--muted)]">
                Clientes e parceiros de Fabian Baldovino têm acesso <strong className="font-normal text-foreground">gratuito</strong> a este manifesto. Preencha os dados abaixo para solicitar o arquivo direto pelo WhatsApp.
              </p>

              <form onSubmit={handleWhatsAppRedirect} className="flex flex-col gap-6 mt-8" noValidate>
                <div className="flex flex-col">
                  <label htmlFor="name" className={meta}>Seu Nome</label>
                  <input
                    type="text"
                    id="name"
                    required
                    autoComplete="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={field}
                    placeholder="Como devemos chamá-lo?"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex flex-col">
                    <label htmlFor="company" className={meta}>Sua Empresa</label>
                    <input
                      type="text"
                      id="company"
                      required
                      autoComplete="organization"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      className={field}
                      placeholder="Sua marca"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label htmlFor="role" className={meta}>Seu Cargo</label>
                    <input
                      type="text"
                      id="role"
                      required
                      autoComplete="organization-title"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className={field}
                      placeholder="CEO, Diretor, etc."
                    />
                  </div>
                </div>

                {/* Aviso de privacidade — LGPD */}
                <p className="text-[0.8125rem] font-light leading-relaxed text-[var(--muted)]">
                  Seus dados são usados exclusivamente para o envio do manifesto via WhatsApp e não são armazenados ou compartilhados com terceiros.{" "}
                  <Link href="/sobre" className={quietLink}>Saiba mais sobre Fabian Baldovino.</Link>
                </p>

                <button
                  type="submit"
                  className={`${goldButton} self-start cursor-pointer`}
                  aria-label="Solicitar manifesto O Código Brasil via WhatsApp"
                >
                  Solicitar pelo WhatsApp
                </button>
              </form>

              <p className="mt-8 pt-6 border-t border-[var(--line)] text-[0.8125rem] font-light leading-relaxed text-[var(--muted)]">
                Não é cliente ainda? Leia os artigos e adquira o manifesto completo em{" "}
                <a href="https://ocodigobrasil.com.br" target="_blank" rel="noopener noreferrer" className={`text-foreground ${quietLink}`}>
                  ocodigobrasil.com.br
                </a>
                .
              </p>
            </div>
          </div>
        </section>
      </main>
    </SalaShell>
  );
}
