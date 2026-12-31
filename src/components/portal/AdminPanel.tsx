"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { sendEmailVerification } from "firebase/auth";
import { Check, Copy, ExternalLink, Minus, Plus, Trash2 } from "lucide-react";
import PortalShell, { RoundsMeter, StatusDot, field, goldButton, lineButton, meta, textButton } from "./PortalShell";
import Modal from "./Modal";
import Split from "./Split";
import VideoThumb from "./VideoThumb";
import { Em } from "@/components/sala/ui";
import { useAuth } from "@/lib/portal/auth";
import { ADMIN_EMAIL, auth } from "@/lib/portal/firebase";
import {
  createProject,
  deleteProject,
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
  const [tab, setTab] = useState<"projetos" | "clientes">("projetos");
  const [removing, setRemoving] = useState<PortalProject | null>(null);

  useEffect(() => {
    if (state.status === "out") router.replace("/cliente");
    if (state.status === "in" && !state.isAdmin && !state.adminUnverified) router.replace("/cliente/projetos");
  }, [state, router]);

  if (state.status === "in" && state.adminUnverified) return <VerifyGate />;
  if (projectsError || clientsError)
    return (
      <PortalShell who="Fabian · painel">
        <div className="flex-1 grid place-content-center p-6">
          <p role="alert" className="max-w-[44ch] text-center text-[1rem] text-red-300">
            Não foi possível carregar o painel. Atualize a página; se continuar, saia e entre de novo.
          </p>
        </div>
      </PortalShell>
    );
  if (!isAdmin || !projects || !clients)
    return (
      <PortalShell who={isAdmin ? "Fabian · painel" : undefined}>
        <div className="flex-1 flex flex-col tela:flex-row gap-4 p-4 md:p-6" role="status" aria-label="Carregando o painel">
          <div className="portal-skeleton h-64 tela:h-auto tela:w-[22rem]" />
          <div className="portal-skeleton h-64 tela:h-auto tela:flex-1" />
        </div>
      </PortalShell>
    );
  const ids = projects.map((p) => p.id);

  const current = selected && ids.includes(selected) ? selected : ids[0] ?? null;

  const tabs = [
    { id: "projetos" as const, label: "Projetos", count: ids.length },
    { id: "clientes" as const, label: "Clientes", count: clients.length },
  ];

  return (
    <PortalShell who="Fabian · painel">
      <div className="flex-1 flex flex-col tela:grid tela:min-h-0 tela:grid-cols-[22rem_minmax(0,1fr)] tela:grid-rows-[minmax(0,1fr)]">
        <div className="min-w-0 min-h-0 flex flex-col gap-3 px-4 md:px-5 py-4 tela:bg-[var(--panel)] tela:border-r border-b tela:border-b-0 border-[var(--line)]">
          <h1 className="shrink-0 font-light tracking-[-0.02em] leading-tight text-[1.5rem]">
            Projetos em <Em>revisão</Em>
          </h1>
          <div className="shrink-0 grid grid-cols-2 gap-2">
            <button type="button" className={`${lineButton} px-2! whitespace-nowrap text-[0.875rem]`} onClick={() => setAddingClient(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Novo cliente
            </button>
            <button type="button" className={`${lineButton} px-2! whitespace-nowrap text-[0.875rem]`} disabled={clients.length === 0} onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Novo projeto
            </button>
          </div>
          <div className="shrink-0 flex gap-5 border-b border-[var(--line)]" role="tablist" aria-label="Listas">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`min-h-11 -mb-px border-b-2 text-[0.9375rem] transition-colors duration-200 ${
                  tab === t.id ? "border-brand-accent text-foreground" : "border-transparent text-[var(--muted)] hover:text-foreground"
                }`}
              >
                {t.label} <span className="tabular-nums text-[var(--muted)]">{t.count}</span>
              </button>
            ))}
          </div>
          {notice && (
            <p role="alert" className="shrink-0 text-[0.875rem] text-red-300">
              {notice}
            </p>
          )}
          <div className="tela:flex-1 tela:min-h-0 tela:rolagem">
            {tab === "clientes" ? (
              <ClientsList clients={clients} />
            ) : ids.length === 0 ? (
              <p className="text-[0.9375rem] leading-relaxed text-[var(--muted)]">
                Nenhum projeto ainda. {clients.length === 0 ? "Comece cadastrando um cliente." : "Crie o primeiro em Novo projeto."}
              </p>
            ) : (
              <ol className="flex flex-col gap-1">
                {projects.map((p) => (
                  <ProjectListItem key={p.id} base={p} clients={clients} active={p.id === current} onSelect={() => setSelected(p.id)} />
                ))}
              </ol>
            )}
          </div>
        </div>

        <section className="min-w-0 min-h-0 flex flex-col">
          {current ? (
            <ProjectDetail key={current} projectId={current} clients={clients} onDelete={setRemoving} />
          ) : (
            <Split>
              <p className="text-[1.5rem] font-light leading-snug">Nenhum filme em revisão.</p>
              <p className="text-[0.9375rem] leading-relaxed text-foreground/85">
                Cadastre o cliente, depois o projeto com o link não listado do YouTube. Ele recebe o aviso por e-mail.
              </p>
            </Split>
          )}
        </section>
      </div>

      {removing && (
        <DeleteProject
          project={removing}
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            const { id, title } = removing;
            setRemoving(null);
            setSelected(null);
            setNotice(null);
            deleteProject(id).catch(() => setNotice(`Não foi possível apagar "${title}". Tente de novo.`));
          }}
        />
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
      <Split>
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
      </Split>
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
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? "true" : undefined}
        className={`w-full flex gap-3 text-left p-2 rounded-[3px] transition-colors duration-200 ${
          active ? "bg-foreground/[0.09]" : "hover:bg-foreground/[0.04]"
        }`}
      >
        <VideoThumb videoId={currentVersion(p).youtubeId} small className="shrink-0 w-28 aspect-video self-start rounded-[2px]" />
        <span className="min-w-0 flex-1 flex flex-col gap-0.5">
          <span className="block text-[0.9375rem] leading-snug">{p.title}</span>
          <span className={`${meta} block`}>{client?.company ?? "Cliente"}</span>
          <span className="flex items-center gap-2 text-[0.8125rem] text-[var(--muted)]">
            <StatusDot status={st} /> {statusLabelAdmin[st]} · V{currentVersion(p).n}
          </span>
          <span className="text-[0.8125rem] text-[var(--muted)] tabular-nums">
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
  if (clients.length === 0) return <p className="text-[0.9375rem] text-[var(--muted)]">Nenhum cliente ainda.</p>;
  return (
    <ol className="flex flex-col">
      {clients.map((c) => (
        <li key={c.id} className="py-3 border-b border-[var(--line)] text-[0.9375rem]">
          <span className="block">{c.company}</span>
          <span className={`${meta} block`}>
            {c.contact} · {c.email}
          </span>
          <button
            type="button"
            className={`${textButton} underline underline-offset-4 decoration-foreground/30`}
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
  );
}

function DeleteProject({ project, onCancel, onConfirm }: { project: PortalProject; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal labelledBy="del-title" onClose={onCancel}>
      <h2 id="del-title" className="text-[1.375rem] font-light tracking-[-0.01em]">
        Apagar “{project.title}”?
      </h2>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-foreground/85">
        O projeto sai do seu painel e o cliente deixa de ver na hora. Não dá para desfazer. O vídeo continua no YouTube.
      </p>
      <div className="mt-6 flex gap-2 justify-end">
        <button type="button" className={lineButton} onClick={onCancel}>
          Cancelar
        </button>
        <button type="button" className={`${lineButton} border-red-400/70! text-red-300!`} onClick={onConfirm}>
          Apagar projeto
        </button>
      </div>
    </Modal>
  );
}

function ProjectDetail({ projectId, clients, onDelete }: { projectId: string; clients: PortalClient[]; onDelete: (p: PortalProject) => void }) {
  const { project } = useProject(projectId);
  if (!project)
    return (
      <div className="flex-1 flex flex-col gap-4 p-4 md:p-6" role="status" aria-label="Carregando o projeto">
        <div className="portal-skeleton h-16" />
        <div className="portal-skeleton h-64 tela:h-auto tela:flex-1" />
      </div>
    );
  return <ProjectDetailInner key={project.versions.length} project={project} clients={clients} onDelete={onDelete} />;
}

function ProjectDetailInner({
  project,
  clients,
  onDelete,
}: {
  project: PortalProject;
  clients: PortalClient[];
  onDelete: (p: PortalProject) => void;
}) {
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
    <div className="flex-1 flex flex-col min-h-0">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 md:px-6 py-4 border-b border-[var(--line)]">
        <div className="min-w-0">
          <h2 className="text-[1.5rem] font-light tracking-[-0.02em] leading-tight">{project.title}</h2>
          <p className="mt-1.5 text-[0.875rem] text-[var(--muted)] flex items-center gap-2">
            <StatusDot status={st} />
            <span className="min-w-0">
              {statusLabelAdmin[st]} · {project.format} · {client.company} · {client.contact}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={meta}>Refações</span>
          <RoundsMeter used={roundsUsed(project)} total={project.contractRounds} compact />
          <div className="flex">
            <button
              type="button"
              aria-label="Menos uma refação no contrato"
              className="press h-11 w-11 grid place-items-center border border-[var(--control)] rounded-l-[3px] hover:border-foreground/70 disabled:opacity-40"
              disabled={project.contractRounds <= 0}
              onClick={() => updateProject(project.id, { contractRounds: Math.max(0, project.contractRounds - 1) }).catch(notSaved)}
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Mais uma refação no contrato"
              className="press h-11 w-11 grid place-items-center border border-l-0 border-[var(--control)] rounded-r-[3px] hover:border-foreground/70"
              onClick={() => updateProject(project.id, { contractRounds: project.contractRounds + 1 }).catch(notSaved)}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col xl:grid xl:grid-cols-[minmax(0,1.35fr)_minmax(21rem,1fr)] tela:grid-rows-[minmax(0,1fr)] tela:max-xl:overflow-y-auto">
        {/* O filme e o que já aconteceu com ele */}
        <div className="min-w-0 min-h-0 flex flex-col gap-4 p-4 md:p-6 xl:tela:rolagem">
          <VideoThumb videoId={latest.youtubeId} whole className="shrink-0 aspect-video xl:tela:aspect-auto xl:tela:shrink xl:tela:flex-1 xl:tela:min-h-48 rounded-[3px]" />
          <div className="shrink-0 flex flex-wrap gap-2">
            <Link href={`/cliente/projetos/${project.id}`} className={`${lineButton} text-[0.875rem]`}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Ver como o cliente vê
            </Link>
            <button
              type="button"
              className={`${lineButton} text-[0.875rem]`}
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
            <button type="button" className={`${textButton} ml-auto px-2 hover:text-red-300!`} onClick={() => onDelete(project)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Apagar projeto
            </button>
          </div>
          <div className="shrink-0">
            <h3 className="text-[1rem] font-medium mb-2">Histórico</h3>
            <ol className="border-t border-[var(--line)] max-h-40 rolagem">
              {[...project.versions].reverse().map((v) => (
                <li key={v.n} className="py-2.5 border-b border-[var(--line)] flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[0.875rem]">
                  <span>
                    V{v.n} <span className="text-[var(--muted)]">· publicada {formatDateTime(v.uploadedAt)}</span>
                  </span>
                  <span className="text-[var(--muted)]">
                    {v.decision
                      ? `${v.decision.type === "aprovado" ? "Aprovada" : `Refação pedida (${v.comments.length})`} por ${v.decision.by}, ${formatDateTime(v.decision.at)}`
                      : "Com o cliente"}
                  </span>
                </li>
              ))}
            </ol>
            {sent.length === 0 && <p className="mt-2 text-[0.8125rem] text-[var(--muted)]">O cliente ainda não enviou nada.</p>}
          </div>
        </div>

        {/* O que fazer agora */}
        <div className="min-w-0 min-h-0 flex flex-col gap-6 p-4 md:p-6 border-t xl:border-t-0 xl:border-l border-[var(--line)] xl:tela:rolagem">
          {fail && (
            <p role="alert" className="shrink-0 -mb-2 text-[0.875rem] text-red-300">
              {fail}
            </p>
          )}

          {lastRequest && (
            <div className="shrink-0 flex flex-col border border-brand-accent/40 bg-brand-accent/[0.05] rounded-[3px] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <h3 className="text-[1rem] font-medium">
                  Refação pedida na V{lastRequest.n}
                  {isExtraRound(project, lastRequest.n) && <span className="text-red-300"> · rodada extra</span>}
                </h3>
                <span className={meta}>
                  {lastRequest.decision?.by} · {formatDateTime(lastRequest.decision!.at)}
                </span>
              </div>
              <ol className="flex flex-col max-h-64 rolagem">
                {[...lastRequest.comments]
                  .sort((a, b) => a.t - b.t)
                  .map((c, i) => (
                    <li key={c.id} className="border-t border-[var(--line)]">
                      <label className="flex items-start gap-3 py-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!c.done}
                          onChange={() => setCommentDone(project.id, c.id, !c.done).catch(notSaved)}
                          className="mt-0.5 accent-[#C5A059] h-5 w-5 shrink-0"
                          aria-label={`Marcar o comentário ${i + 1} como ajustado`}
                        />
                        <span className="shrink-0 text-[0.8125rem] tabular-nums text-brand-accent mt-0.5">{formatTime(c.t)}</span>
                        <span className={`text-[0.9375rem] leading-[1.5] ${c.done ? "line-through text-[var(--muted)]" : "text-foreground"}`}>{c.text}</span>
                      </label>
                    </li>
                  ))}
              </ol>
              <button type="button" className={`${lineButton} mt-3 self-start text-[0.875rem]`} onClick={copyNotes}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copiado" : "Copiar lista com timecodes"}
              </button>
            </div>
          )}

          {/* Publicar nova versão */}
          {st !== "aprovado" && (
            <div className="flex flex-col gap-2 xl:tela:flex-1">
              <h3 className="text-[1rem] font-medium">Publicar a V{latest.n + (latest.decision ? 1 : 0)}</h3>
              {!latest.decision && (
                <p className="text-[0.875rem] text-[var(--muted)]">A V{latest.n} ainda está com o cliente. Publicar agora substitui a versão em revisão.</p>
              )}
              <div className="grid sm:grid-cols-[1fr_auto] gap-2">
                <input
                  className={field}
                  aria-label="Link do vídeo da nova versão"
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
                className={`${field} min-h-24 resize-none xl:tela:flex-1`}
                aria-label="Nota para o cliente"
                placeholder="Nota para o cliente (o que mudou nesta versão)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          )}

          {/* Entrega final */}
          <div className="shrink-0 flex flex-col gap-2">
            <h3 className="text-[1rem] font-medium">Arquivo final em alta</h3>
            <p className="text-[0.875rem] text-[var(--muted)]">Link do Google Drive. O botão de download aparece para o cliente depois da aprovação.</p>
            <div className="grid sm:grid-cols-[1fr_auto] gap-2">
              <input
                className={field}
                aria-label="Link do arquivo final no Drive"
                placeholder="https://drive.google.com/…"
                value={drive}
                onChange={(e) => setDrive(e.target.value)}
              />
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
        </div>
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

  return (
    <Modal labelledBy="np-title" onClose={cancel}>
      <form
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
        className="flex flex-col gap-4"
      >
        <h2 id="np-title" className="text-[1.375rem] font-light">
          Novo projeto
        </h2>
        <label className="flex flex-col gap-2">
          <span className={meta}>Cliente</span>
          <select className={field} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {clients.map((c) => (
              <option key={c.id} value={c.id} className="bg-[var(--panel)]">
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
    </Modal>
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

  return (
    <Modal labelledBy="nc-title" onClose={cancel}>
      <form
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
        className="flex flex-col gap-4"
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
    </Modal>
  );
}
