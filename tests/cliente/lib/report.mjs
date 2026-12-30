// Cada bateria registra verificações (passou/falhou) e números.
export class Battery {
  constructor(name) {
    this.name = name;
    this.checks = [];
    this.numbers = [];
    this.started = Date.now();
  }
  check(label, ok, detail = "") {
    this.checks.push({ label, ok: !!ok, detail });
    console.log(`  ${ok ? "ok  " : "FALHA"} ${label}${detail ? `  (${detail})` : ""}`);
    return !!ok;
  }
  number(label, value) {
    this.numbers.push([label, String(value)]);
    console.log(`  ·    ${label}: ${value}`);
  }
  /** Um passo que, se estourar, vira falha sem derrubar as outras verificações. */
  async step(label, fn) {
    try {
      await fn();
    } catch (e) {
      this.check(label, false, String(e.message ?? e).split("\n")[0].slice(0, 300));
    }
  }
  close() {
    this.seconds = ((Date.now() - this.started) / 1000).toFixed(1);
    this.failed = this.checks.filter((c) => !c.ok).length;
  }
}

export const percentile = (list, p) => {
  const s = [...list].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

export function markdown(batteries, meta) {
  const lines = [`# Resultado dos testes da área do cliente`, ``, meta, ``, `| Bateria | Verificações | Falhas | Tempo |`, `|---|---|---|---|`];
  for (const b of batteries) lines.push(`| ${b.name} | ${b.checks.length} | ${b.failed} | ${b.seconds} s |`);
  for (const b of batteries) {
    lines.push(``, `## ${b.name}`, ``);
    for (const [k, v] of b.numbers) lines.push(`- ${k}: ${v}`);
    for (const c of b.checks) lines.push(`- ${c.ok ? "✅" : "❌"} ${c.label}${c.detail ? ` (${c.detail})` : ""}`);
  }
  return lines.join("\n") + "\n";
}
