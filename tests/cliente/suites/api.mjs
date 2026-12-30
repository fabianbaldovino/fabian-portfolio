// A rota de e-mail e os links digitados, contra entradas erradas ou maliciosas.
import { readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { createUser, deleteUser, idToken, seed } from "../lib/firebase.mjs";
import { adminPanel, client, comment, decision, freshWorld, openProject, PASSWORD, project } from "../lib/cenario.mjs";
import { mailbox, ROOT, sleep, WEB } from "../lib/infra.mjs";

export const name = "API e links maliciosos";

const HOSTILE_URLS = [
  "javascript:alert(1)",
  "  JavaScript:alert(1)  ",
  "java\tscript:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "vbscript:msgbox(1)",
  "file:///etc/passwd",
  "http://drive.google.com/file/d/1",
  "https://",
  "drive",
  "   ",
];

export async function run(b, { browser, youtube }) {
  const c = await freshWorld();
  const other = await createUser("bia@cliente.test", PASSWORD);
  await createUser("sumiu@cliente.test", PASSWORD);
  await seed([
    [`clients/${other}`, { company: "Outra", contact: "Bia", email: "bia@cliente.test", createdAt: new Date() }],
    project("pa", c.uid),
    decision("pa", 1, c.uid),
    comment("pa", "k", c.uid),
    project("sem", c.uid),
  ]);
  const mine = await idToken(c.email, PASSWORD);
  const theirs = await idToken("bia@cliente.test", PASSWORD);
  const dead = await idToken("sumiu@cliente.test", PASSWORD);
  await deleteUser(dead);

  const call = async (body, token = mine, method = "POST") => {
    const r = await fetch(`${WEB}/api/cliente/aviso`, {
      method,
      headers: { "content-type": "application/json", ...(token === null ? {} : { authorization: `Bearer ${token}` }) },
      body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    return r.status;
  };
  const ok = { kind: "decisao", projectId: "pa", versionN: 1 };
  const start = mailbox.length;
  let cases = 0;
  const expect = async (label, list, statuses) => {
    const got = [];
    for (const item of list) got.push(await item());
    cases += list.length;
    b.check(`${label} (${list.length})`, got.every((s) => statuses.includes(s)), [...new Set(got)].join(", "));
  };

  await expect("sem token ou token vazio: recusado", [() => call(ok, null), () => call(ok, "")], [400, 401]);
  await expect("token inválido ou de conta apagada: 401", [() => call(ok, "lixo"), () => call(ok, "a.b.c"), () => call(ok, dead), () => call(ok, "x".repeat(5000))], [401]);
  await expect("outro cliente, ou cliente pedindo aviso de versão: 403", [() => call(ok, theirs), () => call({ ...ok, kind: "versao" }, mine), () => call({ ...ok, kind: "versao" }, theirs)], [403]);
  await expect("corpo que não é o esperado: 400", ["", "{", "null", "[]", "1", '"x"', "{}", '{"__proto__":{"kind":"decisao"}}', '{"kind":"decisao","projectId":"pa","versionN":NaN}'].map((x) => () => call(x)), [400]);
  await expect("versionN fora de 1..999 ou de outro tipo: 400", [-1, 0, 1.5, "1", null, true, [1], {}, 1000, 9999, 1e308].map((v) => () => call({ ...ok, versionN: v })), [400]);
  await expect("projectId inválido: 400", ["", "../pa", "a/b", "%2F..", "pa?x=1", "p".repeat(65), "ü", 123, {}, ["pa"], null].map((id) => () => call({ ...ok, projectId: id })), [400]);
  await expect("projeto ou decisão que não existem: 403", [() => call({ ...ok, projectId: "naoexiste" }), () => call({ ...ok, projectId: "sem" }), () => call({ ...ok, versionN: 999 })], [403]);
  await expect("kind desconhecido: 400", ["", "Decisao", "x", 1, null].map((k) => () => call({ ...ok, kind: k })), [400]);
  await expect("outros métodos: 405", [() => call(ok, mine, "GET"), () => call(ok, mine, "PUT"), () => call(ok, mine, "DELETE")], [405]);
  await expect("corpo de 2 MB: recusado sem erro interno", [() => call({ ...ok, projectId: "x".repeat(2_000_000) })], [400, 413]);

  let seedN = 7;
  const rnd = (n) => (seedN = (seedN * 48271) % 2147483647) % n;
  const junk = () => [undefined, null, -5, 0, 1, 2.5, 1e99, "", "pa", "../", "a".repeat(rnd(200)), "💥", [], {}, true][rnd(15)];
  const statuses = {};
  for (let i = 0; i < 400; i++) {
    const s = await call({ kind: [junk(), "decisao", "versao"][rnd(3)], projectId: junk(), versionN: junk() }, [mine, theirs, "lixo", ""][rnd(4)]);
    statuses[s] = (statuses[s] ?? 0) + 1;
  }
  cases += 400;
  b.check("400 envios aleatórios: nenhum erro interno (5xx)", !Object.keys(statuses).some((s) => s >= 500), JSON.stringify(statuses));
  await sleep(1000);
  const leaked = mailbox.slice(start);
  b.check("nenhuma entrada inválida gerou e-mail indevido", leaked.every((m) => m.subject.startsWith("Refação pedida: Copelmi")) && leaked.length <= 1, `${leaked.length} e-mails`);
  const n = mailbox.length;
  await call(ok);
  await sleep(800);
  b.check("depois do bombardeio, o aviso legítimo sai uma vez no total", mailbox.length - start === 1, `${mailbox.length - n} agora`);
  b.number("requisições à rota", cases + 1);

  // Token vencido: o emulador não confere a validade como o Google; registramos o que ele faz.
  const [h, payload] = mine.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url"));
  const expired = `${h}.${Buffer.from(JSON.stringify({ ...claims, iat: claims.iat - 7200, exp: claims.exp - 7200 })).toString("base64url")}.`;
  const status = await call(ok, expired);
  b.number("token vencido no emulador", status === 401 || status === 403 ? `recusado (${status})` : `o emulador aceita (${status}); em produção quem recusa é o Google, não testado aqui`);

  // Validadores de link, direto do código do site.
  const source = readFileSync(path.join(ROOT, "src/lib/portal/types.ts"), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { httpsUrl, parseYoutubeId } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
  const passed = HOSTILE_URLS.filter((u) => httpsUrl(u) !== null);
  b.check(`links finais perigosos recusados (${HOSTILE_URLS.length})`, passed.length === 0, passed.join(" "));
  const id = "a01rHmvCfN4";
  const good = [id, `https://www.youtube.com/watch?v=${id}`, `https://m.youtube.com/watch?app=desktop&v=${id}&t=3`, `https://youtu.be/${id}?si=x`, `https://youtube.com/shorts/${id}`, `https://www.youtube.com/embed/${id}`, `https://youtube.com/live/${id}`, `https://studio.youtube.com/video/${id}/edit`, `  ${id}  `];
  const bad = ["", "abc", "https://vimeo.com/123456", `https://youtu.be/${id}xx`, "https://youtube.com/watch?rv=abcdefghijk", "javascript:alert(1)", "https://youtube.com/@FabianBaldovino9"];
  b.check(`formatos de link do YouTube aceitos (${good.length})`, good.every((u) => parseYoutubeId(u) === id));
  b.check(`links que não são vídeo recusados (${bad.length})`, bad.every((u) => parseYoutubeId(u) === null), bad.filter((u) => parseYoutubeId(u)).join(" "));

  // Na tela: o painel não salva, e um link perigoso já gravado não vira botão.
  await seed([
    project("fim", c.uid, { title: "Entrega", createdAt: new Date(Date.now() + 60_000) }),
    ...HOSTILE_URLS.slice(0, 7).map((u, i) => project(`x${i}`, c.uid, { title: `Ruim ${i}`, finalDriveUrl: u })).flatMap((p, i) => [p, decision(`x${i}`, 1, c.uid, "aprovado")]),
  ]);
  const admin = await adminPanel(browser, { youtube });
  const field = admin.page.getByPlaceholder("https://drive.google.com/…");
  await admin.page.getByRole("heading", { name: "Entrega" }).waitFor();
  const save = admin.page.getByRole("button", { name: "Salvar" });
  const enabled = [];
  for (const u of HOSTILE_URLS.filter((x) => x.trim())) {
    await field.fill(u);
    if (await save.isEnabled()) enabled.push(u);
  }
  b.check("painel não deixa salvar link perigoso", enabled.length === 0, enabled.join(" "));
  const ana = await client(browser, { youtube });
  const hrefs = [];
  for (let i = 0; i < 7; i++) {
    await openProject(ana, `x${i}`);
    await ana.page.getByText("Aprovada por").waitFor();
    hrefs.push(...(await ana.page.locator("aside a").evaluateAll((l) => l.map((a) => a.getAttribute("href")))));
  }
  b.check("link perigoso gravado direto no banco não vira botão para o cliente", hrefs.every((u) => u.startsWith("https://")), hrefs.filter((u) => !u.startsWith("https://")).join(" "));
  b.check("nenhum alerta ou exceção", admin.errors.length + ana.errors.length === 0, [...admin.errors, ...ana.errors].join(" | "));
}
