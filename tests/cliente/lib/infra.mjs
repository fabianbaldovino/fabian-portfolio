// Sobe e derruba o que a suíte precisa: emuladores do Firebase, servidor SMTP local e o site em modo dev.
// Nada aqui fala com o Firebase de produção.
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SMTPServer } from "smtp-server";
import { simpleParser } from "mailparser";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const OUT = path.join(ROOT, "tests/cliente/.resultado");
export const PORTS = { auth: 9099, firestore: 8080, smtp: 2525, web: 3100 };
export const PROJECT = "fabian-area-do-cliente";
export const WEB = `http://localhost:${PORTS.web}`;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const WIN = process.platform === "win32";
const children = [];

export function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host: "127.0.0.1" });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
  });
}

async function waitFor(check, what, ms = 180_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await sleep(500);
  }
  throw new Error(`Tempo esgotado esperando ${what}. Veja os logs em ${OUT}`);
}

function start(name, cmd, args, opts = {}) {
  mkdirSync(OUT, { recursive: true });
  const log = createWriteStream(path.join(OUT, `${name}.log`));
  const child = spawn(cmd, args, { cwd: ROOT, detached: !WIN, stdio: ["ignore", "pipe", "pipe"], ...opts });
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  child.on("error", (e) => log.write(String(e)));
  children.push(child);
  return child;
}

export function stopAll() {
  for (const c of children.splice(0)) {
    if (c.exitCode !== null) continue;
    try {
      if (WIN) spawnSync("taskkill", ["/pid", String(c.pid), "/T", "/F"], { stdio: "ignore" });
      else process.kill(-c.pid, "SIGTERM");
    } catch {
      /* já saiu */
    }
  }
}

export async function startEmulators() {
  for (const p of [PORTS.auth, PORTS.firestore]) {
    if (await portOpen(p)) throw new Error(`A porta ${p} já está em uso. Feche o outro emulador do Firebase e rode de novo.`);
  }
  if (spawnSync("java", ["-version"], { stdio: "ignore" }).status !== 0) {
    throw new Error("Os emuladores do Firebase precisam do Java. Instale o Java 21 (https://adoptium.net) e abra um terminal novo.");
  }
  const bin = process.env.FIREBASE_TOOLS_BIN;
  const args = ["emulators:start", "--only", "auth,firestore", "--project", PROJECT];
  const child = bin && existsSync(bin) ? start("emuladores", bin, args) : start("emuladores", "npx", ["-y", "firebase-tools@14", ...args], { shell: WIN });
  await waitFor(async () => {
    if (child.exitCode !== null) throw new Error(`Os emuladores não subiram. Veja ${path.join(OUT, "emuladores.log")}`);
    return (await portOpen(PORTS.auth)) && (await portOpen(PORTS.firestore));
  }, "os emuladores");
  await sleep(1500);
}

export async function startWeb() {
  if (await portOpen(PORTS.web)) throw new Error(`A porta ${PORTS.web} já está em uso.`);
  const env = {
    ...process.env,
    NEXT_PUBLIC_FIREBASE_EMULATOR: "1",
    SMTP_PASS: "teste-local",
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: String(PORTS.smtp),
    SMTP_USER: "contato@fabian.art.br",
    NOTIFY_TO: "contato@fabian.art.br",
    SITE_URL: "",
    VERCEL_ENV: "",
  };
  const next = path.join(ROOT, "node_modules/next/dist/bin/next");
  const child = start("site", process.execPath, [next, "dev", "--turbopack", "-p", String(PORTS.web)], { env });
  await waitFor(async () => {
    if (child.exitCode !== null) throw new Error("O site não subiu. Se há um `npm run dev` aberto nesta pasta, feche e rode de novo.");
    return portOpen(PORTS.web);
  }, "o site");
  // Compila as rotas antes, para o tempo de compilação não entrar nas medidas.
  for (const r of ["/cliente", "/cliente/painel", "/cliente/projetos", "/cliente/projetos/aquecimento", "/cliente/acao", "/api/cliente/aviso"]) {
    await fetch(WEB + r).catch(() => {});
  }
}

/* ---------- SMTP local ---------- */

export const mailbox = [];
let smtp = null;
let hung = null;

export async function smtpUp() {
  await smtpDown();
  smtp = new SMTPServer({
    disabledCommands: ["STARTTLS"],
    allowInsecureAuth: true,
    authOptional: true,
    onAuth: (_a, _s, cb) => cb(null, { user: "teste" }),
    onData(stream, session, cb) {
      simpleParser(stream).then((m) => {
        mailbox.push({
          rcpt: session.envelope.rcptTo.map((r) => r.address),
          to: m.to?.text ?? "",
          replyTo: m.replyTo?.text ?? "",
          subject: m.subject ?? "",
          html: m.html || "",
        });
        cb();
      }, cb);
    },
  });
  smtp.on("error", () => {});
  await new Promise((r) => smtp.listen(PORTS.smtp, "127.0.0.1", r));
}

export async function smtpDown() {
  if (smtp) await new Promise((r) => smtp.close(r));
  smtp = null;
  if (hung) {
    for (const s of hung.sockets) s.destroy();
    await new Promise((r) => hung.server.close(r));
  }
  hung = null;
}

/** Servidor que aceita a conexão e nunca responde. */
export async function smtpHang() {
  await smtpDown();
  const sockets = new Set();
  const server = net.createServer((s) => {
    sockets.add(s);
    s.on("error", () => {});
  });
  await new Promise((r) => server.listen(PORTS.smtp, "127.0.0.1", r));
  hung = { server, sockets };
}
