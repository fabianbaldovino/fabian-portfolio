"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import PortalShell, { RoundsMeter, StatusDot, meta } from "./PortalShell";
import { Em } from "@/components/sala/ui";
import { usePortalData, useSession } from "@/lib/portal/store";
import { currentVersion, formatDate, projectStatus, roundsUsed, statusLabel } from "@/lib/portal/types";

export default function ClientProjects() {
  const router = useRouter();
  const session = useSession();
  const { data } = usePortalData();

  useEffect(() => {
    if (session === null) router.replace("/cliente");
  }, [session, router]);

  if (!session || !data) return <PortalShell>{null}</PortalShell>;
  const clientId = session.role === "cliente" ? session.clientId : "quick-house";
  const client = data.clients.find((c) => c.id === clientId);
  const projects = data.projects.filter((p) => p.clientId === clientId);

  return (
    <PortalShell who={client ? `${client.contact} · ${client.company}` : undefined}>
      <div className="py-10 lg:py-14">
        <p className={`${meta} mb-4`}>{client?.company}</p>
        <h1 className="font-light tracking-[-0.03em] leading-[1.05] text-[clamp(2rem,6vw,2.75rem)] lg:text-[3.25rem]">
          Seus <Em>projetos</Em>
        </h1>
      </div>

      <ol className="border-t border-[var(--line)] mb-12">
        {projects.map((p, i) => {
          const st = projectStatus(p);
          const v = currentVersion(p);
          return (
            <li key={p.id} className="border-b border-[var(--line)]">
              <Link
                href={`/cliente/projetos/${p.id}`}
                className="group grid grid-cols-[2.5rem_1fr_auto] lg:grid-cols-[3rem_1.6fr_1fr_1fr_auto] items-center gap-x-4 gap-y-2 py-6 lg:py-7"
              >
                <span className="text-[0.875rem] tabular-nums text-[var(--muted)]">{String(i + 1).padStart(2, "0")}</span>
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
        })}
      </ol>
    </PortalShell>
  );
}
