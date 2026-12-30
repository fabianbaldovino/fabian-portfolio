"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { applyActionCode, confirmPasswordReset, signInWithEmailAndPassword, verifyPasswordResetCode } from "firebase/auth";
import PortalShell, { field, goldButton, meta } from "./PortalShell";
import { auth } from "@/lib/portal/firebase";

type Action = { mode: string; code: string };

/** Aceita o link do e-mail, com ou sem o "https://", mesmo quebrado em várias linhas. */
function parseLink(text: string): Action | null {
  const s = text.replace(/\s+/g, "");
  try {
    const u = new URL(s.startsWith("http") ? s : `https://x/?${s.replace(/^.*\?/, "")}`);
    const mode = u.searchParams.get("mode");
    const code = u.searchParams.get("oobCode");
    if (mode && code) return { mode, code };
  } catch {}
  return null;
}

function codeError(e: unknown) {
  const c = e instanceof FirebaseError ? e.code : "";
  if (c === "auth/expired-action-code") return "Este link expirou. Peça um novo.";
  if (c === "auth/invalid-action-code") return "Este link já foi usado ou não é mais válido. Peça um novo.";
  if (c === "auth/weak-password") return "Escolha uma senha mais forte, com pelo menos 8 caracteres.";
  if (c === "auth/network-request-failed") return "Sem conexão. Tente de novo.";
  return "Não deu certo. Peça um novo link e tente de novo.";
}

export default function EmailAction() {
  const params = useSearchParams();
  const fromUrl = params.get("mode") && params.get("oobCode") ? { mode: params.get("mode")!, code: params.get("oobCode")! } : null;
  const [pasted, setPasted] = useState<Action | null>(null);
  const action = fromUrl ?? pasted;

  return (
    <PortalShell>
      <div className="flex-1 py-12 lg:py-16 max-w-[520px] flex flex-col gap-6">
        {!action && <PasteLink onParsed={setPasted} />}
        {action?.mode === "resetPassword" && <ResetPassword code={action.code} />}
        {action?.mode === "verifyEmail" && <VerifyEmail code={action.code} />}
        {action && action.mode !== "resetPassword" && action.mode !== "verifyEmail" && (
          <p className="text-[1rem]">Este link não é de criar senha nem de confirmar e-mail.</p>
        )}
      </div>
    </PortalShell>
  );
}

function PasteLink({ onParsed }: { onParsed: (a: Action) => void }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState(false);
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const a = parseLink(text);
        if (a) onParsed(a);
        else setErr(true);
      }}
    >
      <p className={meta}>Link do e-mail</p>
      <h1 className="text-[2rem] font-light tracking-[-0.02em] leading-tight">Cole o link que chegou por e-mail</h1>
      <p className="text-[1rem] leading-relaxed text-foreground/85">
        No e-mail para criar a senha ou confirmar o endereço, clique com o botão direito no link, copie o endereço e cole aqui.
      </p>
      <textarea className={`${field} min-h-[96px]`} value={text} onChange={(e) => setText(e.target.value)} placeholder="https://…/__/auth/action?mode=…&oobCode=…" />
      {err && <p className="text-[0.875rem] text-red-300">Não encontrei o código nesse link. Confira se copiou o endereço inteiro.</p>}
      <button type="submit" className={`${goldButton} self-start`} disabled={!text.trim()}>
        Continuar
      </button>
    </form>
  );
}

function ResetPassword({ code }: { code: string }) {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    verifyPasswordResetCode(auth, code).then(setEmail, (e) => setErr(codeError(e)));
  }, [code]);

  if (err && !email) return <Failed text={err} />;
  if (!email) return <p className="text-[var(--muted)]">Conferindo o link…</p>;

  const mismatch = senha2.length > 0 && senha !== senha2;
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (senha.length < 8 || senha !== senha2) return;
        setBusy(true);
        setErr(null);
        try {
          await confirmPasswordReset(auth, code, senha);
          await signInWithEmailAndPassword(auth, email, senha);
          router.replace("/cliente");
        } catch (e2) {
          setErr(codeError(e2));
          setBusy(false);
        }
      }}
    >
      <p className={meta}>Criar senha</p>
      <h1 className="text-[2rem] font-light tracking-[-0.02em] leading-tight">Escolha a sua senha</h1>
      <p className="text-[1rem] text-foreground/85">
        Para <span className="text-foreground">{email}</span>
      </p>
      <label className="flex flex-col gap-2">
        <span className={meta}>Senha nova (mínimo 8 caracteres)</span>
        <input className={field} type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
      </label>
      <label className="flex flex-col gap-2">
        <span className={meta}>Repita a senha</span>
        <input className={field} type="password" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} />
      </label>
      {mismatch && <p className="text-[0.875rem] text-red-300">As duas senhas não estão iguais.</p>}
      {err && <p className="text-[0.875rem] text-red-300">{err}</p>}
      <button type="submit" className={`${goldButton} self-start`} disabled={busy || senha.length < 8 || senha !== senha2}>
        {busy ? "Salvando…" : "Salvar e entrar"}
      </button>
    </form>
  );
}

/* O código só pode ser usado uma vez: evita a segunda chamada do efeito (React em modo de desenvolvimento). */
const applied = new Map<string, Promise<void>>();

function VerifyEmail({ code }: { code: string }) {
  const [state, setState] = useState<"wait" | "ok" | string>("wait");
  useEffect(() => {
    if (!applied.has(code)) applied.set(code, applyActionCode(auth, code));
    applied.get(code)!.then(
      async () => {
        await auth.currentUser?.reload();
        await auth.currentUser?.getIdToken(true);
        setState("ok");
      },
      (e) => {
        // Falha de rede não gasta o código: permite tentar de novo.
        if (e instanceof FirebaseError && e.code === "auth/network-request-failed") applied.delete(code);
        setState(codeError(e));
      },
    );
  }, [code]);
  if (state === "wait") return <p className="text-[var(--muted)]">Confirmando o e-mail…</p>;
  if (state !== "ok") return <Failed text={state} />;
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[2rem] font-light tracking-[-0.02em] leading-tight">E-mail confirmado</h1>
      <p className="text-[1rem] text-foreground/85">Pronto. Agora é só entrar.</p>
      <Link href="/cliente" className={`${goldButton} self-start`}>
        Ir para a área do cliente
      </Link>
    </div>
  );
}

function Failed({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[2rem] font-light tracking-[-0.02em] leading-tight">Link inválido</h1>
      <p className="text-[1rem] text-foreground/85">{text}</p>
      <Link href="/cliente" className={`${goldButton} self-start`}>
        Pedir um novo link
      </Link>
    </div>
  );
}
