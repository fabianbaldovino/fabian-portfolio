// Muita coisa ao mesmo tempo: avisos repetidos, aprovar x pedir refação, telas abertas em paralelo.
import { collection, addDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { idToken, list, read, sdk, seed, until } from "../lib/firebase.mjs";
import { client, comment, decision, freshWorld, openProject, PASSWORD, project } from "../lib/cenario.mjs";
import { mailbox, sleep, WEB } from "../lib/infra.mjs";
import { percentile } from "../lib/report.mjs";

export const name = "Concorrência";

async function post(token, projectId) {
  const t = Date.now();
  const r = await fetch(`${WEB}/api/cliente/aviso`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ kind: "decisao", projectId, versionN: 1 }),
  });
  return { status: r.status, sent: (await r.json()).sent, ms: Date.now() - t };
}

export async function run(b, { browser, youtube }) {
  const c = await freshWorld();
  const ids = Array.from({ length: 10 }, (_, i) => `r${i}`);
  await seed(ids.flatMap((id) => [project(id, c.uid), comment(id, "k", c.uid), decision(id, 1, c.uid)]));
  const token = await idToken(c.email, PASSWORD);

  // 5 rodadas de 50 pedidos idênticos.
  const times = [];
  const perRound = [];
  let statuses = new Set();
  for (const id of ids.slice(0, 5)) {
    const before = mailbox.length;
    const results = await Promise.all(Array.from({ length: 50 }, () => post(token, id)));
    await sleep(800);
    perRound.push([mailbox.length - before, results.filter((r) => r.sent).length]);
    results.forEach((r) => (statuses.add(r.status), times.push(r.ms)));
  }
  b.number("pedidos de aviso simultâneos", "5 rodadas de 50 (250 requisições)");
  b.number("tempo de resposta da rota sob carga (modo dev)", `mediana ${percentile(times, 50)} ms, p95 ${percentile(times, 95)} ms, máximo ${Math.max(...times)} ms`);
  b.check("exatamente 1 e-mail por rodada", perRound.every(([mails, sent]) => mails === 1 && sent === 1), perRound.map((x) => x[0]).join(", "));
  b.check("todas as 250 respostas 200", statuses.size === 1 && statuses.has(200), [...statuses].join(", "));

  const before = mailbox.length;
  const mixed = await Promise.all(Array.from({ length: 100 }, (_, i) => post(token, ids[5 + (i % 5)])));
  await sleep(800);
  b.check("100 pedidos misturando 5 decisões: exatamente 5 e-mails", mailbox.length - before === 5 && mixed.every((r) => r.status === 200), `${mailbox.length - before} e-mails`);

  // Aprovar e pedir refação no mesmo instante.
  const races = Array.from({ length: 30 }, (_, i) => `d${i}`);
  await seed(races.map((id) => project(id, c.uid)));
  const [one, two] = [await sdk(c.email, PASSWORD), await sdk(c.email, PASSWORD)];
  const decide = (s, id, type) =>
    setDoc(doc(s.db, "projects", id, "decisions", "1"), { versionN: 1, type, by: "Ana", byUid: s.user.uid, at: serverTimestamp(), extra: false });
  let clean = 0;
  const wins = { aprovado: 0, refacao: 0 };
  for (const [i, id] of races.entries()) {
    // Alterna quem pede o quê e quem sai na frente, para as duas decisões terem chance de ganhar.
    const pair = [
      ["aprovado", i % 2 ? two : one],
      ["refacao", i % 2 ? one : two],
    ];
    if (i % 4 > 1) pair.reverse();
    const results = await Promise.allSettled(pair.map(([type, s]) => decide(s, id, type)));
    const winners = pair.filter((_, k) => results[k].status === "fulfilled").map(([type]) => type);
    const loser = results.find((r) => r.status === "rejected");
    const saved = await read(`projects/${id}/decisions/1`);
    if (winners.length === 1 && saved.type === winners[0] && loser?.reason.code === "permission-denied") clean++;
    if (winners.length === 1) wins[winners[0]]++;
  }
  b.check("30 corridas aprovar x refação: uma grava, a outra é recusada", clean === 30, `${clean}/30; venceu aprovar ${wins.aprovado}, refação ${wins.refacao}`);

  await seed([project("dez", c.uid)]);
  const sessions = await Promise.all(Array.from({ length: 10 }, () => sdk(c.email, PASSWORD)));
  const ten = await Promise.allSettled(sessions.map((s, i) => decide(s, "dez", i % 2 ? "aprovado" : "refacao")));
  b.check("10 gravações da mesma decisão ao mesmo tempo: só 1 entra", ten.filter((r) => r.status === "fulfilled").length === 1);

  await seed([project("cem", c.uid)]);
  const t0 = Date.now();
  const hundred = await Promise.allSettled(
    Array.from({ length: 100 }, (_, i) =>
      addDoc(collection(sessions[i % 10].db, "projects", "cem", "comments"), { versionN: 1, t: i, text: `simultâneo ${i}`, authorUid: c.uid, authorName: "Ana", at: serverTimestamp() }),
    ),
  );
  b.check("100 comentários ao mesmo tempo, de 10 sessões: todos gravados", hundred.every((r) => r.status === "fulfilled") && (await list("projects/cem/comments")).length === 100, `${Date.now() - t0} ms`);
  for (const s of [one, two, ...sessions]) await s.close();

  // Duas abas do mesmo cliente.
  await seed([project("abas", c.uid), comment("abas", "k", c.uid), project("parada", c.uid), comment("parada", "k", c.uid)]);
  const tab1 = await client(browser, { youtube });
  const second = await tab1.context.newPage();
  const errors2 = [];
  second.on("pageerror", (e) => errors2.push(e.message));
  const tab2 = { page: second };
  const openDialogs = async (id) => {
    await openProject(tab1, id);
    await openProject(tab2, id);
    await tab1.page.getByRole("button", { name: "Aprovar a V1" }).click();
    await tab1.page.getByRole("dialog").getByRole("checkbox").check();
    await second.getByRole("button", { name: "Enviar pedido de refação" }).click();
  };

  await openDialogs("parada");
  await tab1.page.getByRole("dialog").getByRole("button", { name: "Aprovar" }).click();
  await tab1.page.getByText("Aprovada por").waitFor();
  await second.waitForTimeout(2000);
  b.check("aba com diálogo antigo aberto: o diálogo fecha quando a outra decide", (await second.getByRole("dialog").count()) === 0);
  b.check("e passa a mostrar a aprovação", await second.getByText("Aprovada por").isVisible());

  await openDialogs("abas");
  await Promise.all([
    tab1.page.getByRole("dialog").getByRole("button", { name: "Aprovar" }).click(),
    second.getByRole("dialog").getByRole("button", { name: "Enviar pedido" }).click(),
  ]);
  const saved = await until(() => read("projects/abas/decisions/1"));
  await sleep(2500);
  const expected = saved.type === "aprovado" ? "Aprovada por" : "Pedido de refação enviado";
  b.check("cliques simultâneos em duas abas: uma decisão, as duas telas iguais", (await tab1.page.getByText(expected).isVisible()) && (await second.getByText(expected).isVisible()), saved.type);
  b.check("sem diálogo preso em nenhuma aba", (await tab1.page.getByRole("dialog").count()) + (await second.getByRole("dialog").count()) === 0);
  const alerts = (await Promise.all([tab1.page, second].map((p) => p.getByRole("alert").allInnerTexts()))).flat().filter(Boolean);
  b.check("a aba que perdeu explica o que houve (ou não mostra erro)", alerts.every((t) => t.includes("decidida em outra tela")), alerts.join(" | "));
  b.check("sem exceções nas abas", tab1.errors.length + errors2.length === 0, [...tab1.errors, ...errors2].join(" | "));
}
