import SalaNav from "./SalaNav";
import SalaFooter from "./SalaFooter";

/**
 * A sala para páginas internas: uma superfície preta, grão de película,
 * menu e rodapé. O conteúdo de cada página vai no meio.
 */
export default function SalaShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="sala relative isolate flex flex-col min-h-[100svh] px-5 md:px-8 lg:px-[clamp(24px,3vw,48px)] bg-background">
      <div aria-hidden="true" className="sala-grain pointer-events-none fixed inset-0 z-50" />
      <SalaNav />
      {children}
      <SalaFooter />
    </div>
  );
}
