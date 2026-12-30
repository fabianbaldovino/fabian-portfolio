"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PortalShell, { field, goldButton, lineButton, meta } from "./PortalShell";
import { Em } from "@/components/sala/ui";
import { getSession, setSession, usePortalData } from "@/lib/portal/store";

export default function LoginForm() {
  const router = useRouter();
  const { data } = usePortalData();
  const [email, setEmail] = useState("mariana@quickhouse.com.br");
  const [senha, setSenha] = useState("exemplo123");
  const [erro, setErro] = useState("");

  useEffect(() => {
    const s = getSession();
    if (s) router.replace(s.role === "admin" ? "/cliente/painel" : "/cliente/projetos");
  }, [router]);

  const entrar = (e: React.FormEvent) => {
    e.preventDefault();
    const client = data?.clients.find((c) => c.email.toLowerCase() === email.trim().toLowerCase());
    if (email.trim().toLowerCase() === "contato@fabian.art.br") {
      setSession({ role: "admin" });
      router.push("/cliente/painel");
      return;
    }
    if (!client || !senha) {
      setErro("E-mail ou senha não conferem.");
      return;
    }
    setSession({ role: "cliente", clientId: client.id });
    router.push("/cliente/projetos");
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

        <form onSubmit={entrar} className="lg:col-span-5 lg:col-start-8 border-t lg:border-t-0 lg:border-l border-[var(--line)] pt-10 lg:pt-0 lg:pl-10 flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className={meta}>E-mail</span>
            <input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="flex flex-col gap-2">
            <span className={meta}>Senha</span>
            <input className={field} type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </label>
          {erro && <p className="text-[0.875rem] text-red-300">{erro}</p>}
          <button type="submit" className={`${goldButton} w-full mt-1`}>
            Entrar
          </button>

          <div className="mt-4 pt-5 border-t border-[var(--line)] flex flex-col gap-3">
            <p className="text-[0.8125rem] text-[var(--muted)]">Para testar o protótipo:</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={lineButton}
                onClick={() => {
                  setSession({ role: "cliente", clientId: "quick-house" });
                  router.push("/cliente/projetos");
                }}
              >
                Entrar como cliente
              </button>
              <button
                type="button"
                className={lineButton}
                onClick={() => {
                  setSession({ role: "admin" });
                  router.push("/cliente/painel");
                }}
              >
                Entrar como Fabian
              </button>
            </div>
          </div>
        </form>
      </div>
    </PortalShell>
  );
}
