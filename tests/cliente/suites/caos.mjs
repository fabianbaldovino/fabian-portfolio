// E-mail fora do ar, YouTube fora do ar e dedo nervoso.
import { idToken, list, read, seed, until } from "../lib/firebase.mjs";
import { adminPanel, client, decision, freshWorld, openProject, PASSWORD, project, room, version, LONG_VIDEO, SHORT_VIDEO } from "../lib/cenario.mjs";
import { mailbox, sleep, smtpDown, smtpHang, smtpUp, WEB } from "../lib/infra.mjs";

export const name = "Falhas e caos";

export async function run(b, { browser, youtube }) {
  const c = await freshWorld();
  await seed([
    project("sem-email", c.uid),
    project("api", c.uid),
    decision("api", 1, c.uid),
    project("trava", c.uid),
    decision("trava", 1, c.uid),
    project("video", c.uid, { versions: [version(1, LONG_VIDEO), version(2, SHORT_VIDEO)] }),
    project("enter", c.uid),
    project("apagar", c.uid, { title: "Projeto para apagar" }),
    decision("apagar", 1, c.uid),
  ]);
  const ana = await client(browser, { youtube });
  const p = ana.page;
  const token = await idToken(c.email, PASSWORD);
  const post = async (projectId) => {
    const t = Date.now();
    const r = await fetch(`${WEB}/api/cliente/aviso`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ kind: "decisao", projectId, versionN: 1 }) });
    return { status: r.status, body: await r.json(), s: ((Date.now() - t) / 1000).toFixed(1) };
  };

  // Servidor de e-mail caído.
  await smtpDown();
  await openProject(ana, "sem-email");
  await p.getByRole("button", { name: "Aprovar a V1" }).click();
  await p.getByRole("dialog").getByRole("checkbox").check();
  const answered = p.waitForResponse("**/api/cliente/aviso");
  await p.getByRole("dialog").getByRole("button", { name: "Aprovar" }).click();
  const status = (await answered).status();
  b.check("SMTP caído: a rota responde 502", status === 502, status);
  b.check("SMTP caído: a aprovação fica gravada", (await until(() => read("projects/sem-email/decisions/1"))).type === "aprovado");
  b.check("SMTP caído: o cliente vê a aprovação, sem erro na tela", (await p.getByText("Aprovada por").isVisible()) && (await p.getByRole("alert").filter({ hasText: /./ }).count()) === 0);
  const down = await post("api");
  b.check("SMTP caído, chamada direta: 502 com ok:false", down.status === 502 && down.body.ok === false, `${down.status} em ${down.s} s`);
  await smtpUp();
  const n = mailbox.length;
  const again = await post("api");
  b.number("depois que o e-mail volta, o aviso perdido", again.body.sent ? "é reenviado" : "não é reenviado (fica registrado no painel)");
  b.check("voltar o e-mail não gera duplicata", mailbox.length - n <= 1);

  await smtpHang();
  const hung = await post("trava");
  b.check("SMTP que não responde: desiste sozinho com 502", hung.status === 502 && Number(hung.s) < 30, `${hung.s} s`);
  await smtpUp();

  // Script do YouTube fora do ar.
  const block = (route) => route.abort();
  await ana.context.route("https://www.youtube.com/iframe_api", block);
  await openProject(ana, "video");
  const r = room(p);
  const alert = p.getByText("Não foi possível carregar o vídeo");
  await alert.waitFor();
  b.check("YouTube bloqueado: aparece o aviso no lugar do vídeo", await alert.isVisible());
  await r.textarea.click();
  await r.textarea.fill("Comentário mesmo sem vídeo");
  await r.textarea.press("Enter");
  await r.items.first().waitFor();
  b.check("YouTube bloqueado: a tela continua funcionando", (await r.items.count()) === 1);
  await ana.context.unroute("https://www.youtube.com/iframe_api", block);
  await p.getByRole("tab", { name: /^V1/ }).click();
  b.check("YouTube volta: o player carrega ao trocar de versão, sem recarregar a página", (await r.ready()) > 0);

  // Enter sem dó.
  await openProject(ana, "enter");
  await r.ready();
  const count = async () => (await list("projects/enter/comments")).length;
  await r.textarea.click();
  await r.textarea.fill("Apertei Enter 40 vezes");
  for (let i = 0; i < 40; i++) await p.keyboard.press("Enter");
  await sleep(2000);
  b.check("40 Enters seguidos: 1 comentário", (await count()) === 1, `${await count()}`);
  await r.textarea.fill("Segurei o Enter");
  for (let i = 0; i < 30; i++) await p.keyboard.down("Enter");
  await p.keyboard.up("Enter");
  await sleep(2000);
  b.check("Enter segurado (30 repetições): 1 comentário", (await count()) === 2, `${(await count()) - 1}`);
  await r.textarea.fill("Três cliques no botão");
  await r.aside.getByRole("button", { name: "Comentar" }).click({ clickCount: 3 });
  await sleep(2000);
  b.check("três cliques em Comentar: 1 comentário", (await count()) === 3, `${(await count()) - 2}`);
  const t0 = Date.now();
  for (let i = 0; i < 40; i++) {
    await r.textarea.fill(`rápido ${i}`);
    await p.keyboard.press("Enter");
  }
  await until(count, (x) => x >= 43).catch(() => {});
  await sleep(1500);
  const texts = (await list("projects/enter/comments")).map((x) => x.text);
  b.check("40 comentários diferentes em sequência: 40 gravados, nenhum repetido", texts.length === 43 && new Set(texts).size === 43, `${texts.length - 3} em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await r.textarea.fill("   ");
  await p.keyboard.press("Enter");
  await sleep(1000);
  b.check("comentário só com espaços não grava", (await count()) === 43);
  await r.textarea.fill("linha um");
  await p.keyboard.press("Shift+Enter");
  await p.keyboard.type("linha dois");
  await sleep(500);
  b.check("Shift+Enter quebra a linha em vez de enviar", (await count()) === 43 && (await r.textarea.inputValue()).includes("\n"));
  // Apagar projeto pelo painel, com o cliente olhando para ele.
  await openProject(ana, "apagar");
  await p.getByRole("heading", { name: "Projeto para apagar" }).waitFor();
  const admin = await adminPanel(browser, { youtube });
  const a = admin.page;
  const item = a.locator("li button", { hasText: "Projeto para apagar" });
  await item.click();
  await a.getByRole("button", { name: "Apagar projeto" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
  b.check("Cancelar não apaga o projeto", (await item.count()) === 1);
  await a.getByRole("button", { name: "Apagar projeto" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Apagar projeto" }).click();
  await p.getByText("Projeto não encontrado").waitFor();
  await item.waitFor({ state: "detached" });
  const left = (await list("projects")).map((x) => x.id ?? x.name ?? "");
  b.check("projeto apagado some do painel e do cliente", (await item.count()) === 0, left.join(","));
  b.check("o registro da decisão continua guardado", (await read("projects/apagar/decisions/1"))?.type === "refacao");
  b.check("sem exceções na tela", ana.errors.length === 0 && admin.errors.length === 0, [...ana.errors, ...admin.errors].slice(0, 3).join(" | "));
}
