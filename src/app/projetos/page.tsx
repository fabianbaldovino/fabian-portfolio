import SalaShell from "@/components/sala/SalaShell";
import ProjectIndex from "@/components/sala/ProjectIndex";
import { portfolioProjects } from "@/lib/constants/portfolioProjects";
import { business, whatsappUrl } from "@/lib/constants/business";

export default function ProjetosPage() {
  const meta = "text-[0.6875rem] uppercase tracking-[0.14em] text-[var(--muted)]";

  return (
    <SalaShell>
      <main className="flex-1 flex flex-col pt-10 lg:pt-[clamp(20px,4.5vh,56px)]">
        <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 lg:gap-10 pb-8 lg:pb-[clamp(16px,3.4vh,40px)]">
          <h1 className="font-light text-foreground tracking-[-0.035em] leading-[0.98] text-[clamp(2.25rem,8.6vw,3.25rem)] lg:text-[clamp(2.75rem,min(4.6vw,8.4vh),5.5rem)]">
            <span className="sala-line block overflow-hidden pb-[0.1em] -mb-[0.1em] pr-[0.1em]">
              <span>
                Filmes que fizemos para{" "}
                <em className="font-display italic font-normal text-[1.1em] tracking-[-0.01em] leading-none">marcas</em>
              </span>
            </span>
            <span className="sala-line block overflow-hidden pb-[0.1em] -mb-[0.1em]">
              <span>do RS e do Brasil</span>
            </span>
          </h1>
          <p className={`sala-late ${meta} lg:pb-[0.6em] lg:text-right`}>
            <span className="tabular-nums">{portfolioProjects.length}</span> filmes · Direção de {business.name}
          </p>
        </header>

        <ProjectIndex projects={portfolioProjects} />

        <section
          aria-label="Contato"
          className="sala-late flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 py-8 lg:py-[clamp(16px,3.2vh,32px)]"
        >
          <p className="text-[1.5rem] lg:text-[clamp(1.375rem,2vw,1.875rem)] font-light tracking-[-0.02em] leading-tight">
            Quer ser o próximo?{" "}
            <em className="font-display italic font-normal text-[1.12em] tracking-[-0.01em]">Vamos criar juntos.</em>
          </p>
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Iniciar conversa no WhatsApp com Fabian Baldovino"
            className="press inline-flex items-center justify-center h-12 px-6 rounded-[3px] bg-brand-accent hover:bg-[#d3b06c] text-brand-dark text-[0.9375rem] font-medium shrink-0 self-start sm:self-auto"
          >
            Falar no WhatsApp
          </a>
        </section>
      </main>
    </SalaShell>
  );
}
