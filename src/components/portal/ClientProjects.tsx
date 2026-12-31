"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import PortalShell, { RoundsMeter, StatusDot, goldButton, meta } from "./PortalShell";
import Split from "./Split";
import VideoThumb from "./VideoThumb";
import { Em } from "@/components/sala/ui";
import { useAuth } from "@/lib/portal/auth";
import { useClient, useProjectSummaries, useProjects } from "@/lib/portal/db";
import { type PortalProject, currentVersion, formatDate, projectStatus, roundsUsed, statusLabel } from "@/lib/portal/types";

export default function ClientProjects() {
  const router = useRouter();
  const state = useAuth();
  const uid = state.status === "in" ? state.user.uid : null;
  const client = useClient(uid);
  const { items: bases, error } = useProjects(uid, false);
  const projects = useProjectSummaries(bases);

  useEffect(() => {
    if (state.status === "out") router.replace("/cliente");
    if (state.status === "in" && (state.isAdmin || state.adminUnverified)) router.replace("/cliente/painel");
  }, [state, router]);

  if (state.status !== "in")
    return (
      <PortalShell>
        <Loading />
      </PortalShell>
    );

  const who = client ? `${client.contact} · ${client.company}` : (state.user.email ?? "");
  const message = error
    ? "Não foi possível carregar os projetos. Atualize a página."
    : client === null
      ? `Não encontramos um cadastro para ${state.user.email}. Saia e entre com o e-mail que você passou ao Fabian.`
      : client && projects && projects.length === 0
        ? "Ainda não há nenhum filme para revisar. Quando a primeira versão estiver pronta, ela aparece aqui e você recebe um aviso por e-mail."
        : null;

  if (message)
    return (
      <PortalShell who={who}>
        <Split>
          <h1 className="font-light tracking-[-0.03em] leading-[1.05] text-[2.25rem]">
            Seus <Em>projetos</Em>
          </h1>
          <p role="status" className="text-[1rem] leading-relaxed text-foreground/85">
            {message}
          </p>
        </Split>
      </PortalShell>
    );

  if (!client || !projects)
    return (
      <PortalShell who={who}>
        <Loading />
      </PortalShell>
    );

  // O mais recente na frente; em destaque, o primeiro que espera uma resposta do cliente.
  const recent = [...projects].sort((a, b) => currentVersion(b).uploadedAt.localeCompare(currentVersion(a).uploadedAt));
  const featured = recent.find((p) => projectStatus(p) === "aguardando") ?? recent[0];
  const others = recent.filter((p) => p !== featured);

  return (
    <PortalShell who={who}>
      <div
        className={`flex-1 flex flex-col justify-center tela:grid tela:min-h-0 tela:grid-rows-[minmax(0,1fr)] ${
          others.length ? "tela:grid-cols-[minmax(0,1fr)_minmax(22rem,28%)]" : "tela:grid-cols-[minmax(0,1fr)]"
        }`}
      >
        <Featured p={featured} />
        {others.length > 0 && (
          <section className="min-w-0 min-h-0 flex flex-col px-4 md:px-6 pt-4 pb-4 border-t tela:border-t-0 tela:border-l border-[var(--line)] tela:bg-[var(--panel)]">
            <h2 className="shrink-0 text-[1rem] font-medium mb-3">Outros projetos</h2>
            <ol className="flex flex-col tela:flex-1 tela:min-h-0 tela:rolagem border-t border-[var(--line)]">
              {others.map((p) => (
                <Row key={p.id} p={p} />
              ))}
            </ol>
          </section>
        )}
      </div>
    </PortalShell>
  );
}

function Featured({ p }: { p: PortalProject }) {
  const st = projectStatus(p);
  const v = currentVersion(p);
  return (
    <div className="relative min-w-0 min-h-0 flex flex-col">
      <h1 className="shrink-0 px-4 md:px-6 py-4 tela:absolute tela:inset-x-0 tela:top-0 tela:z-10 tela:pb-16 tela:bg-gradient-to-b tela:from-background/85 tela:to-transparent tela:pointer-events-none font-light tracking-[-0.02em] text-[1.75rem]">
        Seus <Em>projetos</Em>
      </h1>
      <ol aria-label="Em destaque" className="flex flex-col tela:flex-1 tela:min-h-0">
        <li className="flex flex-col tela:flex-1 tela:min-h-0">
          <Link href={`/cliente/projetos/${p.id}`} className="group flex flex-col tela:flex-1 tela:min-h-0 focus-visible:!-outline-offset-2">
            <VideoThumb videoId={v.youtubeId} whole className="aspect-video tela:aspect-auto tela:flex-1 tela:min-h-0" />
            <span className="shrink-0 flex flex-col tela:flex-row tela:items-center tela:justify-between gap-4 px-4 md:px-6 py-4">
              <span className="min-w-0 flex flex-col gap-2">
                <span className="block text-[1.75rem] font-light tracking-[-0.02em] leading-[1.15]">{p.title}</span>
                <span className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.875rem] text-[var(--muted)]">
                  <span className="flex items-center gap-2 text-foreground">
                    <StatusDot status={st} /> {statusLabel[st]}
                  </span>
                  <span>
                    {p.format} · V{v.n} enviada em {formatDate(v.uploadedAt)}
                  </span>
                  <span className="flex items-center gap-2.5">
                    <span className={meta}>Refações</span>
                    <RoundsMeter used={roundsUsed(p)} total={p.contractRounds} compact />
                  </span>
                </span>
              </span>
              <span className={`${goldButton} self-start tela:self-center group-hover:bg-[#d3b06c]`}>
                {st === "aguardando" ? "Assistir e revisar" : "Abrir o projeto"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </span>
          </Link>
        </li>
      </ol>
    </div>
  );
}

/* Com poucos projetos, os quadros dividem a altura toda; com muitos, a lista rola. */
function Row({ p }: { p: PortalProject }) {
  const st = projectStatus(p);
  const v = currentVersion(p);
  return (
    <li className="flex flex-col border-b border-[var(--line)] tela:flex-1 tela:min-h-56 tela:max-h-[26rem]">
      <Link href={`/cliente/projetos/${p.id}`} className="group flex flex-col gap-2 py-3 tela:flex-1 tela:min-h-0 focus-visible:!-outline-offset-2">
        <VideoThumb videoId={v.youtubeId} className="aspect-video tela:aspect-auto tela:flex-1 tela:min-h-0 rounded-[2px]" />
        <span className="shrink-0 flex flex-col gap-1">
          <span className="block text-[1rem] leading-snug group-hover:text-white transition-colors duration-200">{p.title}</span>
          <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="flex items-center gap-2 text-[0.8125rem] text-[var(--muted)]">
              <StatusDot status={st} /> {statusLabel[st]} · V{v.n}
            </span>
            <RoundsMeter used={roundsUsed(p)} total={p.contractRounds} compact />
          </span>
        </span>
      </Link>
    </li>
  );
}

function Loading() {
  return (
    <div className="flex-1 flex flex-col tela:flex-row gap-4 p-4 md:p-6" role="status" aria-label="Carregando os projetos">
      <div className="portal-skeleton aspect-video tela:aspect-auto tela:flex-1" />
      <div className="portal-skeleton h-48 tela:h-auto tela:w-[24rem]" />
    </div>
  );
}
