/**
 * Área do cliente: o formato que as telas usam. O Firestore guarda isso em
 * partes (projeto, comentários, decisões) e src/lib/portal/db.ts monta de volta.
 */

export type ProjectStatus = "aguardando" | "em_refacao" | "aprovado";

export interface PortalComment {
  id: string;
  /** Segundos no vídeo. */
  t: number;
  text: string;
  author: string;
  authorUid?: string;
  at: string;
  /** Fabian marca como feito no painel. */
  done?: boolean;
}

export interface Decision {
  type: "aprovado" | "refacao";
  by: string;
  at: string;
}

export interface PortalVersion {
  n: number;
  /** Vídeo não listado no YouTube. */
  youtubeId: string;
  uploadedAt: string;
  note?: string;
  comments: PortalComment[];
  decision?: Decision;
}

export interface PortalProject {
  id: string;
  clientId: string;
  title: string;
  format: string;
  /** Refações previstas em contrato. */
  contractRounds: number;
  versions: PortalVersion[];
  /** Link do Drive com o arquivo final em alta, liberado depois da aprovação. */
  finalDriveUrl?: string;
}

export interface PortalClient {
  id: string;
  company: string;
  contact: string;
  email: string;
}

export function roundsUsed(p: PortalProject) {
  return p.versions.filter((v) => v.decision?.type === "refacao").length;
}

export function currentVersion(p: PortalProject) {
  return p.versions[p.versions.length - 1];
}

/** A refação da versão n passou do que o contrato prevê? Contado a partir das decisões, não do que o navegador gravou. */
export function isExtraRound(p: PortalProject, n: number) {
  const refacoes = p.versions.filter((v) => v.n <= n && v.decision?.type === "refacao");
  return refacoes.some((v) => v.n === n) && refacoes.length > p.contractRounds;
}

export function projectStatus(p: PortalProject): ProjectStatus {
  const v = currentVersion(p);
  if (v?.decision?.type === "aprovado") return "aprovado";
  if (v?.decision?.type === "refacao") return "em_refacao";
  return "aguardando";
}

export const statusLabel: Record<ProjectStatus, string> = {
  aguardando: "Aguardando sua revisão",
  em_refacao: "Refação em andamento",
  aprovado: "Aprovado",
};

export const statusLabelAdmin: Record<ProjectStatus, string> = {
  aguardando: "Com o cliente",
  em_refacao: "Refação pedida",
  aprovado: "Aprovado",
};

export function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(r).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Endereço https válido, ou null. Aceita sem o "https://". Barra "javascript:" e caminhos relativos. */
export function httpsUrl(input: string | undefined): string | null {
  const s = (input ?? "").trim();
  if (!s) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`);
    return u.protocol === "https:" && u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}

/** Aceita link do YouTube (watch, youtu.be, shorts, embed, live, Studio) ou o ID puro. */
export function parseYoutubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:[?&]v=|youtu\.be\/|shorts\/|embed\/|live\/|studio\.youtube\.com\/video\/)([\w-]{11})(?=$|[?&#/])/);
  return m ? m[1] : null;
}
