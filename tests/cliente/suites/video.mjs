// Player, timecode, marcadores, troca de versões e substituição do vídeo.
import { list, read, seed, until } from "../lib/firebase.mjs";
import { adminPanel, client, comment, freshWorld, LONG_VIDEO, openProject, project, room, SHORT_VIDEO } from "../lib/cenario.mjs";

export const name = "Vídeo e linha do tempo";

const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol;
const tc = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export async function run(b, { browser, youtube }) {
  const options = { youtube };
  const c = await freshWorld();
  const admin = await adminPanel(browser, options);
  const ana = await client(browser, options);
  const a = admin.page;
  const p = ana.page;

  // V1 criada pelo painel com o link do YouTube Studio.
  await a.getByRole("button", { name: "Novo projeto" }).click();
  await a.getByPlaceholder("Ex.: Filme institucional").fill("Filme da linha do tempo");
  await a.getByPlaceholder("https://youtu.be/…").fill(`https://studio.youtube.com/video/${LONG_VIDEO}/edit`);
  await a.getByRole("button", { name: "Criar e publicar a V1" }).click();
  await a.getByRole("heading", { name: "Filme da linha do tempo" }).waitFor();
  const [created] = await until(() => list("projects"), (l) => l.length === 1);
  const pid = created.id;
  b.check("link do Studio (/video/ID/edit) vira o ID certo", created.versions[0].youtubeId === LONG_VIDEO);

  await openProject(ana, pid);
  const r = room(p);
  const duration = await r.ready();
  b.number("player", youtube === "real" ? "YouTube real" : "IFrame API simulada");
  b.number("duração lida da V1", tc(duration));

  await r.frame.first().click();
  b.check("o vídeo toca", await r.advancing(2500));
  await r.textarea.click();
  b.check("focar o comentário pausa o vídeo", !(await r.advancing()));

  const marks = duration >= 90 ? [12, 47, 83] : [0.15, 0.45, 0.75].map((f) => Math.floor(duration * f));
  for (const [i, mark] of marks.entries()) {
    await r.seek(mark, duration);
    await r.textarea.click();
    await r.textarea.fill(`Ajuste no ponto ${i + 1}`);
    await r.textarea.press("Enter");
    await r.items.nth(i).waitFor();
  }
  let stored = (await until(() => list(`projects/${pid}/comments`), (l) => l.length === 3)).sort((x, y) => x.t - y.t);
  b.check(
    `timecodes gravados ${marks.map(tc).join(", ")}`,
    stored.length === 3 && stored.every((x, i) => near(x.t, marks[i])),
    stored.map((x) => tc(x.t)).join(", "),
  );

  // Focou, não escreveu, andou no vídeo e voltou: o timecode tem de ser o novo.
  const later = Math.floor(Math.min(duration - 3, marks[2] + 17));
  await r.seek(5, duration);
  await r.textarea.click();
  await r.seek(later, duration);
  await r.textarea.click();
  await r.textarea.fill("Comentário depois de andar no vídeo");
  await r.textarea.press("Enter");
  await r.items.nth(3).waitFor();
  stored = await until(() => list(`projects/${pid}/comments`), (l) => l.length === 4);
  const last = stored.find((x) => x.text.startsWith("Comentário depois"));
  b.check("focar, andar no vídeo e escrever usa o tempo novo", near(last.t, later), `esperado ${tc(later)}, gravado ${tc(last.t)}`);

  for (const i of [0, 2]) {
    await p.getByRole("button", { name: new RegExp(`Ir para o comentário ${i + 1},`) }).click();
    await p.waitForTimeout(600);
    const now = await r.time();
    b.check(`marcador ${i + 1} pula para ${tc(marks[i])} e toca`, now >= marks[i] - 1 && now <= marks[i] + 4 && (await r.advancing()), tc(now));
  }

  // Refação na V1, V2 (youtu.be), refação na V2, V3 (shorts).
  const rework = async () => {
    await p.getByRole("button", { name: /pedido de refação|refação extra/ }).click();
    await p.getByRole("dialog").getByRole("button", { name: "Enviar pedido" }).click();
    await p.getByText("Pedido de refação enviado").waitFor();
  };
  const publish = async (url, n) => {
    await a.getByPlaceholder("Link do vídeo não listado no YouTube").fill(url);
    await a.getByRole("button", { name: "Publicar", exact: true }).click();
    await p.getByRole("tab", { name: `V${n} · atual` }).waitFor();
  };
  await rework();
  await publish(`https://youtu.be/${SHORT_VIDEO}?si=abc123`, 2);
  await r.ready();
  await r.textarea.click();
  await r.textarea.fill("Ajuste na V2");
  await r.textarea.press("Enter");
  await r.items.first().waitFor();
  await rework();
  await publish(`https://youtube.com/shorts/${LONG_VIDEO}`, 3);
  const versions = (await until(() => read(`projects/${pid}`), (d) => d.versions.length === 3)).versions;
  b.check("links youtu.be e shorts viram os IDs certos", versions[1].youtubeId === SHORT_VIDEO && versions[2].youtubeId === LONG_VIDEO);
  b.check("topo mostra 2 de 2 refações usadas", await p.getByLabel("2 de 2 refações usadas").isVisible());

  // Trocar de versão antes de o player ficar pronto.
  await r.ready();
  if (youtube === "fake") await p.evaluate(() => (window.__ytReadyDelay = 1500));
  const tab = (n) => p.getByRole("tab", { name: new RegExp(`^V${n}\\b`) });
  await tab(1).click();
  await r.ready();
  await tab(2).click();
  const stale = await r.durationLabel();
  b.check("ao trocar de versão, não sobra a duração da anterior", stale === "--:--", `mostrou ${stale}`);
  const before = Date.now();
  for (let i = 0; i < 45; i++) {
    await tab((i % 3) + 1).click();
    await p.waitForTimeout(30);
  }
  await tab(2).click();
  b.number("trocas de versão antes do onReady", `46 em ${((Date.now() - before) / 1000).toFixed(1)} s`);
  const d2 = await r.ready();
  await p.waitForTimeout(2000);
  b.check("depois das trocas sobra um player só", (await r.frame.count()) === 1, `${await r.frame.count()} no quadro`);
  if (youtube === "fake") {
    const s = await p.evaluate(() => ({ vivos: window.__yt.players.size, criados: window.__yt.created, destruidos: window.__yt.destroyed }));
    b.check("nenhum player esquecido na memória", s.vivos === 1, JSON.stringify(s));
    b.check("duração é a da versão escolhida (V2)", d2 === 95, tc(d2));
    await p.evaluate(() => (window.__ytReadyDelay = 300));
  }

  // V1 sem decisão trocada por um vídeo mais curto que os comentários, com o cliente no diálogo de aprovação.
  await seed([
    project("curto", c.uid, { title: "Filme substituído", createdAt: new Date(Date.now() + 60_000) }),
    ...[12, 47, 83, 3600].map((t, i) => comment("curto", `c${i}`, c.uid, { t, text: `comentário em ${t}s` })),
  ]);
  await a.getByRole("button", { name: /Filme substituído/ }).click();
  await a.getByRole("heading", { name: "Filme substituído" }).waitFor();
  await openProject(ana, "curto");
  await r.ready();
  if (youtube === "fake") await p.evaluate((id) => (window.__ytDurations[id] = 40), SHORT_VIDEO);
  await p.getByRole("button", { name: "Aprovar a V1" }).click();
  await a.getByPlaceholder("Link do vídeo não listado no YouTube").fill(`https://www.youtube.com/watch?v=${SHORT_VIDEO}&t=3s`);
  await a.getByRole("button", { name: "Publicar", exact: true }).click();
  await p.waitForTimeout(3000);
  b.check("link watch?v= vira o ID certo", (await read("projects/curto")).versions[0].youtubeId === SHORT_VIDEO);
  b.check("vídeo trocado fecha o diálogo de aprovação aberto", (await p.getByRole("dialog").count()) === 0);
  b.check("e avisa o cliente que o vídeo mudou", await p.getByText("O vídeo desta versão foi trocado").isVisible());
  if (await p.getByRole("dialog").count()) await p.keyboard.press("Escape");
  const short = await r.ready();
  b.number("vídeo novo mais curto", `${tc(short)}; comentário mais distante em 60:00`);
  b.check("os 4 comentários continuam na lista", (await r.items.count()) === 4);
  const box = await r.bar.boundingBox();
  const inside = [];
  for (let i = 0; i < (await r.markers.count()); i++) {
    const m = await r.markers.nth(i).boundingBox();
    inside.push(m.x + m.width / 2 >= box.x - 1 && m.x + m.width / 2 <= box.x + box.width + 1);
  }
  b.check("marcadores ficam dentro da linha do tempo", inside.length === 4 && inside.every(Boolean), `${inside.filter(Boolean).length}/4`);
  await r.markers.nth(3).click();
  await p.waitForTimeout(1200);
  const after = await r.time();
  b.check("clicar em marcador além do fim não passa da duração", after <= short, `${tc(after)} de ${tc(short)}`);

  b.check("sem exceções nas telas", admin.errors.length + ana.errors.length === 0, [...admin.errors, ...ana.errors].slice(0, 3).join(" | "));
  await admin.context.close();
  await ana.context.close();
}
