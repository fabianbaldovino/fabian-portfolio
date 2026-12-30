/**
 * Área do cliente (protótipo): modelo de dados.
 * No protótipo tudo vive no navegador (localStorage). Na versão real, estas
 * mesmas formas vão para o Firestore (plano gratuito), com o login do Firebase Auth.
 */

export type ProjectStatus = "aguardando" | "em_refacao" | "aprovado";

export interface PortalComment {
  id: string;
  /** Segundos no vídeo. */
  t: number;
  text: string;
  author: string;
  at: string;
  /** Fabian marca como feito no painel. */
  done?: boolean;
}

export interface Decision {
  type: "aprovado" | "refacao";
  by: string;
  at: string;
  /** Rodada fora do que o contrato prevê. */
  extra?: boolean;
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

export interface PortalData {
  clients: PortalClient[];
  projects: PortalProject[];
}

export function roundsUsed(p: PortalProject) {
  return p.versions.filter((v) => v.decision?.type === "refacao").length;
}

export function currentVersion(p: PortalProject) {
  return p.versions[p.versions.length - 1];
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

/** Aceita link do YouTube (watch, youtu.be, shorts, embed) ou o ID puro. */
export function parseYoutubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
  return m ? m[1] : null;
}
