import type { Metadata } from "next";

/** Área do cliente: privada, fora da busca. */
export const metadata: Metadata = {
  title: "Área do cliente | Fabian Baldovino",
  robots: { index: false, follow: false, nocache: true },
};

export default function ClienteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
