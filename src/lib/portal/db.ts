"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { createUserWithEmailAndPassword, deleteUser, sendPasswordResetEmail, signOut } from "firebase/auth";
import { auth, db, inviteAuth } from "./firebase";
import type { Decision, PortalClient, PortalComment, PortalProject, PortalVersion } from "./types";

/**
 * Firestore:
 *   clients/{uid}                       empresa, contato, e-mail
 *   projects/{id}                       clientId, título, formato, refações do contrato, versões, link do Drive
 *   projects/{id}/comments/{c}          comentário no timecode de uma versão
 *   projects/{id}/decisions/{versão}    aprovação ou pedido de refação (gravado uma vez, nunca alterado)
 */

export type ProjectDoc = Omit<PortalProject, "id" | "versions"> & {
  versions: Omit<PortalVersion, "comments" | "decision">[];
};

const iso = (t: Timestamp | null | undefined) => (t ? t.toDate().toISOString() : new Date().toISOString());

type Keyed<T> = { key: unknown; items: T[] | null; error: string | null };

/* O resultado guarda de qual consulta veio: ao trocar de consulta (ou de
   projeto), o que sobrou da anterior não aparece. */
function useSnapshotList<T>(q: ReturnType<typeof query> | null, map: (id: string, d: Record<string, unknown>) => T) {
  const [state, setState] = useState<Keyed<T>>({ key: null, items: null, error: null });
  useEffect(() => {
    if (!q) return;
    return onSnapshot(
      q,
      (snap) => setState({ key: q, items: snap.docs.map((d) => map(d.id, d.data() as Record<string, unknown>)), error: null }),
      (e) => setState({ key: q, items: null, error: e.message }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const current = state.key === q;
  return { items: current ? state.items : null, error: current ? state.error : null };
}

function toProjectBase(id: string, d: Record<string, unknown>): ProjectDoc & { id: string } {
  return { id, ...(d as unknown as ProjectDoc) };
}

type CommentRow = PortalComment & { versionN: number };
type DecisionRow = Decision & { versionN: number };

function toDecision(x: Record<string, unknown>): DecisionRow {
  return {
    versionN: Number(x.versionN),
    type: x.type === "aprovado" ? "aprovado" : "refacao",
    by: String(x.by ?? ""),
    at: iso(x.at as Timestamp | null),
  };
}

/** Junta documento, comentários e decisões no formato das telas. Projeto sem versão conta como inexistente. */
function assemble(base: ProjectDoc & { id: string }, comments: CommentRow[], decisions: DecisionRow[]): PortalProject | null {
  if (!base.versions?.length) return null;
  return {
    ...base,
    versions: [...base.versions]
      .sort((a, b) => a.n - b.n)
      .map((v) => ({
        ...v,
        comments: comments.filter((c) => c.versionN === v.n),
        decision: decisions.find((d) => d.versionN === v.n),
      })),
  };
}

type ProjectState = {
  id: string | null;
  base?: (ProjectDoc & { id: string }) | null;
  comments?: CommentRow[];
  decisions?: DecisionRow[];
  error?: string;
};

/** Projeto completo (documento, comentários e decisões), para a sala de revisão e o detalhe no painel. */
export function useProject(projectId: string | null) {
  const [state, setState] = useState<ProjectState>({ id: null });

  useEffect(() => {
    if (!projectId) return;
    const put = (patch: Partial<ProjectState>) =>
      setState((s) => (s.id === projectId ? { ...s, ...patch } : { id: projectId, ...patch }));
    const onErr = (e: Error) => put({ error: e.message });
    const u1 = onSnapshot(
      doc(db, "projects", projectId),
      (s) => put({ base: s.exists() ? toProjectBase(s.id, s.data()) : null }),
      onErr,
    );
    const u2 = onSnapshot(
      query(collection(db, "projects", projectId, "comments"), orderBy("t")),
      (s) =>
        put({
          comments: s.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              versionN: x.versionN,
              t: Number(x.t) || 0,
              text: String(x.text ?? ""),
              author: String(x.authorName ?? ""),
              authorUid: x.authorUid,
              at: iso(x.at),
              done: !!x.done,
            };
          }),
        }),
      onErr,
    );
    const u3 = onSnapshot(
      collection(db, "projects", projectId, "decisions"),
      (s) => put({ decisions: s.docs.map((d) => toDecision(d.data())) }),
      onErr,
    );
    return () => {
      u1();
      u2();
      u3();
    };
  }, [projectId]);

  const current = state.id === projectId ? state : undefined;
  const base = current?.base;
  const comments = current?.comments;
  const decisions = current?.decisions;
  const project: PortalProject | null | undefined = useMemo(() => {
    if (base === null) return null;
    if (!base || !comments || !decisions) return undefined;
    return assemble(base, comments, decisions);
  }, [base, comments, decisions]);

  return { project, error: current?.error ?? null };
}

/** Os projetos, como estão gravados: os de um cliente, ou todos (painel). */
export function useProjects(clientUid: string | null, all: boolean) {
  const q = useMemo(() => {
    if (all) return query(collection(db, "projects"), orderBy("createdAt", "desc"));
    if (clientUid) return query(collection(db, "projects"), where("clientId", "==", clientUid));
    return null;
  }, [clientUid, all]);
  return useSnapshotList(q, toProjectBase);
}

/** Para as listas: status e refações só precisam das decisões, não dos comentários. */
export function useProjectSummary(base: ProjectDoc & { id: string }) {
  const q = useMemo(() => query(collection(db, "projects", base.id, "decisions")), [base.id]);
  const { items } = useSnapshotList(q, (_, d) => toDecision(d));
  return useMemo(() => (items ? assemble(base, [], items) : null), [base, items]);
}

/** Os projetos do cliente já com as decisões, para escolher qual vem em destaque. */
export function useProjectSummaries(bases: (ProjectDoc & { id: string })[] | null) {
  const ids = bases?.map((b) => b.id).join(",") ?? "";
  const [byId, setById] = useState<Record<string, DecisionRow[]>>({});
  useEffect(() => {
    if (!ids) return;
    const stops = ids.split(",").map((id) =>
      onSnapshot(
        collection(db, "projects", id, "decisions"),
        (s) => setById((m) => ({ ...m, [id]: s.docs.map((d) => toDecision(d.data())) })),
        // Sem as decisões de um projeto, ele aparece como em revisão em vez de travar a lista.
        () => setById((m) => ({ ...m, [id]: [] })),
      ),
    );
    return () => stops.forEach((stop) => stop());
  }, [ids]);
  return useMemo(() => {
    if (!bases || bases.some((b) => !byId[b.id])) return null;
    return bases.map((b) => assemble(b, [], byId[b.id])).filter((p): p is PortalProject => !!p);
  }, [bases, byId]);
}

export function useClients(enabled: boolean) {
  const q = useMemo(() => (enabled ? query(collection(db, "clients"), orderBy("company")) : null), [enabled]);
  return useSnapshotList<PortalClient>(q, (id, d) => ({ id, company: String(d.company), contact: String(d.contact), email: String(d.email) }));
}

/** undefined enquanto carrega; null se não houver cadastro. */
export function useClient(uid: string | null) {
  const [state, setState] = useState<{ uid: string | null; client: PortalClient | null }>({ uid: null, client: null });
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(db, "clients", uid),
      (s) => {
        const d = s.data();
        setState({
          uid,
          client: d ? { id: s.id, company: String(d.company ?? ""), contact: String(d.contact ?? ""), email: String(d.email ?? "") } : null,
        });
      },
      () => setState({ uid, client: null }),
    );
  }, [uid]);
  return uid && state.uid === uid ? state.client : undefined;
}

/* ---------- Ações do cliente ---------- */

export function addComment(projectId: string, versionN: number, t: number, text: string, authorName: string) {
  return addDoc(collection(db, "projects", projectId, "comments"), {
    versionN,
    t: Math.min(86400, Math.max(0, Math.round(t * 10) / 10)),
    text: text.slice(0, 2000),
    authorUid: auth.currentUser!.uid,
    authorName: authorName.slice(0, 120) || "Cliente",
    at: serverTimestamp(),
  });
}

export function deleteComment(projectId: string, commentId: string) {
  return deleteDoc(doc(db, "projects", projectId, "comments", commentId));
}

/** "extra" só registra o que a tela avisou ao cliente; quem mostra a rodada extra recalcula (isExtraRound). */
export async function decide(projectId: string, versionN: number, type: "aprovado" | "refacao", by: string, extra: boolean) {
  await setDoc(doc(db, "projects", projectId, "decisions", String(versionN)), {
    versionN,
    type,
    by: by.slice(0, 120) || "Cliente",
    byUid: auth.currentUser!.uid,
    at: serverTimestamp(),
    extra,
  });
  void notify({ kind: "decisao", projectId, versionN });
}

/* ---------- Ações do Fabian ---------- */

export function setCommentDone(projectId: string, commentId: string, done: boolean) {
  return updateDoc(doc(db, "projects", projectId, "comments", commentId), { done });
}

export function updateProject(projectId: string, data: Partial<ProjectDoc>) {
  return updateDoc(doc(db, "projects", projectId), data);
}

/** Tira o projeto das telas. As decisões ficam no banco: as regras não deixam ninguém apagar o registro. */
export function deleteProject(projectId: string) {
  return deleteDoc(doc(db, "projects", projectId));
}

export async function publishVersion(project: PortalProject, youtubeId: string, note: string) {
  const versions: ProjectDoc["versions"] = project.versions.map((v) => ({
    n: v.n,
    youtubeId: v.youtubeId,
    uploadedAt: v.uploadedAt,
    ...(v.note ? { note: v.note } : {}),
  }));
  const last = project.versions[project.versions.length - 1];
  const entry = { n: last.decision ? last.n + 1 : last.n, youtubeId, uploadedAt: new Date().toISOString(), ...(note ? { note } : {}) };
  if (last.decision) versions.push(entry);
  else versions[versions.length - 1] = entry;
  await updateDoc(doc(db, "projects", project.id), { versions });
  void notify({ kind: "versao", projectId: project.id, versionN: entry.n });
}

export async function createProject(p: { clientId: string; title: string; format: string; contractRounds: number; youtubeId: string }) {
  const ref = await addDoc(collection(db, "projects"), {
    clientId: p.clientId,
    title: p.title,
    format: p.format,
    contractRounds: p.contractRounds,
    versions: [{ n: 1, youtubeId: p.youtubeId, uploadedAt: new Date().toISOString() }],
    createdAt: serverTimestamp(),
  });
  void notify({ kind: "versao", projectId: ref.id, versionN: 1 });
  return ref.id;
}

/**
 * Cadastra o cliente: cria a conta dele com uma senha aleatória (que ninguém
 * conhece) e manda pelo Firebase o e-mail para ele criar a própria senha.
 * Se o cadastro falhar depois de a conta nascer, a conta é apagada, para o
 * e-mail não ficar preso. "emailed" diz se o convite saiu.
 */
export async function inviteClient(c: { company: string; contact: string; email: string }) {
  const second = inviteAuth();
  const random = crypto.getRandomValues(new Uint32Array(6)).join("-") + "Aa!";
  const cred = await createUserWithEmailAndPassword(second, c.email, random);
  const uid = cred.user.uid;
  try {
    await setDoc(doc(db, "clients", uid), { company: c.company, contact: c.contact, email: c.email.toLowerCase(), createdAt: serverTimestamp() });
  } catch (e) {
    await deleteUser(cred.user).catch(() => {});
    throw e;
  } finally {
    await signOut(second).catch(() => {});
  }
  const emailed = await sendPasswordResetEmail(auth, c.email).then(
    () => true,
    () => false,
  );
  return { uid, emailed };
}

export function resendInvite(email: string) {
  return sendPasswordResetEmail(auth, email);
}

/* ---------- Avisos por e-mail (rota do site) ---------- */

async function notify(body: { kind: "decisao" | "versao"; projectId: string; versionN: number }) {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return;
    await fetch("/api/cliente/aviso", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    /* aviso é extra: falhar aqui não pode travar a aprovação */
  }
}
