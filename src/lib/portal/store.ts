"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { PortalData } from "./types";

/**
 * Protótipo: os dados de exemplo ficam no navegador de quem testa.
 * Cada visitante vê sua própria cópia, e "Recomeçar o exemplo" volta ao início.
 */

const KEY = "fabian-portal-prototipo-v1";
const SESSION_KEY = "fabian-portal-sessao";

const now = Date.now();
const daysAgo = (d: number, h = 0) => new Date(now - d * 86400000 - h * 3600000).toISOString();

export function seedData(): PortalData {
  return {
    clients: [
      { id: "quick-house", company: "Quick House", contact: "Mariana Souza", email: "mariana@quickhouse.com.br" },
      { id: "termolar", company: "Termolar", contact: "Ricardo Lima", email: "ricardo@termolar.com.br" },
    ],
    projects: [
      {
        id: "qh-institucional",
        clientId: "quick-house",
        title: "Filme institucional 2027",
        format: "Brand film, 2 min",
        contractRounds: 2,
        versions: [
          {
            n: 1,
            youtubeId: "a01rHmvCfN4",
            uploadedAt: daysAgo(9),
            note: "Primeiro corte, com trilha provisória e cor ainda sem tratamento final.",
            comments: [
              { id: "c1", t: 4, text: "Dá para abrir com a fachada antes do drone? Queremos a marca logo no começo.", author: "Mariana Souza", at: daysAgo(8, 3), done: true },
              { id: "c2", t: 21, text: "O nome do engenheiro está escrito errado na legenda: é Luís com S.", author: "Mariana Souza", at: daysAgo(8, 3), done: true },
              { id: "c3", t: 47, text: "Esse trecho ficou longo, pode cortar uns 3 segundos.", author: "Mariana Souza", at: daysAgo(8, 2), done: true },
            ],
            decision: { type: "refacao", by: "Mariana Souza", at: daysAgo(8, 2) },
          },
          {
            n: 2,
            youtubeId: "a01rHmvCfN4",
            uploadedAt: daysAgo(1),
            note: "Abertura com a fachada, legenda corrigida e o trecho da obra mais curto. Cor final aplicada.",
            comments: [],
          },
        ],
      },
      {
        id: "qh-teaser",
        clientId: "quick-house",
        title: "Teaser do lançamento",
        format: "Teaser cinematográfico, 30 s",
        contractRounds: 1,
        finalDriveUrl: "https://drive.google.com/",
        versions: [
          {
            n: 1,
            youtubeId: "_ijnZb_6aHA",
            uploadedAt: daysAgo(30),
            comments: [
              { id: "c4", t: 12, text: "Perfeito. Só subir um pouco a música aqui.", author: "Mariana Souza", at: daysAgo(29), done: true },
            ],
            decision: { type: "aprovado", by: "Mariana Souza", at: daysAgo(29) },
          },
        ],
      },
      {
        id: "tl-colecao",
        clientId: "termolar",
        title: "Coleção inverno",
        format: "Vídeo de produto, 1 min",
        contractRounds: 3,
        versions: [
          {
            n: 1,
            youtubeId: "_ijnZb_6aHA",
            uploadedAt: daysAgo(3),
            comments: [
              { id: "c5", t: 9, text: "A garrafa aparece com o reflexo da luz, dá para trocar o take?", author: "Ricardo Lima", at: daysAgo(2) },
              { id: "c6", t: 26, text: "Tirar a cartela do preço, ainda não está definido.", author: "Ricardo Lima", at: daysAgo(2) },
            ],
            decision: { type: "refacao", by: "Ricardo Lima", at: daysAgo(2) },
          },
        ],
      },
    ],
  };
}

function read(): PortalData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as PortalData;
  } catch {}
  return seedData();
}

const listeners = new Set<() => void>();
let cache: PortalData | null = null;

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const emit = () => listeners.forEach((l) => l());
const getData = () => (cache ??= read());
const getServerData = () => null;

export function usePortalData() {
  const data = useSyncExternalStore(subscribe, getData, getServerData);

  const update = useCallback((fn: (d: PortalData) => PortalData) => {
    cache = fn(structuredClone(getData()));
    localStorage.setItem(KEY, JSON.stringify(cache));
    emit();
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem(KEY);
    cache = seedData();
    emit();
  }, []);

  return { data, update, reset };
}

export type Session = { role: "cliente"; clientId: string } | { role: "admin" };

let sessionRaw: string | null | undefined;
let sessionObj: Session | null = null;

export function getSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw !== sessionRaw) {
      sessionRaw = raw;
      sessionObj = raw ? (JSON.parse(raw) as Session) : null;
    }
    return sessionObj;
  } catch {
    return null;
  }
}

export function setSession(s: Session | null) {
  if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else sessionStorage.removeItem(SESSION_KEY);
  emit();
}

/** undefined enquanto o navegador não respondeu (render no servidor). */
export function useSession(): Session | null | undefined {
  return useSyncExternalStore(subscribe, getSession, () => undefined);
}

export const uid = () => Math.random().toString(36).slice(2, 10);
