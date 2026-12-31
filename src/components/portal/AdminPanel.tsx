"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { sendEmailVerification } from "firebase/auth";
import { Check, Copy, ExternalLink, Minus, Plus } from "lucide-react";
import PortalShell, { RoundsMeter, StatusDot, field, goldButton, lineButton, meta } from "./PortalShell";
import { Em } from "@/components/sala/ui";
import { useEscape } from "./useEscape";
import { useAuth } from "@/lib/portal/auth";
import { ADMIN_EMAIL, auth } from "@/lib/portal/firebase";
import {
  createProject,
  inviteClient,
  publishVersion,
  resendInvite,
  setCommentDone,
  type ProjectDoc,
  updateProject,
  useClients,
  useProject,
  useProjects,
  useProjectSummary,
} from "@/lib/portal/db";
import {
  type PortalClient,
  type PortalProject,
  currentVersion,
  formatDateTime,
  formatTime,
  httpsUrl,
  isExtraRound,
  parseYoutubeId,
  projectStatus,
  roundsUsed,
  statusLabelAdmin,
} from "@/lib/portal/types";

export default function AdminPanel() {
  const router = useRouter();
  const state = useAuth();
  const isAdmin = state.status === "in" && state.isAdmin;
  const { items: projects, error: projectsError } = useProjects(null, isAdmin);
  const { items: clients, error: clientsError } = useClients(isAdmin);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [addingClient, setAddingClient] = useState(false);
  const [lastClient, setLastClient] = useState<string | null>(null);

  useEffect(() => {
    if (state.status === "out") router.replace("/cliente");
    if (state.status === "in" && !state.isAdmin && !state.adminUnverified) router.replace("/cliente/projetos");
  }, [state, router]);

  if (state.status === "in" && state.adminUnverified) return <VerifyGate />;
  if (projectsError || clientsError)
    return (
      <PortalShell who="Fabian · painel">
        <p role="alert" className="py-16 text-[1rem] text-red-300">
          Não foi possível carregar o painel. Atualize a página; se continuar, saia e entre de novo.
        </p>
      </PortalShell>
    );
  if (!isAdmin || !projects || !clients) return <PortalShell who={isAdmin ? "Fabian · painel" : undefined}>{null}</PortalShell>;
  const ids = projects.map((p) => p.id);

  const current = selected && ids.includes(selected) ? selected : ids[0] ?? null;

  return (
    <PortalShell who="Fabian · painel">
      <div className="py-8 lg:py-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={`${meta} mb-3`}>Painel</p>
          <h1 className="font-light tracking-[-0.03em] leading-[1.05] text-[clamp(2rem,6vw,2.5rem)] lg:text-[3rem]">
            Projetos em <Em>revisão</Em>
          </h1>
          <p className="mt-2 text-[0.9375rem] text-[var(--muted)]">
            {ids.length === 0 ? "Nenhum projeto ainda. Comece cadastrando um cliente." : `${ids.length} ${ids.length === 1 ? "projeto" : "projetos"} · ${clients.length} ${clients.length === 1 ? "cliente" : "clientes"}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={lineButton} onClick={() => setAddingClient(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Novo cliente
          </button>
          <button type="button" className={lineButton} disabled={clients.length === 0} onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Novo projeto
          </button>
        </div>
      </div>

      {notice && (
        <p role="alert" className="mb-6 text-[0.9375rem] text-red-300">
          {notice}
        </p>
      )}

      {ids.length > 0 ? (
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 border-t border-[var(--line)] pb-12 flex-1">
          <ol className="lg:col-span-4 lg:border-r lg:border-[var(--line)] lg:pr-6">
            {projects.map((p) => (
              <ProjectListItem key={p.id} base={p} clients={clients} active={p.id === current} onSelect={() => setSelected(p.id)} />
            ))}
          </ol>
          <section className="lg:col-span-8 pt-6 lg:pt-8">{current && <ProjectDetail key={current} projectId={current} clients={clients} />}</section>
        </div>
      ) : (
        <div className="border-t border-[var(--line)] py-10 flex-1">
          <ClientsList clients={clients} />
        </div>
      )}

      {ids.length > 0 && clients.length > 0 && (
        <div className="border-t border-[var(--line)] py-10">
          <ClientsList clients={clients} />
        </div>
      )}

      {addingClient && (
        <NewClient
          clients={clients}
          onCancel={() => setAddingClient(false)}
          onCreated={(uid, emailed) => {
            setNotice(emailed ? null : "Cliente cadastrado, mas o e-mail com o link não saiu. Use \"Reenviar link de senha\" na lista de clientes.");
            setLastClient(uid);
            setAddingClient(false);
            setCreating(true);
          }}
        />
      )}

      {creating && (
        <NewProject
          clients={clients}
          initialClient={lastClient}
          onCancel={() => setCreating(false)}
          onCreated={(id) => {
            setSelected(id);
            setCreating(false);
          }}
        />
      )}
    </PortalShell>
  );
}

function VerifyGate() {
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <PortalShell who="Fabian">
      <div className="py-16 max-w-[560px] flex flex-col gap-5">
        <h1 className="text-[2rem] font-light tracking-[-0.02em]">Confirme o seu e-mail</h1>
        <p className="text-[1rem] leading-relaxed text-foreground/85">
          O painel só abre depois que o endereço {ADMIN_EMAIL} for confirmado. Abra o e-mail do Firebase na caixa contato@ (ou no Gmail, que recebe a
          cópia), clique no link e volte aqui. Se o link abrir uma página de erro, copie o endereço dele e cole em{" "}
          <Link href="/cliente/acao" className="underline underline-offset-4">
            /cliente/acao
          </Link>
          .
        </p>
        {msg && <p className="text-[0.875rem] text-red-300">{msg}</p>}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={goldButton}
            onClick={async () => {
              setMsg(null);
              try {
                await auth.currentUser?.reload();
                await auth.currentUser?.getIdToken(true);
              } catch {
                setMsg("Não foi possível conferir agora. Tente de novo.");
                return;
              }
              if (auth.currentUser?.emailVerified) window.location.reload();
              else setMsg("Ainda não aparece como confirmado. Confira se clicou no link do e-mail mais recente.");
            }}
          >
            Já confirmei
          </button>
          <button
            type="button"
            className={lineButton}
            disabled={sent}
            onClick={async () => {
              setMsg(null);
              try {
                if (auth.currentUser) await sendEmailVerification(auth.currentUser);
                setSent(true);
              } catch {
                setMsg("Não foi possível reenviar agora. Espere alguns minutos e tente de novo.");
              }
            }}
          >
            {sent ? "E-mail reenviado" : "Reenviar o e-mail"}
          </button>
        </div>
      </div>
    </PortalShell>
  );
}

function ProjectListItem({
  base,
  clients,
  active,
  onSelect,
}: {
  base: ProjectDoc & { id: string };
  clients: PortalClient[];
  active: boolean;
  onSelect: () => void;
}) {
  const p = useProjectSummary(base);
  if (!p) return null;
  const st = projectStatus(p);
  const client = clients.find((c) => c.id === p.clientId);
  return (
    <li className="border-b border-[var(--line)]">
      <button
        type="button"
        onClick={onSelect}
        className={`w-full text-left py-4 pl-3 -ml-3 border-l-2 transition-colors duration-200 ${
          active ? "border-brand-accent" : "border-transparent hover:border-foreground/20"
        }`}
      >
        <span className={`${meta} block`}>{client?.company ?? "Cliente"}</span>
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
}

function ClientsList({ clients }: { clients: PortalClient[] }) {
  const [sent, setSent] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  if (clients.length === 0) return null;
  return (
    <div>
      <h2 className="text-[1.125rem] mb-3">Clientes</h2>
      <ol className="border-t border-[var(--line)]">
        {clients.map((c) => (
          <li key={c.id} className="py-3 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[0.9375rem]">
            <span>
              {c.company} <span className="text-[var(--muted)]">· {c.contact} · {c.email}</span>
            </span>
            <button
              type="button"
              className="text-[0.8125rem] text-[var(--muted)] underline underline-offset-4 decoration-foreground/30 hover:text-foreground"
              onClick={async () => {
                setFailed(null);
                try {
                  await resendInvite(c.email);
                  setSent(c.id);
                } catch {
                  setFailed(c.id);
                }
              }}
            >
              {failed === c.id ? "Não saiu. Tentar de novo" : sent === c.id ? "Link enviado" : "Reenviar link de senha"}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ProjectDetail({ projectId, clients }: { projectId: string; clients: PortalClient[] }) {
  const { project } = useProject(projectId);
  if (!project) return null;
  return <ProjectDetailInner key={project.versions.length} project={project} clients={clients} />;
}

function ProjectDetailInner({ project, clients }: { project: PortalProject; clients: PortalClient[] }) {
  const client = clients.find((c) => c.id === project.clientId) ?? { company: "Cliente", contact: "" };
  const latest = currentVersion(project);
  const st = projectStatus(project);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [drive, setDrive] = useState(project.finalDriveUrl ?? "");
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const linkId = parseYoutubeId(link);

  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const failed = (msg: string) => () => setFail(msg);
  const notSaved = failed("A alteração não foi salva. Tente de novo.");
  const driveUrl = httpsUrl(drive);
  const badDrive = drive.trim() !== "" && !driveUrl;

  /** Comentários que o cliente já enviou (versões com decisão). */
  const sent = [...project.versions].reverse().filter((v) => v.decision);
  const lastRequest = latest.decision?.type === "refacao" ? latest : null;

  const copyNotes = async () => {
    if (!lastRequest) return;
    const txt = [...lastRequest.comments]
      .sort((a, b) => a.t - b.t)
      .map((c, i) => `${i + 1}. [${formatTime(c.t)}] ${c.text}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(`${project.title} · V${lastRequest.n}\n${txt}`);
    } catch {
      setFail("O navegador não deixou copiar. Selecione a lista e copie à mão.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 flex-1">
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
                onClick={() => updateProject(project.id, { contractRounds: Math.max(0, project.contractRounds - 1) }).catch(notSaved)}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mais uma refação no contrato"
                className="press h-8 w-8 grid place-items-center border border-l-0 border-[var(--line)] rounded-r-[3px] hover:border-foreground/40"
                onClick={() => updateProject(project.id, { contractRounds: project.contractRounds + 1 }).catch(notSaved)}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {fail && (
        <p role="alert" className="-mb-4 text-[0.875rem] text-red-300">
          {fail}
        </p>
      )}

      {/* O que fazer agora */}
      {lastRequest && (
        <div className="border border-brand-accent/30 bg-brand-accent/[0.04] rounded-[3px] p-5 lg:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
            <h3 className="text-[1.125rem]">
              Refação pedida na V{lastRequest.n}
              {isExtraRound(project, lastRequest.n) && <span className="text-red-300"> · rodada extra</span>}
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
                    onChange={() => setCommentDone(project.id, c.id, !c.done).catch(notSaved)}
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
              disabled={!linkId || busy}
              onClick={async () => {
                setBusy(true);
                setFail(null);
                try {
                  await publishVersion(project, linkId!, note.trim());
                  setLink("");
                  setNote("");
                } catch {
                  setFail("A versão não foi publicada. Tente de novo.");
                } finally {
                  setBusy(false);
                }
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
          <button
            type="button"
            className={lineButton}
            disabled={badDrive}
            onClick={async () => {
              setFail(null);
              try {
                await updateProject(project.id, { finalDriveUrl: driveUrl ?? "" });
              } catch {
                notSaved();
                return;
              }
              setDrive(driveUrl ?? "");
              setSaved(true);
              setTimeout(() => setSaved(false), 1600);
            }}
          >
            {saved ? "Salvo" : "Salvar"}
          </button>
        </div>
        {badDrive && <p className="text-[0.8125rem] text-red-300">Cole o link completo, começando com https://.</p>}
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
        <button
          type="button"
          className={`${lineButton} h-9 px-4 text-[0.875rem]`}
          onClick={async () => {
            setFail(null);
            const url = `${window.location.origin}/cliente/projetos/${project.id}`;
            try {
              await navigator.clipboard.writeText(url);
            } catch {
              setFail(`O navegador não deixou copiar. O link é ${url}`);
              return;
            }
            setLinkCopied(true);
            setTimeout(() => setLinkCopied(false), 1600);
          }}
        >
          {linkCopied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {linkCopied ? "Link copiado" : "Copiar link para o cliente"}
        </button>
      </div>
    </div>
  );
}

function NewProject({
  clients,
  initialClient,
  onCancel,
  onCreated,
}: {
  clients: PortalClient[];
  initialClient: string | null;
  onCancel: () => void;
  onCreated: (id: string) => void;
}) {
  const [clientId, setClientId] = useState(initialClient ?? clients[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("");
  const [rounds, setRounds] = useState(2);
  const [link, setLink] = useState("");
  const id = parseYoutubeId(link);
  const cancel = () => {
    if (!busy) onCancel();
  };
  useEscape(cancel);

  return (
    <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-5" onClick={cancel}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="np-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim() || !id || !clientId) return;
          setBusy(true);
          setErr(null);
          try {
            const pid = await createProject({ clientId, title: title.trim(), format: format.trim() || "Vídeo", contractRounds: rounds, youtubeId: id });
            onCreated(pid);
          } catch {
            setErr("Não foi possível criar o projeto. Tente de novo.");
            setBusy(false);
          }
        }}
        className="w-full max-w-[480px] bg-[#111214] border border-[var(--line)] rounded-[4px] p-6 lg:p-7 flex flex-col gap-4"
      >
        <h2 id="np-title" className="text-[1.375rem] font-light">
          Novo projeto
        </h2>
        <label className="flex flex-col gap-2">
          <span className={meta}>Cliente</span>
          <select className={field} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {clients.map((c) => (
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
          <input
            className={field}
            type="number"
            min={0}
            max={10}
            step={1}
            value={rounds}
            onChange={(e) => setRounds(Math.min(10, Math.max(0, Math.floor(Number(e.target.value) || 0))))}
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>V1 (link não listado do YouTube)</span>
          <input className={field} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" />
        </label>
        {err && <p className="text-[0.8125rem] text-red-300">{err}</p>}
        <div className="mt-2 flex gap-2 justify-end">
          <button type="button" className={lineButton} disabled={busy} onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className={goldButton} disabled={busy || !title.trim() || !id}>
            Criar e publicar a V1
          </button>
        </div>
      </form>
    </div>
  );
}

function NewClient({
  clients,
  onCancel,
  onCreated,
}: {
  clients: PortalClient[];
  onCancel: () => void;
  onCreated: (uid: string, emailed: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [company, setCompany] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const taken = clients.some((c) => c.email.toLowerCase() === email.trim().toLowerCase());
  const ok = company.trim() && contact.trim() && emailOk && !taken;
  const cancel = () => {
    if (!busy) onCancel();
  };
  useEscape(cancel);

  return (
    <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-5" onClick={cancel}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="nc-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ok) return;
          setBusy(true);
          setErr(null);
          try {
            const { uid, emailed } = await inviteClient({ company: company.trim(), contact: contact.trim(), email: email.trim() });
            onCreated(uid, emailed);
          } catch (e2) {
            const code = e2 instanceof FirebaseError ? e2.code : "";
            setErr(
              code === "auth/email-already-in-use"
                ? "Esse e-mail já tem uma conta. Se ele não aparece na lista de clientes, apague o usuário no console do Firebase (Authentication > Usuários) e cadastre de novo."
                : "Não foi possível cadastrar. Tente de novo.",
            );
            setBusy(false);
          }
        }}
        className="w-full max-w-[480px] bg-[#111214] border border-[var(--line)] rounded-[4px] p-6 lg:p-7 flex flex-col gap-4"
      >
        <h2 id="nc-title" className="text-[1.375rem] font-light">
          Novo cliente
        </h2>
        <label className="flex flex-col gap-2">
          <span className={meta}>Empresa</span>
          <input className={field} maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Ex.: Copelmi" />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>Quem aprova</span>
          <input className={field} maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Nome da pessoa" />
        </label>
        <label className="flex flex-col gap-2">
          <span className={meta}>E-mail de acesso</span>
          <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@empresa.com.br" />
        </label>
        {err && <p className="text-[0.8125rem] text-red-300">{err}</p>}
        {taken && <p className="text-[0.8125rem] text-red-300">Já existe um cliente com esse e-mail.</p>}
        <p className="text-[0.8125rem] leading-relaxed text-[var(--muted)]">
          O cliente recebe neste e-mail um link para criar a própria senha. Se o e-mail for do Google, ele pode ignorar o link e usar o botão Entrar com Google em fabian.art.br/cliente.
        </p>
        <div className="mt-2 flex gap-2 justify-end">
          <button type="button" className={lineButton} disabled={busy} onClick={onCancel}>
            Cancelar
          </button>
          <button type="submit" className={goldButton} disabled={busy || !ok}>
            Cadastrar e criar projeto
          </button>
        </div>
      </form>
    </div>
  );
}
