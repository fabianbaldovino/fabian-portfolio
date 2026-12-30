import nodemailer from "nodemailer";

/**
 * Avisos por e-mail da área do cliente.
 * - "decisao": o cliente aprovou ou pediu refação → e-mail para o Fabian.
 * - "versao": o Fabian publicou uma versão → e-mail para o cliente.
 *
 * Não usa chave de serviço: quem chama manda o próprio token do Firebase, o
 * Google confirma quem é, e os dados são lidos com esse token (as regras do
 * Firestore valem aqui também). O e-mail sai pela caixa contato@ da Hostinger,
 * com a senha em SMTP_PASS nas variáveis do projeto na Vercel. Sem ela, nada é
 * enviado e a área do cliente segue funcionando.
 *
 * O e-mail de uma decisão sai uma única vez: antes de enviar, a rota grava
 * projects/{id}/avisos/{versão}, que as regras só deixam criar, nunca repetir.
 */

const PROJECT_ID = "fabian-area-do-cliente";
// Chave web (pública). Se um dia ela for restrita por domínio, o servidor passa a usar outra em FIREBASE_SERVER_KEY.
const API_KEY = process.env.FIREBASE_SERVER_KEY || "AIzaSyCkkHDP8aN15DoJJpbN6XFpajVD2NWGQAA";
const ADMIN_EMAIL = "contato@fabian.art.br";
// Em testes locais com os emuladores do Firebase, as mesmas chamadas vão para eles.
const EMU = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
const FS = EMU ? "http://127.0.0.1:8080" : "https://firestore.googleapis.com";
const IDT = EMU ? "http://127.0.0.1:9099/identitytoolkit.googleapis.com" : "https://identitytoolkit.googleapis.com";
const DOCS = `${FS}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

type FsValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  arrayValue?: { values?: FsValue[] };
  mapValue?: { fields?: Record<string, FsValue> };
};

function decode(v: FsValue | undefined): unknown {
  if (!v) return undefined;
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.timestampValue !== undefined) return v.timestampValue;
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(decode);
  if (v.mapValue) return decodeFields(v.mapValue.fields);
  return null;
}
function decodeFields(f: Record<string, FsValue> | undefined) {
  return Object.fromEntries(Object.entries(f ?? {}).map(([k, v]) => [k, decode(v)])) as Record<string, unknown>;
}

async function getDoc(path: string, token: string) {
  const r = await fetch(`${DOCS}/${path}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!r.ok) return null;
  const j = (await r.json()) as { fields?: Record<string, FsValue> };
  return decodeFields(j.fields);
}

async function listDocs(path: string, token: string) {
  const all: Record<string, unknown>[] = [];
  let next = "";
  do {
    const r = await fetch(`${DOCS}/${path}?pageSize=300${next && `&pageToken=${encodeURIComponent(next)}`}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!r.ok) break;
    const j = (await r.json()) as { documents?: { fields?: Record<string, FsValue> }[]; nextPageToken?: string };
    all.push(...(j.documents ?? []).map((d) => decodeFields(d.fields)));
    next = j.nextPageToken ?? "";
  } while (next && all.length < 5000);
  return all;
}

/** Marca o aviso desta decisão. false = já saiu (ou as regras não deixam), então não envia. */
async function claimNotice(projectId: string, n: number, token: string) {
  const r = await fetch(`${DOCS}/projects/${projectId}/avisos?documentId=${n}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: "{}",
    cache: "no-store",
  });
  if (r.ok) return true;
  console.warn(`aviso ${projectId}/V${n} não enviado: marca recusada (${r.status})`);
  return false;
}

/** Endereço dos links nos e-mails. Em produção nunca vem dos cabeçalhos da requisição. */
function siteUrl(req: Request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) return `https://${process.env.VERCEL_BRANCH_URL}`;
  if (process.env.NODE_ENV === "development") return new URL(req.url).origin;
  return "https://www.fabian.art.br";
}

async function whoIs(token: string) {
  const r = await fetch(`${IDT}/v1/accounts:lookup?key=${API_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken: token }),
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { users?: { localId: string; email?: string; emailVerified?: boolean }[] };
  return j.users?.[0] ?? null;
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function tc(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function layout(title: string, body: string, cta: { href: string; label: string }) {
  return `<!doctype html><html><body style="margin:0;background:#0C0D0F;font-family:Arial,Helvetica,sans-serif;color:#E8CEC2">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#a8958c;margin:0 0 16px">Fabian Baldovino · Área do cliente</p>
<h1 style="font-weight:300;font-size:24px;line-height:1.3;margin:0 0 20px;color:#E8CEC2">${title}</h1>
${body}
<p style="margin:28px 0 0"><a href="${cta.href}" style="display:inline-block;background:#C5A059;color:#0C0D0F;text-decoration:none;padding:12px 20px;border-radius:3px;font-weight:bold">${esc(cta.label)}</a></p>
</div></body></html>`;
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const body = (await req.json().catch(() => null)) as { kind?: string; projectId?: string; versionN?: number } | null;
  const n = body?.versionN;
  if (
    !token ||
    (body?.kind !== "decisao" && body?.kind !== "versao") ||
    typeof body.projectId !== "string" ||
    !/^[\w-]{1,64}$/.test(body.projectId) ||
    typeof n !== "number" ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 999
  ) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const pass = process.env.SMTP_PASS;
  if (!pass) return Response.json({ ok: true, sent: false, reason: "SMTP_PASS não configurada" });

  const user = await whoIs(token);
  if (!user) return Response.json({ ok: false }, { status: 401 });

  const project = await getDoc(`projects/${body.projectId}`, token);
  if (!project) return Response.json({ ok: false }, { status: 403 });
  const client = (await getDoc(`clients/${encodeURIComponent(String(project.clientId))}`, token)) ?? {};
  const origin = siteUrl(req);
  const link = `${origin}/cliente/projetos/${body.projectId}`;

  let to: string;
  let subject: string;
  let html: string;

  if (body.kind === "decisao") {
    const d = await getDoc(`projects/${body.projectId}/decisions/${n}`, token);
    if (!d || d.byUid !== user.localId) return Response.json({ ok: false }, { status: 403 });
    const comments = (await listDocs(`projects/${body.projectId}/comments`, token))
      .filter((c) => c.versionN === n)
      .sort((a, b) => Number(a.t) - Number(b.t));
    const approved = d.type === "aprovado";
    // Rodada extra é contada aqui: o campo gravado pelo navegador não é confiável.
    const refacoes = (await listDocs(`projects/${body.projectId}/decisions`, token)).filter((x) => x.type === "refacao" && Number(x.versionN) <= n);
    const extra = !approved && refacoes.length > Number(project.contractRounds);
    to = process.env.NOTIFY_TO || ADMIN_EMAIL;
    subject = approved
      ? `Aprovado: ${client.company ?? "cliente"} · ${project.title} · V${n}`
      : `Refação pedida: ${client.company ?? "cliente"} · ${project.title} · V${n}${extra ? " (rodada extra)" : ""}`;
    const list = comments.length
      ? `<ol style="padding-left:18px;margin:0;line-height:1.6">${comments
          .map((c) => `<li style="margin:0 0 8px"><b style="color:#C5A059">${tc(Number(c.t))}</b> ${esc(c.text)}</li>`)
          .join("")}</ol>`
      : `<p style="color:#a8958c">Sem comentários.</p>`;
    html = layout(
      `${esc(d.by)} ${approved ? "aprovou" : "pediu refação de"} <i>${esc(project.title)}</i>, V${n}`,
      `<p style="margin:0 0 16px;color:#a8958c">${esc(client.company)} · ${extra ? "rodada extra, acima do contrato" : `contrato com ${esc(project.contractRounds)} refações`}</p>${list}`,
      { href: `${origin}/cliente/painel`, label: "Abrir o painel" },
    );
  } else {
    if (user.email?.toLowerCase() !== ADMIN_EMAIL || !user.emailVerified) return Response.json({ ok: false }, { status: 403 });
    if (!client.email) return Response.json({ ok: true, sent: false });
    to = String(client.email);
    const versions = (project.versions as { n: number; note?: string }[]) ?? [];
    const v = versions.find((x) => x.n === n);
    if (!v) return Response.json({ ok: false }, { status: 400 });
    subject = `${project.title}: a V${n} está pronta para a sua revisão`;
    html = layout(
      `Olá, ${esc(client.contact)}. A V${n} de <i>${esc(project.title)}</i> está pronta.`,
      `${v.note ? `<p style="margin:0 0 12px;line-height:1.6">${esc(v.note)}</p>` : ""}<p style="margin:0;line-height:1.6;color:#a8958c">Assista, pause nos pontos que quer mudar e comente ali mesmo. Se estiver tudo certo, é só aprovar.</p>`,
      { href: link, label: `Revisar a V${n}` },
    );
  }

  if (body.kind === "decisao" && !(await claimNotice(body.projectId, n, token))) {
    return Response.json({ ok: true, sent: false });
  }

  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.hostinger.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER || ADMIN_EMAIL, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  try {
    await transport.sendMail({
      from: `"Fabian Baldovino" <${process.env.SMTP_USER || ADMIN_EMAIL}>`,
      to,
      // Responder ao aviso de uma decisão cai direto no cliente.
      replyTo: body.kind === "versao" ? ADMIN_EMAIL : typeof client.email === "string" ? client.email : undefined,
      subject,
      html,
    });
  } catch (e) {
    console.error(`aviso por e-mail falhou (${body.kind}, ${body.projectId}, V${n}):`, e instanceof Error ? e.message : e);
    return Response.json({ ok: false, sent: false }, { status: 502 });
  }
  return Response.json({ ok: true, sent: true });
}
