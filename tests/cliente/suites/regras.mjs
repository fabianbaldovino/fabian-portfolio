import { spawn } from "node:child_process";
import path from "node:path";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { sdk, seed } from "../lib/firebase.mjs";
import { freshWorld, project, PASSWORD } from "../lib/cenario.mjs";
import { ROOT } from "../lib/infra.mjs";

export const name = "Regras do banco";

export async function run(b) {
  const out = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, "scripts/test-firestore-rules.mjs")], { cwd: ROOT });
    let text = "";
    child.stdout.on("data", (d) => (text += d));
    child.stderr.on("data", (d) => (text += d));
    const timer = setTimeout(() => child.kill(), 120_000);
    child.on("close", () => (clearTimeout(timer), resolve(text)));
  });
  const m = out.match(/(\d+) ok, (\d+) falhas/);
  b.check("casos de permissão (scripts/test-firestore-rules.mjs)", m && m[2] === "0", m ? m[0] : out.slice(-300));
  for (const line of out.split("\n").filter((l) => l.startsWith("FAIL"))) b.check(line, false);

  const c = await freshWorld();
  await seed([project("lim", c.uid)]);
  const s = await sdk(c.email, PASSWORD);
  const send = (text) =>
    addDoc(collection(s.db, "projects", "lim", "comments"), { versionN: 1, t: 1, text, authorUid: s.user.uid, authorName: "Ana", at: serverTimestamp() }).then(
      () => true,
      () => false,
    );
  b.check("2.000 caracteres simples: aceito", await send("a".repeat(2000)));
  b.check("2.001 caracteres: recusado", !(await send("a".repeat(2001))));
  b.check("2.000 caracteres acentuados: aceito", await send("ç".repeat(2000)));
  b.check("1.000 emojis (2.000 unidades, o teto do campo de texto): aceito", await send("🎬".repeat(1000)));
  await s.close();
}
