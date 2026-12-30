"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Minus, Plus } from "lucide-react";
import PortalShell, { RoundsMeter, StatusDot, field, goldButton, lineButton, meta } from "./PortalShell";
import { Em } from "@/components/sala/ui";
import { usePortalData, useSession } from "@/lib/portal/store";
import {
  type PortalClient,
  type PortalData,
  type PortalProject,
  currentVersion,
  formatDateTime,
  formatTime,
  parseYoutubeId,
  projectStatus,
  roundsUsed,
  statusLabelAdmin,
} from "@/lib/portal/types";

export default function AdminPanel() {
  const router = useRouter();
  const session = useSession();
  const { data, update } = usePortalData();
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [addingClient, setAddingClient] = useState(false);

  useEffect(() => {
    if (session === null || (session && session.role !== "admin")) router.replace("/cliente");
  }, [session, router]);

  if (!session || session.role !== "admin" || !data) return <PortalShell>{null}</PortalShell>;

  const project = data.projects.find((p) => p.id === (selected ?? data.projects[0]?.id));
  const pending = data.projects.filter((p) => projectStatus(p) === "em_refacao").length;

  return (
    <PortalShell who="Fabian · painel">
      <div className="py-8 lg:py-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={`${meta} mb-3`}>Painel</p>
          <h1 className="font-light tracking-[-0.03em] leading-[1.05] text-[clamp(2rem,6vw,2.5rem)] lg:text-[3rem]">
            Projetos em <Em>revisão</Em>
          </h1>
          <p className="mt-2 text-[0.9375rem] text-[var(--muted)]">
            {pending > 0 ? `${pending} ${pending === 1 ? "projeto com refação pedida" : "projetos com refação pedida"}` : "Nenhuma refação pendente"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={lineButton} onClick={() => setAddingClient(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Novo cliente
          </button>
          <button type="button" className={lineButton} onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Novo projeto
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 border-t border-[var(--line)] pb-12 flex-1">
        <ol className="lg:col-span-4 lg:border-r lg:border-[var(--line)] lg:pr-6">
          {data.projects.map((p) => {
            const st = projectStatus(p);
            const client = data.clients.find((c) => c.id === p.clientId);
            const active = p.id === project?.id;
            return (
              <li key={p.id} className="border-b border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setSelected(p.id)}
                  className={`w-full text-left py-4 pl-3 -ml-3 border-l-2 transition-colors duration-200 ${
                    active ? "border-brand-accent" : "border-transparent hover:border-foreground/20"
                  }`}
                >
                  <span className={`${meta} block`}>{client?.company}</span>
                  <span className="block mt-1 text-[1.0625rem]">{p.title}</span>
                  <span className="mt-2 flex items-center justify-between gap-3 text-[0.8125rem] text-[var(--muted)]">
                    <span className="flex items-center gap-2">
                      <StatusDot status={st} /> {statusLabelAdmin[st]} · V{currentVersion(p).n}
                    </span>
                    <span className="tabular-nums">
                      {roundsUsed(p)}/{p.contractRounds} refações
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <section className="lg:col-span-8 pt-6 lg:pt-8">{project && <ProjectDetail key={project.id} project={project} data={data} update={update} />}</section>
      </div>

      {addingClient && (
        <NewClient
          data={data}
          onCancel={() => setAddingClient(false)}
          onCreate={(c) => {
            update((d) => ({ ...d, clients: [...d.clients, c] }));
            setAddingClient(false);
            setCreating(true);
          }}
        />
      )}

      {creating && (
        <NewProject
          data={data}
          onCancel={() => setCreating(false)}
          onCreate={(p) => {
            update((d) => ({ ...d, projects: [p, ...d.projects] }));
            setSelected(p.id);
            setCreating(false);
          }}
        />
      )}
    </PortalShell>
  );
}

function ProjectDetail({
  project,
  data,
  update,
}: {
  project: PortalProject;
  data: PortalData;
  update: ReturnType<typeof usePortalData>["update"];
}) {
  const client = data.clients.find((c) => c.id === project.clientId)!;
  const latest = currentVersion(project);
  const st = projectStatus(project);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [drive, setDrive] = useState(project.finalDriveUrl ?? "");
  const [copied, setCopied] = useState(false);
  const linkId = parseYoutubeId(link);

  const edit = (fn: (p: PortalProject) => void) =>
    update((d) => {
      fn(d.projects.find((x) => x.id === project.id)!);
      return d;
    });

  /** Comentários que o cliente já enviou (versões com decisão). */
  const sent = [...project.versions].reverse().filter((v) => v.decision);
  const lastRequest = latest.decision?.type === "refacao" ? latest : null;

  const copyNotes = async () => {
    if (!lastRequest) return;
    const txt = [...lastRequest.comments]
      .sort((a, b) => a.t - b.t)
      .map((c, i) => `${i + 1}. [${formatTime(c.t)}] ${c.text}`)
      .join("\n");
    await navigator.clipboard.writeText(`${project.title} · V${lastRequest.n}\n${txt}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className={meta}>
            {client.company} · {client.contact}
          </p>
          <h2 className="mt-2 text-[1.75rem] lg:text-[2rem] font-light tracking-[-0.02em]">{project.title}</h2>
          <p className="mt-1 text-[0.9375rem] text-[var(--muted)] flex items-center gap-2">
            <StatusDot status={st} /> {statusLabelAdmin[st]} · {project.format}
          </p>
        </div>
        <div className="flex flex-col gap-2.5 items-start">
          <span className={meta}>Refações no contrato</span>
          <div className="flex items-center gap-4">
            <RoundsMeter used={roundsUsed(project)} total={project.contractRounds} compact />
            <div className="flex">
              <button
                type="button"
                aria-label="Menos uma refação no contrato"
                className="press h-8 w-8 grid place-items-center border border-[var(--line)] rounded-l-[3px] hover:border-foreground/40 disabled:opacity-40"
                disabled={project.contractRounds <= 0}
                onClick={() => edit((p) => (p.contractRounds = Math.max(0, p.contractRounds - 1)))}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mais uma refação no contrato"
                className="press h-8 w-8 grid place-items-center border border-l-0 border-[var(--line)] rounded-r-[3px] hover:border-foreground/40"
                onClick={() => edit((p) => (p.contractRounds += 1))}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* O que fazer agora */}
      {lastRequest && (
        <div className="border border-brand-accent/30 bg-brand-accent/[0.04] rounded-[3px] p-5 lg:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
            <h3 className="text-[1.125rem]">
              Refação pedida na V{lastRequest.n}
              {lastRequest.decision?.extra && <span className="text-red-300"> · rodada extra</span>}
            </h3>
            <span className="text-[0.8125rem] text-[var(--muted)]">
              {lastRequest.decision?.by} · {formatDateTime(lastRequest.decision!.at)}
            </span>
          </div>
          <ol className="flex flex-col">
            {[...lastRequest.comments]
              .sort((a, b) => a.t - b.t)
              .map((c, i) => (
                <li key={c.id} className="flex items-start gap-3 py-2.5 border-t border-[var(--line)]">
                  <input
                    type="checkbox"
                    checked={!!c.done}
                    onChange={() =>
                      edit((p) => {
                        const cm = p.versions.find((v) => v.n === lastRequest.n)!.comments.find((x) => x.id === c.id)!;
                        cm.done = !cm.done;
                      })
                    }
                    className="mt-1 accent-[#C5A059] h-4 w-4"
                    aria-label={`Marcar o comentário ${i + 1} como ajustado`}
                  />
                  <span className="shrink-0 text-[0.75rem] tabular-nums text-brand-accent mt-0.5">{formatTime(c.t)}</span>
                  <span className={`text-[0.9375rem] leading-[1.5] ${c.done ? "line-through text-[var(--muted)]" : "text-foreground/90"}`}>{c.text}</span>
                </li>
              ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={`${lineButton} h-9 px-4 text-[0.875rem]`} onClick={copyNotes}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copiado" : "Copiar lista com timecodes"}
            </button>
          </div>
        </div>
      )}

      {/* Publicar nova versão */}
      {st !== "aprovado" && (
        <div className="flex flex-col gap-3">
          <h3 className="text-[1.125rem]">Publicar a V{latest.n + (latest.decision ? 1 : 0)}</h3>
          {!latest.decision && (
            <p className="text-[0.875rem] text-[var(--muted)]">A V{latest.n} ainda está com o cliente. Publicar agora substitui a versão em revisão.</p>
          )}
          <div className="grid sm:grid-cols-[1fr_auto] gap-2">
            <input
              className={field}
              placeholder="Link do vídeo não listado no YouTube"
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
            <button
              type="button"
              className={goldButton}
              disabled={!linkId}
              onClick={() => {
                edit((p) => {
                  const last = currentVersion(p);
                  const entry = { n: last.decision ? last.n + 1 : last.n, youtubeId: linkId!, uploadedAt: new Date().toISOString(), note: note.trim() || undefined, comments: [] };
                  if (last.decision) p.versions.push(entry);
                  else p.versions[p.versions.length - 1] = { ...entry, comments: last.comments };
                });
                setLink("");
                setNote("");
              }}
            >
              Publicar
            </button>
          </div>
          {link && !linkId && <p className="text-[0.8125rem] text-red-300">Não reconheci esse link do YouTube.</p>}
          <textarea
            className={`${field} min-h-[72px]`}
            placeholder="Nota para o cliente (o que mudou nesta versão)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      )}

      {/* Entrega final */}
      <div className="flex flex-col gap-3">
        <h3 className="text-[1.125rem]">Arquivo final em alta</h3>
        <p className="text-[0.875rem] text-[var(--muted)]">Link do Google Drive. O botão de download aparece para o cliente depois da aprovação.</p>
        <div className="grid sm:grid-cols-[1fr_auto] gap-2">
          <input className={field} placeholder="https://drive.google.com/…" value={drive} onChange={(e) => setDrive(e.target.value)} />
          <button type="button" className={lineButton} onClick={() => edit((p) => (p.finalDriveUrl = drive.trim() || undefined))}>
            Salvar
          </button>
        </div>
      </div>

      {/* Histórico */}
      <div>
        <h3 className="text-[1.125rem] mb-3">Histórico</h3>
        <ol className="border-t border-[var(--line)]">
          {[...project.versions].reverse().map((v) => (
            <li key={v.n} className="py-3 border-b border-[var(--line)] flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[0.9375rem]">
              <span>
                V{v.n} <span className="text-[var(--muted)]">· publicada {formatDateTime(v.uploadedAt)}</span>
              </span>
              <span className="text-[0.875rem] text-[var(--muted)]">
                {v.decision
                  ? `${v.decision.type === "aprovado" ? "Aprovada" : `Refação pedida (${v.comments.length})`} por ${v.decision.by}, ${formatDateTime(v.decision.at)}`
                  : "Com o cliente"}
              </span>
            </li>
          ))}
        </ol>
        {sent.length === 0 && <p className="mt-3 text-[0.875rem] text-[var(--muted)]">O cliente ainda não enviou nada.</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/cliente/projetos/${project.id}`}
          className={`${lineButton} h-9 px-4 text-[0.875rem]`}
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" /> Ver como o cliente vê
        </Link>
      </div>
    </div>
  );
}

function NewProject({ data, onCancel, onCreate }: { data: PortalData; onCancel: () => void; onCreate: (p: PortalProject) => void }) {
  const [clientId, setClientId] = useState(data.clients[data.clients.length - 1]?.id ?? "");
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("");
  const [rounds, setRounds] = useState(2);
  const [link, setLink] = useState("");
  const id = parseYoutubeId(link);

  return (
    <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-5" onClick={onCancel}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="np-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !id) return;
          onCreate({
            id: `p-${Date.now().toString(36)}`,
            clientId,
            title: title.trim(),
            format: format.trim() || "Vídeo",
            contractRounds: rounds,
            versions: [{ n: 1, youtubeId: id, uploadedAt: new Date().toISOString(), comments: [] }],
          });
        }}
        className="w-full max-w-[480px] bg-[#111214] border border-[var(--line)] rounded-[4px] p-6 lg:p-7 flex flex-col gap-4"
      >
        <h2 id="np-title" className="text-[1.375rem] font-light">
          Novo projeto
        </h2>
        <label className="flex flex-col gap-2">
          <span className={meta}>Cliente</span>
          <select className={field} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {data.clients.map((c) => (
              <option key={c.id} value={c.id} className="bg-[#111214]">
                {c.company} · {c.contact}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>Título</span>
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Filme institucional" />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>Formato</span>
          <input className={field} value={format} onChange={(e) => setFormat(e.target.value)} placeholder="Ex.: Brand film, 90 s" />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>Refações no contrato</span>
          <input className={field} type="number" min={0} max={10} value={rounds} onChange={(e) => setRounds(Number(e.target.value))} />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>V1 (link não listado do YouTube)</span>
          <input className={field} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" />
        </label>
        <div className="mt-2 flex gap-2 justify-end">
          <button type="button" className={lineButton} onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className={goldButton} disabled={!title.trim() || !id}>
            Criar e publicar a V1
          </button>
        </div>
      </form>
    </div>
  );
}

function NewClient({ data, onCancel, onCreate }: { data: PortalData; onCancel: () => void; onCreate: (c: PortalClient) => void }) {
  const [company, setCompany] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const taken = data.clients.some((c) => c.email.toLowerCase() === email.trim().toLowerCase());
  const ok = company.trim() && contact.trim() && emailOk && !taken;

  return (
    <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-5" onClick={onCancel}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="nc-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          const base = company.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          onCreate({ id: `${base || "cliente"}-${Date.now().toString(36).slice(-4)}`, company: company.trim(), contact: contact.trim(), email: email.trim() });
        }}
        className="w-full max-w-[480px] bg-[#111214] border border-[var(--line)] rounded-[4px] p-6 lg:p-7 flex flex-col gap-4"
      >
        <h2 id="nc-title" className="text-[1.375rem] font-light">
          Novo cliente
        </h2>
        <label className="flex flex-col gap-2">
          <span className={meta}>Empresa</span>
          <input className={field} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Ex.: Copelmi" />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>Quem aprova</span>
          <input className={field} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Nome da pessoa" />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>E-mail de acesso</span>
          <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empresa.com.br" />
        </label>
        {taken && <p className="text-[0.8125rem] text-red-300">Já existe um cliente com esse e-mail.</p>}
        <p className="text-[0.8125rem] leading-relaxed text-[var(--muted)]">
          Na versão real, o cliente recebe um convite neste e-mail para criar a própria senha. No protótipo, ele já consegue entrar com o e-mail e qualquer senha.
        </p>
        <div className="mt-2 flex gap-2 justify-end">
          <button type="button" className={lineButton} onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className={goldButton} disabled={!ok}>
            Cadastrar e criar projeto
          </button>
        </div>
      </form>
    </div>
  );
}
