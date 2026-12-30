// Atalhos para os emuladores: contas, escrita direta (ignora as regras, só para preparar cenário)
// e clientes do SDK de verdade (passam pelas regras, como o navegador).
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { PORTS, PROJECT } from "./infra.mjs";

const AUTH = `http://127.0.0.1:${PORTS.auth}`;
const FS = `http://127.0.0.1:${PORTS.firestore}`;
const DB = `projects/${PROJECT}/databases/(default)`;
export const ADMIN = { email: "contato@fabian.art.br", password: "senha-admin-teste" };

async function json(url, body, owner = false, method = "POST") {
  const r = await fetch(url, {
    method,
    headers: { "content-type": "application/json", ...(owner ? { authorization: "Bearer owner" } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}

export async function wipe() {
  await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });
  await fetch(`${FS}/emulator/v1/${DB}/documents`, { method: "DELETE" });
}

export async function createUser(email, password, { verified = false } = {}) {
  const u = await json(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=teste`, { email, password, returnSecureToken: true });
  if (verified) await json(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:update`, { localId: u.localId, emailVerified: true }, true);
  return u.localId;
}

export const createAdmin = () => createUser(ADMIN.email, ADMIN.password, { verified: true });

export async function idToken(email, password) {
  const j = await json(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=teste`, { email, password, returnSecureToken: true });
  return j.idToken;
}

export async function deleteUser(token) {
  await json(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:delete?key=teste`, { idToken: token });
}

const enc = (v) => {
  if (v === null) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { mapValue: { fields: fields(v) } };
};
const fields = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
const dec = (v) => {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values ?? []).map(dec);
  if ("mapValue" in v) return decFields(v.mapValue.fields);
  return null;
};
const decFields = (f) => Object.fromEntries(Object.entries(f ?? {}).map(([k, v]) => [k, dec(v)]));

/** Grava vários documentos de uma vez: [["projects/p1", {...}], ...] */
export async function seed(docs) {
  for (let i = 0; i < docs.length; i += 400) {
    const writes = docs.slice(i, i + 400).map(([p, data]) => ({ update: { name: `${DB}/documents/${p}`, fields: fields(data) } }));
    await json(`${FS}/v1/${DB}/documents:commit`, { writes }, true);
  }
}

export async function read(p) {
  const r = await fetch(`${FS}/v1/${DB}/documents/${p}`, { headers: { authorization: "Bearer owner" } });
  return r.status === 404 ? null : decFields((await r.json()).fields);
}

export async function list(p) {
  const all = [];
  let next = "";
  do {
    const r = await fetch(`${FS}/v1/${DB}/documents/${p}?pageSize=300${next && `&pageToken=${encodeURIComponent(next)}`}`, { headers: { authorization: "Bearer owner" } });
    const j = await r.json();
    all.push(...(j.documents ?? []).map((d) => ({ id: d.name.split("/").pop(), ...decFields(d.fields) })));
    next = j.nextPageToken ?? "";
  } while (next);
  return all;
}

/** A tela mostra a escrita antes de o banco confirmar: espera o dado chegar lá. */
export async function until(get, ok = Boolean, ms = 15_000) {
  const end = Date.now() + ms;
  for (;;) {
    const value = await get();
    if (ok(value)) return value;
    if (Date.now() > end) throw new Error(`o banco não chegou ao estado esperado: ${JSON.stringify(value)?.slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, 200));
  }
}

let n = 0;
/** Um "navegador" do SDK, logado como a pessoa. */
export async function sdk(email, password) {
  const app = initializeApp({ apiKey: "teste", projectId: PROJECT, authDomain: "teste" }, `t${++n}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, AUTH, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", PORTS.firestore);
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return { app, auth, db, user, close: () => deleteApp(app) };
}
