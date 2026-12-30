// Montagem de cenários e leitura da sala de revisão, usados por várias baterias.
import { ADMIN, createAdmin, createUser, seed, wipe } from "./firebase.mjs";
import { login, person, WEB } from "./browser.mjs";

export const LONG_VIDEO = "a01rHmvCfN4";
export const SHORT_VIDEO = "_ijnZb_6aHA";
export const PASSWORD = "senha-cliente-teste";

export const version = (n, youtubeId, extra = {}) => ({ n, youtubeId, uploadedAt: new Date().toISOString(), ...extra });

export async function freshWorld({ company = "Copelmi", contact = "Ana Prado", email = "ana@cliente.test" } = {}) {
  await wipe();
  await createAdmin();
  const uid = await createUser(email, PASSWORD);
  await seed([[`clients/${uid}`, { company, contact, email, createdAt: new Date() }]]);
  return { uid, email, contact, company };
}

export const project = (id, clientId, extra = {}) => [
  `projects/${id}`,
  { clientId, title: "Filme de teste", format: "Brand film", contractRounds: 2, versions: [version(1, LONG_VIDEO)], createdAt: new Date(), ...extra },
];

export const comment = (projectId, id, authorUid, extra = {}) => [
  `projects/${projectId}/comments/${id}`,
  { versionN: 1, t: 1, text: "ajuste", authorUid, authorName: "Ana Prado", at: new Date(), ...extra },
];

export const decision = (projectId, n, byUid, type = "refacao", extra = {}) => [
  `projects/${projectId}/decisions/${n}`,
  { versionN: n, type, by: "Ana Prado", byUid, at: new Date(), extra: false, ...extra },
];

export async function adminPanel(browser, options) {
  const p = await person(browser, options);
  await login(p, ADMIN.email, ADMIN.password, "painel");
  return p;
}

export async function client(browser, options, email = "ana@cliente.test") {
  const p = await person(browser, options);
  await login(p, email, PASSWORD, "projetos");
  return p;
}

export const openProject = (p, id) => p.page.goto(`${WEB}/cliente/projetos/${id}`);

/* ---------- Sala de revisão ---------- */

export const seconds = (label) => label.split(":").reduce((acc, x) => acc * 60 + Number(x), 0);

export function room(page) {
  const video = page.locator('section[aria-label="Vídeo"]');
  const aside = page.locator('aside[aria-label="Comentários"]');
  const clock = video.locator("span.w-12");
  const bar = video.locator("div.cursor-pointer");
  const frame = video.locator("[data-fake-yt], iframe");
  return {
    video,
    aside,
    bar,
    frame,
    textarea: aside.locator("textarea"),
    items: aside.locator("ol li:has(button)"),
    markers: bar.locator("button"),
    time: async () => seconds(await clock.first().innerText()),
    durationLabel: () => clock.nth(1).innerText(),
    async ready() {
      await clock.nth(1).filter({ hasText: /\d\d:\d\d/ }).waitFor({ timeout: 45_000 });
      return seconds(await clock.nth(1).innerText());
    },
    async seek(t, duration) {
      const box = await bar.boundingBox();
      await bar.click({ position: { x: Math.min(box.width - 1, (box.width * (t + 0.4)) / duration), y: box.height / 2 } });
      await page.waitForTimeout(500);
    },
    /** O tempo anda (tocando) ou fica parado (pausado)? Funciona com o player real e o simulado. */
    async advancing(wait = 2200) {
      const a = await this.time();
      await page.waitForTimeout(wait);
      return (await this.time()) - a >= 1;
    },
  };
}
