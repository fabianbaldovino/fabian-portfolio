import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { PORTS, WEB } from "./infra.mjs";

const FAKE = readFileSync(new URL("./youtube-falso.js", import.meta.url), "utf8");
const REAL_FIREBASE = /^https?:\/\/([a-z0-9-]+\.)*(firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|firebaseapp\.com|firebaseio\.com)\//;

export const escapes = { realFirebase: 0 };

export function launch({ youtube, headed }) {
  return chromium.launch({
    headless: !headed,
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
    args: youtube === "real" ? ["--autoplay-policy=no-user-gesture-required"] : [],
  });
}

/** Uma pessoa num navegador próprio. errors junta exceções da página e caixas de alerta (sinal de XSS). */
export async function person(browser, { youtube, viewport = { width: 1440, height: 900 } }) {
  const context = await browser.newContext({ viewport, locale: "pt-BR" });
  context.setDefaultTimeout(30_000);
  await context.route(REAL_FIREBASE, (route) => {
    escapes.realFirebase++;
    return route.abort();
  });
  await context.route(/va\.vercel-scripts\.com|vitals\.vercel-insights\.com|_vercel\/insights/, (route) => route.abort());
  if (youtube === "fake") {
    await context.route("https://www.youtube.com/iframe_api", (route) => route.fulfill({ contentType: "text/javascript", body: FAKE }));
  }
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`exceção: ${e.message}`));
  page.on("dialog", (d) => {
    errors.push(`alerta na tela: ${d.message()}`);
    d.dismiss().catch(() => {});
  });
  return { context, page, errors };
}

export async function login(p, email, password, destination) {
  await p.page.goto(`${WEB}/cliente`);
  await p.page.fill("input[type=email]", email);
  await p.page.fill("input[type=password]", password);
  await p.page.click("button[type=submit]");
  await p.page.waitForURL(`**/cliente/${destination}`, { timeout: 60_000 });
}

export { PORTS, WEB };
