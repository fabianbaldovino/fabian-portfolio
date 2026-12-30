// Painel e sala de revisão cheios: 25 clientes, 60 projetos, centenas de comentários e textos hostis.
import path from "node:path";
import { createAdmin, createUser, idToken, ADMIN, seed, wipe } from "../lib/firebase.mjs";
import { adminPanel, client, comment, decision, openProject, PASSWORD, project, room, version, LONG_VIDEO } from "../lib/cenario.mjs";
import { mailbox, OUT, sleep, WEB } from "../lib/infra.mjs";

export const name = "Carga e textos hostis";

export const XSS = "<img src=x onerror=alert(1)>";
const SCRIPT = "\"><script>alert(2)</script>";
const UNBROKEN = "Supercalifragilistico".repeat(8);
const TEXTS = [
  "a".repeat(2000),
  "ç".repeat(2000),
  "🎬".repeat(1000),
  XSS,
  SCRIPT,
  "Ação, coração, pão-de-ló: “aspas”, ñ, ü, ß e 👨‍👩‍👧 na mesma linha.",
  `https://exemplo.com/${"caminho".repeat(60)}`,
  "Trocar a trilha do final.",
];

/** Nada pode passar da largura da tela. Devolve os primeiros elementos que passam. */
const overflow = (page) =>
  page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    return [...document.querySelectorAll("header *, main *")]
      .filter((el) => el.getBoundingClientRect().width && el.getBoundingClientRect().right > w + 1)
      .slice(0, 3)
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").slice(0, 25)}"`);
  });
const injected = (page) => page.evaluate(() => document.querySelectorAll('img[src="x"], main script').length);

async function layout(b, p, screen) {
  for (const [label, size] of [
    ["computador", { width: 1440, height: 900 }],
    ["celular", { width: 390, height: 844 }],
  ]) {
    await p.page.setViewportSize(size);
    await p.page.waitForTimeout(500);
    const bad = await overflow(p.page);
    b.check(`${screen} no ${label}: nada estoura a largura`, bad.length === 0, bad.join("; "));
    await p.page.screenshot({ path: path.join(OUT, `carga-${screen.replace(/\W+/g, "-")}-${label}.png`) });
  }
  await p.page.setViewportSize({ width: 1440, height: 900 });
}

const timed = async (fn) => {
  const t = Date.now();
  await fn();
  return `${((Date.now() - t) / 1000).toFixed(1)} s`;
};

export async function run(b, { browser, youtube }) {
  const options = { youtube };
  await wipe();
  await createAdmin();
  const names = Array.from({ length: 25 }, (_, i) => ({ company: `Cliente ${i + 1} Ltda.`, contact: `Pessoa ${i + 1}`, email: `c${i}@carga.test` }));
  Object.assign(names[0], { company: `${XSS} S.A.`, contact: SCRIPT });
  names[2].company = "Indústria de Máquinas São João do Açaí Ltda. 🏭";
  names[3].contact = "A".repeat(120);
  names[4].company = "B".repeat(120);

  const seeding = await timed(async () => {
    for (let i = 0; i < names.length; i += 5) {
      await Promise.all(names.slice(i, i + 5).map(async (c) => (c.uid = await createUser(c.email, PASSWORD))));
    }
    const docs = names.map((c) => [`clients/${c.uid}`, { company: c.company, contact: c.contact, email: c.email, createdAt: new Date() }]);
    const titles = [`${XSS} Aprovação`, "Lote grande\r\nBcc: intruso@x.test", "Coração, ação e pão 🎬🎥 ñ ü ß", UNBROKEN];
    for (let i = 0; i < 60; i++) {
      const owner = names[i % names.length];
      const id = `p${i}`;
      docs.push(
        project(id, owner.uid, {
          title: titles[i] ?? `Filme ${i + 1}`,
          format: i === 0 ? XSS : i === 3 ? UNBROKEN : "Brand film, 90 s",
          createdAt: new Date(Date.now() - i * 60_000),
          versions: [version(1, LONG_VIDEO, i === 0 || i === 1 ? { note: `${XSS} ${UNBROKEN}` } : {})],
        }),
      );
      const count = i === 0 ? 120 : i === 1 ? 350 : 5;
      for (let k = 0; k < count; k++) {
        docs.push(comment(id, `k${k}`, owner.uid, { t: k * 1.5, text: i === 1 ? `Comentário ${k + 1}` : TEXTS[k % TEXTS.length], authorName: owner.contact }));
      }
      if (i === 0) docs.push(decision(id, 1, owner.uid, "refacao", { by: owner.contact }));
      else if (i % 3 === 0) docs.push(decision(id, 1, owner.uid, i % 2 ? "aprovado" : "refacao", { by: owner.contact }));
    }
    await seed(docs);
    b.number("volume", `25 clientes, 60 projetos, ${docs.filter(([p]) => p.includes("/comments/")).length} comentários`);
  });
  b.number("tempo para popular o banco", seeding);

  const admin = await adminPanel(browser, options);
  const a = admin.page;
  b.number("painel com 60 projetos na tela", await timed(() => a.locator("li button", { hasText: "refações" }).nth(59).waitFor()));
  b.number("lista de 120 comentários pedidos aberta no painel", await timed(() => a.locator("input[type=checkbox]").nth(119).waitFor()));
  b.check("painel: 60 projetos listados", (await a.locator("li button", { hasText: "refações" }).count()) === 60);
  b.check("painel: texto hostil não vira HTML", (await injected(a)) === 0);
  await layout(b, admin, "painel");

  const c0 = await client(browser, options, names[0].email);
  await c0.page.locator("main ol li").first().waitFor();
  await layout(b, c0, "lista do cliente");
  await openProject(c0, "p0");
  const r0 = room(c0.page);
  b.number("sala com 120 comentários (textos de 2.000 caracteres)", await timed(() => r0.items.nth(119).waitFor()));
  b.check("sala: 120 comentários e 120 marcadores", (await r0.items.count()) === 120 && (await r0.ready()) > 0 && (await r0.markers.count()) === 120);
  b.check("sala: texto hostil não vira HTML", (await injected(c0.page)) === 0);
  await layout(b, c0, "sala de revisão");

  const c3 = await client(browser, options, names[3].email);
  await openProject(c3, "p3");
  await room(c3.page).items.first().waitFor();
  await layout(b, c3, "sala com nomes sem espaço");

  const c1 = await client(browser, options, names[1].email);
  await openProject(c1, "p1");
  const r1 = room(c1.page);
  b.number("sala com 350 comentários", await timed(() => r1.items.nth(349).waitFor()));
  await r1.ready();
  await r1.textarea.click();
  await r1.textarea.fill("Mais um, com 350 já na tela");
  b.number("novo comentário aparecer com 350 na tela", await timed(async () => {
    await r1.textarea.press("Enter");
    await r1.items.nth(350).waitFor();
  }));
  await c1.page.getByRole("button", { name: /pedido de refação/ }).click();
  const before = mailbox.length;
  await c1.page.getByRole("dialog").getByRole("button", { name: "Enviar pedido" }).click();
  for (let i = 0; i < 100 && mailbox.length === before; i++) await sleep(200);
  const big = mailbox.at(-1);
  b.check("e-mail de refação lista os 351 comentários", mailbox.length === before + 1 && (big.html.match(/<li /g) ?? []).length === 351, `${(big?.html.match(/<li /g) ?? []).length} itens`);
  b.check("quebra de linha no título não cria destinatário escondido", big.rcpt.join() === ADMIN.email && !/[\r\n]/.test(big.subject), big.rcpt.join());

  const call = async (token, body) =>
    (await fetch(`${WEB}/api/cliente/aviso`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body) })).json();
  const start = mailbox.length;
  await call(await idToken(names[0].email, PASSWORD), { kind: "decisao", projectId: "p0", versionN: 1 });
  await call(await idToken(ADMIN.email, ADMIN.password), { kind: "versao", projectId: "p0", versionN: 1 });
  const hostile = mailbox.slice(start);
  b.check("e-mails com texto hostil saíram (decisão e versão)", hostile.length === 2);
  b.check(
    "no HTML dos e-mails o texto hostil vai escapado",
    hostile.every((m) => !/<img src=x|<script/i.test(m.html)) && hostile.every((m) => m.html.includes("&lt;img src=x")),
  );

  const errors = [admin, c0, c1, c3].flatMap((p) => p.errors);
  b.check("nenhum alerta disparado e nenhuma exceção", errors.length === 0, errors.slice(0, 3).join(" | "));
}
