"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import PortalShell, { RoundsMeter, StatusDot, meta } from "./PortalShell";
import { Em } from "@/components/sala/ui";
import { useAuth } from "@/lib/portal/auth";
import { type ProjectDoc, useClient, useProjects, useProjectSummary } from "@/lib/portal/db";
import { currentVersion, formatDate, projectStatus, roundsUsed, statusLabel } from "@/lib/portal/types";

export default function ClientProjects() {
  const router = useRouter();
  const state = useAuth();
  const uid = state.status === "in" ? state.user.uid : null;
  const client = useClient(uid);
  const { items: projects, error } = useProjects(uid, false);

  useEffect(() => {
    if (state.status === "out") router.replace("/cliente");
    if (state.status === "in" && (state.isAdmin || state.adminUnverified)) router.replace("/cliente/painel");
  }, [state, router]);

  if (state.status !== "in") return <PortalShell>{null}</PortalShell>;

  return (
    <PortalShell who={client ? `${client.contact} · ${client.company}` : (state.user.email ?? "")}>
      <div className="py-10 lg:py-14">
        <p className={`${meta} mb-4`}>{client?.company ?? "Área do cliente"}</p>
        <h1 className="font-light tracking-[-0.03em] leading-[1.05] text-[clamp(2rem,6vw,2.75rem)] lg:text-[3.25rem]">
          Seus <Em>projetos</Em>
        </h1>
      </div>

      {error && <p className="mb-8 text-[0.9375rem] text-red-300">Não foi possível carregar os projetos. Atualize a página.</p>}
      {client === null && (
        <p role="status" className="border-t border-[var(--line)] py-8 text-[1rem] text-[var(--muted)] leading-relaxed max-w-[56ch]">
          Não encontramos um cadastro para {state.user.email}. Saia e entre com o e-mail que você passou ao Fabian.
        </p>
      )}
      {client && projects && projects.length === 0 && (
        <p className="border-t border-[var(--line)] py-8 mb-12 text-[1rem] text-[var(--muted)] leading-relaxed max-w-[56ch]">
          Ainda não há nenhum filme para revisar. Quando a primeira versão estiver pronta, ela aparece aqui e você recebe um aviso por e-mail.
        </p>
      )}
      {projects && projects.length > 0 && (
        <ol className="border-t border-[var(--line)] mb-12">
          {projects.map((p, i) => (
            <ProjectRow key={p.id} base={p} index={i} />
          ))}
        </ol>
      )}
    </PortalShell>
  );
}

function ProjectRow({ base, index }: { base: ProjectDoc & { id: string }; index: number }) {
  const p = useProjectSummary(base);
  if (!p) return null;
  const st = projectStatus(p);
  const v = currentVersion(p);
  return (
    <li className="border-b border-[var(--line)]">
      <Link
        href={`/cliente/projetos/${p.id}`}
        className="group grid grid-cols-[2.5rem_1fr_auto] lg:grid-cols-[3rem_1.6fr_1fr_1fr_auto] items-center gap-x-4 gap-y-2 py-6 lg:py-7"
      >
        <span className="text-[0.875rem] tabular-nums text-[var(--muted)]">{String(index + 1).padStart(2, "0")}</span>
        <span>
          <span className="block text-[1.25rem] lg:text-[1.5rem] font-light tracking-[-0.015em] group-hover:text-white transition-colors duration-200">
            {p.title}
          </span>
          <span className="block text-[0.875rem] text-[var(--muted)] mt-1">
            {p.format} · V{v.n} enviada em {formatDate(v.uploadedAt)}
          </span>
        </span>
        <span className="col-start-2 lg:col-start-auto flex items-center gap-2 text-[0.875rem]">
          <StatusDot status={st} />
          {statusLabel[st]}
        </span>
        <span className="col-start-2 lg:col-start-auto">
          <span className={`${meta} block mb-1.5 lg:hidden`}>Refações</span>
          <RoundsMeter used={roundsUsed(p)} total={p.contractRounds} compact />
        </span>
        <ArrowRight
          aria-hidden="true"
          className="row-start-1 col-start-3 lg:row-start-auto lg:col-start-auto h-5 w-5 text-[var(--muted)] group-hover:text-brand-accent group-hover:translate-x-0.5 transition-[color,transform] duration-200"
        />
      </Link>
    </li>
  );
}
