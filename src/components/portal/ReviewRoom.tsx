"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Clock, Trash2 } from "lucide-react";
import PortalShell, { RoundsMeter, StatusDot, field, goldButton, lineButton, meta, textButton } from "./PortalShell";
import Modal from "./Modal";
import YouTubePlayer, { type PlayerHandle } from "./YouTubePlayer";
import { useAuth } from "@/lib/portal/auth";
import { addComment as addCommentDb, decide as decideDb, deleteComment, useClient, useProject } from "@/lib/portal/db";
import {
  type PortalProject,
  currentVersion,
  formatDateTime,
  formatTime,
  httpsUrl,
  isExtraRound,
  projectStatus,
  roundsUsed,
  statusLabel,
} from "@/lib/portal/types";

export default function ReviewRoom({ projectId }: { projectId: string }) {
  const router = useRouter();
  const state = useAuth();
  const uid = state.status === "in" ? state.user.uid : null;
  const { project, error } = useProject(uid ? projectId : null);
  const isAdmin = state.status === "in" && state.isAdmin;
  // O cliente já sabe o próprio id; o Fabian só sabe de quem é depois de ler o projeto.
  const client = useClient(isAdmin ? (project?.clientId ?? null) : uid);

  /* Quem abre o link sem estar logado volta a este projeto depois de entrar; quem clicou em Sair, não. */
  const wasIn = useRef(false);
  useEffect(() => {
    if (state.status === "in") wasIn.current = true;
    if (state.status === "out") router.replace(wasIn.current ? "/cliente" : `/cliente?volta=${encodeURIComponent(`/cliente/projetos/${projectId}`)}`);
    if (state.status === "in" && state.adminUnverified) router.replace("/cliente/painel");
  }, [state, router, projectId]);

  // Só libera a tela com o nome do cliente carregado, para o comentário não sair assinado com o e-mail.
  if (state.status !== "in" || state.adminUnverified || (project === undefined && !error) || (project && client === undefined))
    return (
      <PortalShell>
        <div className="flex-1 flex flex-col tela:flex-row gap-4 p-4 md:p-6" role="status" aria-label="Carregando o projeto">
          <div className="portal-skeleton aspect-video tela:aspect-auto tela:flex-1" />
          <div className="portal-skeleton h-64 tela:h-auto tela:w-[24rem]" />
        </div>
      </PortalShell>
    );
  const home = isAdmin ? "/cliente/painel" : "/cliente/projetos";
  if (!project || error) {
    return (
      <PortalShell who="">
        <div className="flex-1 grid place-content-center justify-items-center gap-4 p-6 text-center">
          <p className="text-[1.5rem] font-light">Projeto não encontrado.</p>
          <p className="max-w-[44ch] text-[0.9375rem] text-[var(--muted)]">Confira o link ou entre com o e-mail que você passou ao Fabian.</p>
          <Link href={home} className={lineButton}>
            Voltar aos projetos
          </Link>
        </div>
      </PortalShell>
    );
  }

  const author = client?.contact || state.user.email || "Cliente";
  return (
    <PortalShell who={isAdmin ? "Fabian · vendo como o cliente" : client ? `${client.contact} · ${client.company}` : ""}>
      <Room key={`${project.id}-${project.versions.length}`} project={project} author={author} readOnly={isAdmin} home={home} />
    </PortalShell>
  );
}

function Room({ project, author, readOnly, home }: { project: PortalProject; author: string; readOnly: boolean; home: string }) {
  const latest = currentVersion(project);
  const [viewN, setViewN] = useState(latest.n);
  const version = project.versions.find((v) => v.n === viewN) ?? latest;
  const isCurrent = version.n === latest.n;
  const open = isCurrent && !version.decision && !readOnly;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const player = useRef<PlayerHandle>(null);
  const stage = useRef<HTMLElement>(null);
  /* Comentário com o "Apagar?" aberto: apagar pede um segundo toque. */
  const [removing, setRemoving] = useState<string | null>(null);
  /* Tempo e duração são do vídeo na tela: ao trocar de versão (ou de arquivo), recomeçam do zero. */
  const videoKey = `${version.n}:${version.youtubeId}`;
  const [playback, setPlayback] = useState({ key: videoKey, time: 0, duration: 0 });
  const { time, duration } = playback.key === videoKey ? playback : { time: 0, duration: 0 };
  const track = (patch: { time?: number; duration?: number }) =>
    setPlayback((s) => ({ ...(s.key === videoKey ? s : { key: videoKey, time: 0, duration: 0 }), ...patch }));
  const [draft, setDraft] = useState("");
  const [draftT, setDraftT] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<null | "aprovar" | "refacao">(null);
  /* Texto do último comentário enviado: segura o Enter repetido antes de a tela atualizar. */
  const sentText = useRef<string | null>(null);

  /* O Fabian pode trocar o vídeo de uma versão ainda sem decisão: quem está com a tela
     aberta não pode aprovar (nem comentar no tempo de) um vídeo que não viu. */
  const [latestVideo, setLatestVideo] = useState(latest.youtubeId);
  const [swapped, setSwapped] = useState(false);
  if (latestVideo !== latest.youtubeId) {
    setLatestVideo(latest.youtubeId);
    setSwapped(true);
    setConfirm(null);
    setDraftT(null);
  }

  const used = roundsUsed(project);
  const status = projectStatus(project);
  const comments = useMemo(() => [...version.comments].sort((a, b) => a.t - b.t), [version.comments]);
  /* Com muitos comentários os números se cobrem e viram uma barra só: passam a ser riscos. */
  const crowded = comments.length > 30;

  const addComment = async () => {
    const text = draft.trim();
    if (!text || sentText.current === text) return;
    sentText.current = text;
    setErr(null);
    const t = draftT ?? player.current?.getTime() ?? time;
    setDraft("");
    setDraftT(null);
    try {
      await addCommentDb(project.id, version.n, t, text, author);
    } catch {
      sentText.current = null;
      setDraft(text);
      setErr("O comentário não foi salvo. Tente de novo.");
    }
  };

  const decideNow = async (type: "aprovado" | "refacao") => {
    setBusy(true);
    setErr(null);
    try {
      await decideDb(project.id, version.n, type, author, type === "refacao" && used >= project.contractRounds);
    } catch {
      setErr("Não foi possível registrar. Atualize a página e tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  const seekTo = (t: number) => {
    player.current?.seek(t);
    // No celular o vídeo pode estar acima da tela quando se toca num comentário.
    stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const scrub = (t: number) => player.current?.seek(Math.min(duration, Math.max(0, t)), false);

  return (
    <>
      {/* No computador: vídeo na altura toda da janela e, ao lado, tudo sobre ele. A coluna do vídeo
          tem a largura que essa altura permite em 16:9, para não sobrar vão. */}
      <div className="flex-1 flex flex-col tela:grid tela:min-h-0 tela:grid-cols-[min(calc((100svh_-_8.5rem)_*_16_/_9_+_3rem),calc(100%_-_24rem))_minmax(0,1fr)] tela:grid-rows-[auto_minmax(0,1fr)]">
        {/* Projeto, versão e contador do contrato */}
        <div className="tela:col-start-2 tela:row-start-1 min-w-0 px-4 md:px-6 pt-2 pb-4 h-sm:pb-2 flex flex-col gap-3 h-sm:gap-2 tela:bg-[var(--panel)] tela:border-l border-b border-[var(--line)]">
          <div>
            <Link href={home} className={textButton}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Projetos
            </Link>
            <h1 className="font-light tracking-[-0.02em] leading-[1.15] text-[1.5rem]">{project.title}</h1>
            <p className="mt-1.5 h-sm:mt-0.5 text-[0.875rem] text-[var(--muted)] flex items-center gap-2">
              <StatusDot status={status} /> {statusLabel[status]} · {project.format}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Versões">
              {project.versions.map((v) => (
                <button
                  key={v.n}
                  role="tab"
                  aria-selected={v.n === version.n}
                  onClick={() => setViewN(v.n)}
                  className={`press h-9 px-3.5 rounded-[3px] text-[0.875rem] border transition-colors duration-200 ${
                    v.n === version.n
                      ? "border-brand-accent bg-brand-accent/10 text-foreground"
                      : "border-[var(--control)] text-[var(--muted)] hover:text-foreground"
                  }`}
                >
                  V{v.n}
                  {v.decision?.type === "aprovado" && " · aprovada"}
                  {v.n === latest.n && !v.decision && " · atual"}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              <span className={meta}>Refações</span>
              <RoundsMeter used={used} total={project.contractRounds} compact />
            </div>
          </div>
        </div>

        {/* Filme */}
        <section
          ref={stage}
          className="tela:col-start-1 tela:row-start-1 tela:row-span-2 min-w-0 min-h-0 flex flex-col p-4 md:p-6 tela:py-4 tela:[container-type:size]"
          aria-label="Vídeo"
        >
          <div className="w-full tela:w-[min(100cqw,calc((100cqh_-_3rem)_*_16_/_9))] tela:m-auto">
            <div className="relative aspect-video bg-black rounded-[2px] overflow-hidden ring-1 ring-[var(--line)]">
              <YouTubePlayer key={version.youtubeId + version.n} ref={player} videoId={version.youtubeId} onTime={(t) => track({ time: t })} onDuration={(d) => track({ duration: d })} />
            </div>

            {/* Linha do tempo com os comentários */}
            <div className="flex items-center gap-3 h-12">
              <span className="text-[0.8125rem] tabular-nums text-[var(--muted)] w-12">{formatTime(time)}</span>
              <div
                className="relative flex-1 h-11 cursor-pointer"
                onClick={(e) => {
                  if (!duration) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  scrub(((e.clientX - r.left) / r.width) * duration);
                }}
              >
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Posição no vídeo"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(time)}
                  aria-valuetext={formatTime(time)}
                  className="absolute inset-0 rounded-sm"
                  onKeyDown={(e) => {
                    const to = { ArrowLeft: time - 5, ArrowRight: time + 5, ArrowDown: time - 1, ArrowUp: time + 1, Home: 0, End: duration }[e.key];
                    if (to === undefined || !duration) return;
                    e.preventDefault();
                    scrub(to);
                  }}
                />
                <div className="pointer-events-none absolute inset-x-0 top-1/2 -mt-px h-0.5 bg-foreground/30" />
                {duration > 0 && (
                  <div
                    className="pointer-events-none absolute left-0 top-1/2 -mt-px h-0.5 bg-foreground"
                    style={{ width: `${Math.min(100, (time / duration) * 100)}%` }}
                  />
                )}
                {duration > 0 &&
                  comments.map((c, i) => (
                    <button
                      key={c.id}
                      type="button"
                      title={`${formatTime(c.t)}: ${c.text}`}
                      aria-label={`Ir para o comentário ${i + 1}, em ${formatTime(c.t)}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        player.current?.seek(c.t);
                      }}
                      className={`group/mark absolute top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center hover:z-10 focus-visible:z-10 ${
                        crowded ? "h-8 w-[5px]" : "h-8 min-w-8"
                      }`}
                      style={{ left: `${Math.min(100, Math.max(0, (c.t / duration) * 100))}%` }}
                    >
                      <span
                        className={`bg-brand-accent transition-transform duration-150 ${
                          crowded
                            ? "h-4 w-[3px] rounded-[1px] group-hover/mark:scale-y-150"
                            : "h-5 min-w-5 px-1 grid place-items-center rounded-full text-brand-dark text-[0.6875rem] font-medium tabular-nums group-hover/mark:scale-110"
                        }`}
                      >
                        {!crowded && i + 1}
                      </span>
                    </button>
                  ))}
              </div>
              <span className="text-[0.8125rem] tabular-nums text-[var(--muted)] w-12 text-right">{duration ? formatTime(duration) : "--:--"}</span>
            </div>
          </div>
        </section>

        {/* Comentários e decisão */}
        <aside
          className="tela:col-start-2 tela:row-start-2 min-w-0 min-h-0 flex flex-col px-4 md:px-6 py-4 h-sm:py-2 tela:bg-[var(--panel)] tela:border-l border-t tela:border-t-0 border-[var(--line)] tela:rolagem"
          aria-label="Comentários"
        >
          {version.note && (
            <p className="shrink-0 mb-4 h-sm:mb-2 max-h-24 h-sm:max-h-[4.1rem] rolagem text-[0.875rem] leading-[1.55] text-foreground/85">
              <span className="text-[var(--muted)]">Nota do Fabian sobre a V{version.n}: </span>
              {version.note}
            </p>
          )}

          <div className="shrink-0 flex items-baseline justify-between mb-3 h-sm:mb-1.5">
            <h2 className="text-[1rem] font-medium">Comentários da V{version.n}</h2>
            <span className="text-[0.875rem] text-[var(--muted)] tabular-nums">{comments.length}</span>
          </div>

          {open && swapped && (
            <p role="status" className="shrink-0 mb-3 text-[0.875rem] leading-relaxed text-brand-accent">
              O vídeo desta versão foi trocado. Assista de novo antes de comentar ou aprovar.
            </p>
          )}

          {open && (
            <div className="shrink-0 flex flex-col gap-2 h-sm:gap-1 mb-3 h-sm:mb-1">
              <textarea
                className={`${field} h-20 min-h-20 h-sm:h-12 h-sm:min-h-12 resize-y`}
                aria-label="Seu comentário"
                placeholder="Pause no ponto e escreva o que muda…"
                value={draft}
                onFocus={() => {
                  player.current?.pause();
                  // Campo vazio: vale o ponto onde o vídeo está agora, não o de um foco anterior.
                  if (draftT === null || !draft.trim()) setDraftT(player.current?.getTime() ?? time);
                }}
                maxLength={2000}
                onChange={(e) => {
                  sentText.current = null;
                  setDraft(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    addComment();
                  }
                }}
              />
              {draft.length > 1800 && (
                <p className="text-[0.75rem] text-right tabular-nums text-[var(--muted)]">{draft.length}/2000</p>
              )}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDraftT(player.current?.getTime() ?? time)}
                  className={textButton}
                  title="Usar o tempo atual do vídeo"
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  em <span className="tabular-nums text-brand-accent">{formatTime(draftT ?? time)}</span>
                </button>
                <button type="button" onClick={addComment} disabled={!draft.trim()} className={`${lineButton} text-[0.875rem]`}>
                  Comentar
                </button>
              </div>
            </div>
          )}

          <ol className="flex flex-col border-t border-[var(--line)] tela:flex-1 tela:min-h-20 tela:rolagem">
            {comments.length === 0 && (
              <li className="py-5 text-[0.9375rem] text-[var(--muted)] leading-relaxed">
                {open ? "Nenhum comentário ainda. Se estiver tudo certo, é só aprovar." : "Sem comentários nesta versão."}
              </li>
            )}
            {comments.map((c, i) => (
              <li key={c.id} className="border-b border-[var(--line)] py-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => seekTo(c.t)}
                  className="shrink-0 self-start mt-0.5 h-8 px-2.5 rounded-[3px] bg-brand-accent/15 text-brand-accent text-[0.8125rem] tabular-nums hover:bg-brand-accent/30 transition-colors duration-200"
                  aria-label={`Ir para ${formatTime(c.t)}`}
                >
                  {i + 1} · {formatTime(c.t)}
                </button>
                <div className="min-w-0 flex-1 py-1">
                  <p className="text-[0.9375rem] leading-[1.5] text-foreground">{c.text}</p>
                  <p className="mt-1 text-[0.75rem] text-[var(--muted)] flex flex-wrap items-center gap-2">
                    {c.author} · {formatDateTime(c.at)}
                    {c.done && (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <Check className="h-3 w-3" aria-hidden="true" /> ajustado
                      </span>
                    )}
                  </p>
                </div>
                {open &&
                  (removing === c.id ? (
                    <span className="shrink-0 self-start flex items-center gap-3">
                      <button
                        type="button"
                        autoFocus
                        className="min-h-11 text-[0.875rem] text-red-300 underline underline-offset-4"
                        onClick={() => deleteComment(project.id, c.id).catch(() => setErr("Não foi possível apagar o comentário. Tente de novo."))}
                      >
                        Apagar
                      </button>
                      <button type="button" className={textButton} onClick={() => setRemoving(null)}>
                        Manter
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRemoving(c.id)}
                      className="shrink-0 self-start h-11 w-11 grid place-items-center rounded-[3px] text-[var(--muted)] hover:text-foreground hover:bg-foreground/[0.06] transition-colors duration-200"
                      aria-label="Apagar comentário"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ))}
              </li>
            ))}
          </ol>

          <div className="shrink-0 pt-4 h-sm:pt-2">
            {err && (
              <p role="alert" className="mb-3 text-[0.8125rem] text-red-300">
                {version.decision ? "Esta versão já tinha sido decidida em outra tela. Vale o registro abaixo." : err}
              </p>
            )}
            {open ? (
              <div className="flex flex-col gap-2 h-sm:grid h-sm:grid-cols-[auto_minmax(0,1fr)]">
                <button type="button" className={`${goldButton} w-full h-sm:px-3! h-sm:text-[0.875rem]! whitespace-nowrap`} onClick={() => setConfirm("aprovar")}>
                  <Check className="h-4 w-4" aria-hidden="true" /> Aprovar a V{version.n}
                </button>
                <button type="button" className={`${lineButton} w-full h-sm:px-2! h-sm:gap-1! h-sm:text-[0.8125rem]! whitespace-nowrap`} disabled={comments.length === 0} onClick={() => setConfirm("refacao")}>
                  {used >= project.contractRounds ? "Pedir refação extra" : "Enviar pedido de refação"}
                  {comments.length > 0 && <span className="text-[var(--muted)]">({comments.length})</span>}
                </button>
                <p className="text-[0.75rem] leading-relaxed text-[var(--muted)] h-sm:hidden">
                  {used >= project.contractRounds
                    ? `As ${project.contractRounds} refações do contrato já foram usadas. Uma rodada extra é combinada à parte.`
                    : "Os comentários só chegam ao Fabian quando você envia o pedido. Cada envio conta como uma refação."}
                </p>
              </div>
            ) : readOnly && !version.decision ? (
              <p className="text-[0.875rem] text-[var(--muted)]">Você está vendo como o cliente. Só ele comenta e aprova.</p>
            ) : (
              <DecisionNote project={project} n={version.n} isCurrent={isCurrent} />
            )}
          </div>
        </aside>
      </div>

      {confirm && open && (
        <ConfirmDialog
          kind={confirm}
          versionN={version.n}
          author={author}
          commentsCount={comments.length}
          extra={used >= project.contractRounds}
          usedAfter={used + 1}
          total={project.contractRounds}
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={async () => {
            await decideNow(confirm === "aprovar" ? "aprovado" : "refacao");
            setConfirm(null);
          }}
        />
      )}
    </>
  );
}

function DecisionNote({ project, n, isCurrent }: { project: PortalProject; n: number; isCurrent: boolean }) {
  const v = project.versions.find((x) => x.n === n)!;
  if (!v.decision) return null;
  const finalUrl = httpsUrl(project.finalDriveUrl);
  if (v.decision.type === "aprovado") {
    return (
      <div className="border border-emerald-400/30 bg-emerald-400/5 rounded-[3px] p-4 flex flex-col gap-3">
        <p className="text-[0.9375rem] flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" /> Aprovada por {v.decision.by}
        </p>
        <p className="text-[0.8125rem] text-[var(--muted)]">{formatDateTime(v.decision.at)}</p>
        {finalUrl ? (
          <a href={finalUrl} target="_blank" rel="noopener noreferrer" className={`${goldButton} w-full`}>
            Baixar o arquivo final no Drive
          </a>
        ) : (
          <p className="text-[0.8125rem] text-[var(--muted)]">O arquivo final em alta chega por aqui, pelo Google Drive.</p>
        )}
      </div>
    );
  }
  return (
    <div className="border border-[var(--line)] rounded-[3px] p-4">
      <p className="text-[0.9375rem]">
        Pedido de refação enviado{isExtraRound(project, n) ? " (rodada extra)" : ""}.
      </p>
      <p className="mt-1 text-[0.8125rem] text-[var(--muted)] leading-relaxed">
        {formatDateTime(v.decision.at)} por {v.decision.by}.{" "}
        {isCurrent ? `O Fabian está preparando a V${n + 1}.` : `Os ajustes entraram na V${n + 1}.`}
      </p>
    </div>
  );
}

function ConfirmDialog({
  kind,
  versionN,
  author,
  commentsCount,
  extra,
  usedAfter,
  total,
  busy,
  onCancel,
  onConfirm,
}: {
  busy: boolean;
  kind: "aprovar" | "refacao";
  versionN: number;
  author: string;
  commentsCount: number;
  extra: boolean;
  usedAfter: number;
  total: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [ok, setOk] = useState(false);
  /* Enquanto grava, não fecha: a decisão não volta atrás. */
  const cancel = () => {
    if (!busy) onCancel();
  };

  return (
    <Modal labelledBy="dlg-title" onClose={cancel}>
      {kind === "aprovar" ? (
        <>
          <h2 id="dlg-title" className="text-[1.375rem] font-light tracking-[-0.01em]">
            Aprovar a V{versionN}?
          </h2>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-foreground/80">
            A aprovação fica registrada com o seu nome, a data e a hora. Depois dela, o Fabian finaliza e envia o arquivo em alta.
          </p>
          {commentsCount > 0 && (
            <p className="mt-3 text-[0.875rem] leading-relaxed text-brand-accent">
              Você tem {commentsCount} {commentsCount === 1 ? "comentário" : "comentários"} nesta versão. Ao aprovar, eles seguem como observação, sem
              gerar refação.
            </p>
          )}
          <label className="mt-5 flex items-start gap-3 text-[0.9375rem] cursor-pointer">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 accent-[#C5A059] h-4 w-4" />
            <span>
              Eu, {author}, aprovo a V{versionN} como versão final.
            </span>
          </label>
        </>
      ) : (
        <>
          <h2 id="dlg-title" className="text-[1.375rem] font-light tracking-[-0.01em]">
            Enviar {commentsCount} {commentsCount === 1 ? "comentário" : "comentários"}?
          </h2>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-foreground/80">
            {extra
              ? `Esta seria a refação ${usedAfter}, acima das ${total} previstas no contrato. O Fabian confirma com você o valor da rodada extra.`
              : `Esta será a refação ${usedAfter} de ${total} do contrato. Depois de enviar, os comentários desta versão não podem mais ser alterados.`}
          </p>
        </>
      )}
      <div className="mt-6 flex gap-2 justify-end">
        <button type="button" className={lineButton} disabled={busy} onClick={onCancel}>
          Voltar
        </button>
        <button type="button" className={goldButton} disabled={busy || (kind === "aprovar" && !ok)} onClick={onConfirm}>
          {kind === "aprovar" ? "Aprovar" : "Enviar pedido"}
        </button>
      </div>
    </Modal>
  );
}
