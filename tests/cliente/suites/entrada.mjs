// Como se entra: link direto do projeto, Sair, botão Google, menu do site e o link que o painel copia.
import path from "node:path";
import { chromium } from "playwright";
import { GoogleAuthProvider, getAdditionalUserInfo, signInWithCredential } from "firebase/auth";
import { createUser, sdk, seed } from "../lib/firebase.mjs";
import { adminPanel, freshWorld, PASSWORD, project } from "../lib/cenario.mjs";
import { person } from "../lib/browser.mjs";
import { OUT, WEB } from "../lib/infra.mjs";

export const name = "Entrada (link direto, Google, menu)";

const fill = async (page, email) => {
  await page.fill("input[type=email]", email);
  await page.fill("input[type=password]", PASSWORD);
  await page.click("button[type=submit]");
};

export async function run(b, { browser, youtube }) {
  const c = await freshWorld();
  const bia = await createUser("bia@cliente.test", PASSWORD);
  await seed([
    [`clients/${bia}`, { company: "Outra", contact: "Bia", email: "bia@cliente.test", createdAt: new Date() }],
    project("direto", c.uid, { title: "Filme do link" }),
  ]);

  // Link do projeto sem estar logado: entra e volta para o projeto.
  const ana = await person(browser, { youtube });
  const p = ana.page;
  await p.goto(`${WEB}/cliente/projetos/direto`);
  await p.waitForURL("**/cliente?volta=**");
  await fill(p, c.email);
  await p.waitForURL("**/cliente/projetos/direto");
  await p.getByRole("heading", { name: "Filme do link" }).waitFor();
  b.check("link do projeto: depois do login cai no projeto", true);
  await p.goto(`${WEB}/cliente/projetos/direto`);
  await p.getByRole("heading", { name: "Filme do link" }).waitFor();
  b.check("segunda visita: o link abre direto, sem pedir login", p.url().endsWith("/cliente/projetos/direto"));

  await p.getByRole("button", { name: "Sair" }).click();
  await p.waitForURL(`${WEB}/cliente`);
  await p.waitForTimeout(1500);
  b.check("Sair não guarda o projeto para o próximo login", p.url() === `${WEB}/cliente`, p.url().replace(WEB, ""));

  for (const bad of ["https://exemplo.com/x", "//exemplo.com", "/cliente/projetos/../painel", "javascript:alert(1)"]) {
    await p.goto(`${WEB}/cliente?volta=${encodeURIComponent(bad)}`);
    await fill(p, c.email);
    await p.waitForURL("**/cliente/projetos");
    await p.getByRole("button", { name: "Sair" }).click();
    await p.waitForURL(`${WEB}/cliente`);
  }
  b.check("endereço de volta de fora do site ou inválido é ignorado", p.url().startsWith(WEB));

  // Painel: copiar o link do projeto.
  const admin = await adminPanel(browser, { youtube });
  await admin.context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await admin.page.getByRole("button", { name: "Copiar link para o cliente" }).click();
  const copied = await admin.page.evaluate(() => navigator.clipboard.readText());
  b.check("painel copia o link do projeto", copied === `${WEB}/cliente/projetos/direto`, copied.replace(WEB, ""));

  // Conta Google sobre a conta que o cadastro criou: tem de ser a mesma conta.
  const carla = await createUser("carla@gmail.com", "senha-que-ninguem-sabe");
  await seed([[`clients/${carla}`, { company: "Gmail Co", contact: "Carla", email: "carla@gmail.com", createdAt: new Date() }]]);
  const s = await sdk(c.email, PASSWORD);
  await s.auth.signOut();
  const asGoogle = (email) => signInWithCredential(s.auth, GoogleAuthProvider.credential(JSON.stringify({ sub: `g-${email}`, email, email_verified: true })));
  const linked = await asGoogle("carla@gmail.com");
  b.check("Google com o e-mail cadastrado entra na mesma conta", linked.user.uid === carla && !getAdditionalUserInfo(linked).isNewUser);
  await s.auth.signOut();
  const stranger = await asGoogle("estranho@gmail.com");
  b.check("Google com e-mail não cadastrado é reconhecido como conta nova", getAdditionalUserInfo(stranger).isNewUser);
  await stranger.user.delete();
  await s.close();

  // O botão na tela, com a janela do Google do emulador. O Firebase carrega um script de
  // apis.google.com mesmo no emulador; sem acesso a ele, esta parte fica sem teste.
  const extra = [];
  const probe = await person(browser, { youtube });
  const reachable = await probe.page.goto("https://apis.google.com/js/api.js").then((r) => r.ok(), () => false);
  await probe.context.close();
  // O navegador reduzido do Playwright não conclui essa janela; usa o Chromium completo.
  if (reachable) await popup(await chromium.launch({ channel: "chromium", headless: true }));
  else b.number("Janela do Google", "NÃO TESTADA (sem acesso a apis.google.com)");

  async function popup(full) {
    const google = async (email) => {
      const g = await person(full, { youtube });
      await g.page.goto(`${WEB}/cliente/projetos/direto`);
      await g.page.waitForURL("**/cliente?volta=**");
      const opened = g.page.waitForEvent("popup");
      await g.page.getByRole("button", { name: "Entrar com Google" }).click();
      const popup = await opened;
      await popup.getByRole("button", { name: /Add new account/i }).click();
      await popup.locator("#email-input").fill(email);
      await popup.locator("#display-name-input").fill("Teste");
      await popup.getByRole("button", { name: /Sign in with Google/i }).click();
      return g;
    };
    const stray = await google("outro.estranho@gmail.com");
    await stray.page.getByText("não está cadastrado").waitFor();
    b.check("botão Google com e-mail desconhecido: avisa e fica na tela de entrada", stray.page.url().includes("/cliente?volta="));

    const dora = await createUser("dora@gmail.com", "senha-que-ninguem-sabe");
    await seed([
      [`clients/${dora}`, { company: "Dora Filmes", contact: "Dora", email: "dora@gmail.com", createdAt: new Date() }],
      project("dela", dora, { title: "Filme da Dora" }),
    ]);
    const g = await google("dora@gmail.com");
    await g.page.waitForURL("**/cliente/projetos/direto", { timeout: 30_000 });
    await g.page.getByText("Projeto não encontrado").waitFor();
  b.check("botão Google volta para o link aberto (projeto de outro continua fechado)", true);
    await g.page.goto(`${WEB}/cliente/projetos/dela`);
    await g.page.getByRole("heading", { name: "Filme da Dora" }).waitFor();
    b.check("cliente do Google vê o próprio projeto", true);
    extra.push(stray, g);
    await full.close();
  }

  // Menu do site.
  const visitor = await person(browser, { youtube });
  const v = visitor.page;
  for (const width of [1024, 1280, 1440]) {
    await v.setViewportSize({ width, height: 700 });
    await v.goto(WEB);
    const link = v.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Área do cliente" });
    await link.waitFor();
    const box = await link.boundingBox();
    const size = await v.evaluate(() => ({ w: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    await v.screenshot({ path: path.join(OUT, `menu-${width}.png`), clip: { x: 0, y: 0, width, height: 90 } });
    b.check(`menu em ${width}px: o link cabe numa linha`, box.x + box.width <= width && box.height < 30 && size.w <= size.c, `altura ${Math.round(box.height)}px`);
  }
  await v.setViewportSize({ width: 390, height: 844 });
  await v.goto(WEB);
  await v.getByRole("button", { name: "Menu" }).click();
  await v.screenshot({ path: path.join(OUT, "menu-celular.png") });
  await v.locator("#sala-menu").getByRole("link", { name: "Área do cliente" }).click();
  await v.waitForURL("**/cliente");
  b.check("no celular o menu leva à área do cliente", true);

  // Chegar pelo menu tem de carregar a página inteira: /cliente tem regras de segurança próprias,
  // e a navegação interna do Next manteria as do resto do site, que bloqueiam o login.
  await v.fill("input[type=email]", c.email);
  await v.fill("input[type=password]", PASSWORD);
  await v.click("button[type=submit]");
  const entered = await v.waitForURL("**/cliente/projetos", { timeout: 20_000 }).then(() => true, () => false);
  b.check("vindo pelo menu, o login funciona", entered);

  const all = [ana, admin, visitor, ...extra];
  b.check("sem exceções nas telas", all.every((x) => x.errors.length === 0), all.flatMap((x) => x.errors).slice(0, 3).join(" | "));
}
