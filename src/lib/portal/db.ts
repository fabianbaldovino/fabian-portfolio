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
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from "firebase/auth";
import { auth, db, inviteAuth } from "./firebase";
import type { Decision, PortalClient, PortalComment, PortalProject, PortalVersion } from "./types";

/**
 * Firestore:
 *   clients/{uid}                       empresa, contato, e-mail
 *   projects/{id}                       clientId, título, formato, refações do contrato, versões, link do Drive
 *   projects/{id}/comments/{c}          comentário no timecode de uma versão
 *   projects/{id}/decisions/{versão}    aprovação ou pedido de refação (gravado uma vez, nunca alterado)
 */

type ProjectDoc = Omit<PortalProject, "id" | "versions"> & {
  versions: Omit<PortalVersion, "comments" | "decision">[];
};

const iso = (t: Timestamp | null | undefined) => (t ? t.toDate().toISOString() : new Date().toISOString());

function useSnapshotList<T>(q: ReturnType<typeof query> | null, map: (id: string, d: Record<string, unknown>) => T) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!q) return;
    return onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => map(d.id, d.data() as Record<string, unknown>))),
      (e) => setError(e.message),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  return { items, error };
}

function toProjectBase(id: string, d: Record<string, unknown>): ProjectDoc & { id: string } {
  return { id, ...(d as unknown as ProjectDoc) };
}

/** Projeto completo: documento + comentários + decisões, montados no formato das telas. */
export function useProject(projectId: string | null) {
  const [base, setBase] = useState<(ProjectDoc & { id: string }) | null | undefined>(undefined);
  const [comments, setComments] = useState<(PortalComment & { versionN: number })[]>([]);
  const [decisions, setDecisions] = useState<(Decision & { versionN: number })[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    const onErr = (e: Error) => setError(e.message);
    const u1 = onSnapshot(
      doc(db, "projects", projectId),
      (s) => setBase(s.exists() ? toProjectBase(s.id, s.data()) : null),
      onErr,
    );
    const u2 = onSnapshot(
      query(collection(db, "projects", projectId, "comments"), orderBy("t")),
      (s) =>
        setComments(
          s.docs.map((d) => {
            const x = d.data();
            return { id: d.id, versionN: x.versionN, t: x.t, text: x.text, author: x.authorName, authorUid: x.authorUid, at: iso(x.at), done: !!x.done };
          }),
        ),
      onErr,
    );
    const u3 = onSnapshot(
      collection(db, "projects", projectId, "decisions"),
      (s) =>
        setDecisions(
          s.docs.map((d) => {
            const x = d.data();
            return { versionN: x.versionN, type: x.type, by: x.by, at: iso(x.at), extra: !!x.extra };
          }),
        ),
      onErr,
    );
    return () => {
      u1();
      u2();
      u3();
    };
  }, [projectId]);

  const project: PortalProject | null | undefined = useMemo(() => {
    if (base === undefined || base === null) return base;
    return {
      ...base,
      versions: [...(base.versions ?? [])]
        .sort((a, b) => a.n - b.n)
        .map((v) => ({
          ...v,
          comments: comments.filter((c) => c.versionN === v.n),
          decision: decisions.find((d) => d.versionN === v.n),
        })),
    };
  }, [base, comments, decisions]);

  return { project, error };
}

export function useProjectIds(clientUid: string | null, all: boolean) {
  const q = useMemo(() => {
    if (all) return query(collection(db, "projects"), orderBy("createdAt", "desc"));
    if (clientUid) return query(collection(db, "projects"), where("clientId", "==", clientUid));
    return null;
  }, [clientUid, all]);
  return useSnapshotList(q, (id) => id);
}

export function useClients(enabled: boolean) {
  const q = useMemo(() => (enabled ? query(collection(db, "clients"), orderBy("company")) : null), [enabled]);
  return useSnapshotList<PortalClient>(q, (id, d) => ({ id, company: String(d.company), contact: String(d.contact), email: String(d.email) }));
}

export function useClient(uid: string | null) {
  const [client, setClient] = useState<PortalClient | null | undefined>(undefined);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(db, "clients", uid),
      (s) => {
        const d = s.data();
        setClient(d ? { id: s.id, company: d.company, contact: d.contact, email: d.email } : null);
      },
      () => setClient(null),
    );
  }, [uid]);
  return client;
}

/* ---------- Ações do cliente ---------- */

export function addComment(projectId: string, versionN: number, t: number, text: string, authorName: string) {
  return addDoc(collection(db, "projects", projectId, "comments"), {
    versionN,
    t: Math.round(t * 10) / 10,
    text,
    authorUid: auth.currentUser!.uid,
    authorName,
    at: serverTimestamp(),
  });
}

export function deleteComment(projectId: string, commentId: string) {
  return deleteDoc(doc(db, "projects", projectId, "comments", commentId));
}

export async function decide(projectId: string, versionN: number, type: "aprovado" | "refacao", by: string, extra: boolean) {
  await setDoc(doc(db, "projects", projectId, "decisions", String(versionN)), {
    versionN,
    type,
    by,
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
 */
export async function inviteClient(c: { company: string; contact: string; email: string }) {
  const second = inviteAuth();
  const random = crypto.getRandomValues(new Uint32Array(6)).join("-") + "Aa!";
  const cred = await createUserWithEmailAndPassword(second, c.email, random);
  const uid = cred.user.uid;
  await signOut(second);
  await setDoc(doc(db, "clients", uid), { company: c.company, contact: c.contact, email: c.email.toLowerCase(), createdAt: serverTimestamp() });
  await sendPasswordResetEmail(auth, c.email);
  return uid;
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
