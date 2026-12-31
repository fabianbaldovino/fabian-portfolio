"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import {
  deleteUser,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import PortalShell, { field, goldButton, lineButton, meta } from "./PortalShell";
import { Em } from "@/components/sala/ui";
import { auth } from "@/lib/portal/firebase";
import { useAuth } from "@/lib/portal/auth";

function authMessage(e: unknown) {
  const code = e instanceof FirebaseError ? e.code : "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found")
    return "E-mail ou senha não conferem.";
  if (code === "auth/too-many-requests") return "Muitas tentativas. Espere alguns minutos e tente de novo.";
  if (code === "auth/invalid-email") return "Confira o e-mail.";
  if (code === "auth/network-request-failed") return "Sem conexão. Tente de novo.";
  return "Não deu certo. Tente de novo em instantes.";
}

function googleMessage(e: unknown) {
  const code = e instanceof FirebaseError ? e.code : "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || code === "auth/user-cancelled") return "";
  if (code === "auth/popup-blocked") return "O navegador bloqueou a janela do Google. Libere a janela ou entre com e-mail e senha.";
  if (code === "auth/account-exists-with-different-credential") return "Esse e-mail entra com senha. Use os campos acima.";
  if (code === "auth/operation-not-allowed" || code === "auth/unauthorized-domain")
    return "A entrada com Google não está disponível agora. Entre com e-mail e senha.";
  return authMessage(e);
}

/** Para onde ir depois de entrar: o projeto do link que a pessoa abriu, se houver. Só caminhos de projeto, nunca outro site. */
function returnPath() {
  const to = new URLSearchParams(window.location.search).get("volta") ?? "";
  return /^\/cliente\/projetos\/[\w-]{1,64}$/.test(to) ? to : null;
}

export default function LoginForm() {
  const router = useRouter();
  const state = useAuth();
  const [mode, setMode] = useState<"entrar" | "senha">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<{ kind: "erro" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  /* Enquanto o Google não confirma que o e-mail é de um cliente, não sai desta tela. */
  const [google, setGoogle] = useState(false);

  useEffect(() => {
    if (google || state.status !== "in") return;
    if (state.adminUnverified) router.replace("/cliente/painel");
    else router.replace(returnPath() ?? (state.isAdmin ? "/cliente/painel" : "/cliente/projetos"));
  }, [google, state, router]);

  const comGoogle = async () => {
    setGoogle(true);
    setBusy(true);
    setMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);
      // Quem é cliente já tem conta (criada no cadastro). Conta nascida agora é de um e-mail não cadastrado.
      if (getAdditionalUserInfo(result)?.isNewUser) {
        const used = result.user.email;
        await deleteUser(result.user).catch(() => auth.signOut());
        setMsg({ kind: "erro", text: `${used} não está cadastrado. Entre com o e-mail que você passou ao Fabian.` });
      }
    } catch (err) {
      const text = googleMessage(err);
      if (text) setMsg({ kind: "erro", text });
    } finally {
      setBusy(false);
      setGoogle(false);
    }
  };

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), senha);
    } catch (err) {
      setMsg({ kind: "erro", text: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  /** Primeiro acesso ou senha esquecida: o Firebase manda o link por e-mail. */
  const pedirSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    const addr = email.trim().toLowerCase();
    setBusy(true);
    setMsg(null);
    try {
      await sendPasswordResetEmail(auth, addr);
      setMsg({ kind: "ok", text: `Se ${addr} tiver acesso, o link para criar a senha chega em instantes. Confira também o spam. Se o link abrir uma página de erro, copie o endereço dele e cole em ${window.location.origin}/cliente/acao.` });
    } catch (err) {
      setMsg({ kind: "erro", text: authMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalShell>
      <div className="flex-1 grid lg:grid-cols-12 gap-10 lg:gap-8 items-center py-12 lg:py-16">
        <div className="lg:col-span-6 lg:pr-8">
          <p className={`${meta} mb-5`}>Área do cliente</p>
          <h1 className="font-light tracking-[-0.035em] leading-[1.04] text-[clamp(2.25rem,7vw,3rem)] lg:text-[clamp(2.75rem,4vw,4rem)] text-balance">
            Assista, comente e aprove o seu <Em>filme</Em>.
          </h1>
          <p className="mt-6 max-w-[48ch] text-[1.0625rem] font-light leading-[1.7] text-foreground/80">
            Cada versão fica aqui. Pause no ponto exato, escreva o que muda e envie tudo de uma vez. O número de
            refações do contrato aparece no topo do projeto.
          </p>
        </div>

        <form
          onSubmit={mode === "entrar" ? entrar : pedirSenha}
          className="lg:col-span-5 lg:col-start-8 border-t lg:border-t-0 lg:border-l border-[var(--line)] pt-10 lg:pt-0 lg:pl-10 flex flex-col gap-5"
        >
          {mode === "senha" && (
            <p className="text-[0.9375rem] leading-relaxed text-foreground/85">
              Primeiro acesso ou esqueceu a senha? Digite o seu e-mail e enviamos um link para você criar uma senha nova.
            </p>
          )}
          <label className="flex flex-col gap-2">
            <span className={meta}>E-mail</span>
            <input className={field} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {mode === "entrar" && (
            <label className="flex flex-col gap-2">
              <span className={meta}>Senha</span>
              <input
                className={field}
                type="password"
                required
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </label>
          )}
          {msg && (
            <p role="status" className={`text-[0.875rem] leading-relaxed ${msg.kind === "erro" ? "text-red-300" : "text-emerald-300"}`}>
              {msg.text}
            </p>
          )}
          <button type="submit" disabled={busy || state.status === "loading"} className={`${goldButton} w-full mt-1`}>
            {busy ? "Aguarde…" : mode === "entrar" ? "Entrar" : "Enviar link"}
          </button>
          {mode === "entrar" && (
            <button type="button" onClick={comGoogle} disabled={busy || state.status === "loading"} className={`${lineButton} w-full`}>
              Entrar com Google
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "entrar" ? "senha" : "entrar");
              setMsg(null);
            }}
            className="self-start text-[0.875rem] text-[var(--muted)] underline underline-offset-4 decoration-foreground/30 hover:text-foreground hover:decoration-foreground transition-colors duration-200"
          >
            {mode === "entrar" ? "Primeiro acesso ou esqueci a senha" : "Voltar para entrar"}
          </button>
        </form>
      </div>
    </PortalShell>
  );
}
