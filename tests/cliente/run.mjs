// Suíte de testes e estresse da área do cliente. Roda só contra emuladores e servidor de e-mail locais.
//   npm run test:cliente                     tudo, com o player simulado se o YouTube estiver bloqueado
//   npm run test:cliente:youtube             só vídeo, com o YouTube real e o navegador na tela
//   node tests/cliente/run.mjs --only=video,caos --youtube=fake --ver
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { OUT, smtpDown, smtpUp, startEmulators, startWeb, stopAll, WEB } from "./lib/infra.mjs";
import { escapes, launch } from "./lib/browser.mjs";
import { Battery, markdown } from "./lib/report.mjs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const headed = process.argv.includes("--ver");
let youtube = arg("youtube", "auto");
const only = arg("only", "regras,entrada,video,carga,concorrencia,api,caos").split(",");

/** Só conta como disponível se um player de verdade ficar pronto (a API pode carregar e o vídeo estar bloqueado). */
async function youtubeReachable() {
  const browser = await launch({ youtube: "real" });
  try {
    const page = await browser.newPage();
    await page.goto(`${WEB}/cliente`);
    await page.addScriptTag({ url: "https://www.youtube.com/iframe_api" });
    await page.waitForFunction(() => window.YT && window.YT.Player, null, { timeout: 10_000 });
    return await page.evaluate(
      () =>
        new Promise((resolve) => {
          const el = document.body.appendChild(document.createElement("div"));
          setTimeout(() => resolve(false), 12_000);
          new window.YT.Player(el, {
            videoId: "a01rHmvCfN4",
            host: "https://www.youtube-nocookie.com",
            events: { onReady: (e) => resolve(e.target.getDuration() > 0) },
          });
        }),
    );
  } catch {
    return false;
  } finally {
    await browser.close();
  }
}

for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => (stopAll(), process.exit(130)));

const started = Date.now();
const batteries = [];
let browser;
try {
  console.log("Subindo emuladores, e-mail local e site…");
  await startEmulators();
  await smtpUp();
  await startWeb();
  if (youtube !== "fake") {
    const ok = await youtubeReachable();
    if (youtube === "real" && !ok) throw new Error("O YouTube não abriu neste computador. Confira a rede ou o bloqueador e rode de novo.");
    youtube = ok ? "real" : "fake";
  }
  console.log(`Player: ${youtube === "real" ? "YouTube real" : "simulado (YouTube não usado)"}`);
  browser = await launch({ youtube, headed });

  for (const key of only) {
    const suite = await import(`./suites/${key}.mjs`);
    const b = new Battery(suite.name);
    console.log(`\n== ${suite.name}`);
    await smtpUp();
    await b.step("a bateria terminou sem erro inesperado", () => suite.run(b, { browser, youtube }));
    for (const context of browser.contexts()) await context.close();
    b.close();
    batteries.push(b);
  }
} catch (e) {
  console.error(`\n${e.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  await smtpDown();
  stopAll();
}

if (batteries.length) {
  const total = batteries.reduce((n, b) => n + b.checks.length, 0);
  const failed = batteries.reduce((n, b) => n + b.failed, 0);
  const meta =
    `${new Date().toLocaleString("pt-BR")} · player ${youtube === "real" ? "YouTube real" : "simulado"} · ` +
    `${total} verificações, ${failed} falhas, ${((Date.now() - started) / 1000).toFixed(0)} s · ` +
    `requisições ao Firebase real: ${escapes.realFirebase}`;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, "relatorio.md"), markdown(batteries, meta));
  console.log(`\n${meta}\nRelatório: ${path.join(OUT, "relatorio.md")}`);
  process.exitCode = failed || escapes.realFirebase ? 1 : process.exitCode;
}
process.exit(process.exitCode ?? 0);
