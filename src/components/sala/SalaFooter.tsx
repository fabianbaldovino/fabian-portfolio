import Link from "next/link";
import { business, LOCAL_PAGE_PATH, whatsappUrl } from "@/lib/constants/business";
import { socials } from "@/lib/constants/socials";

/** Rodapé: NAP idêntico ao Perfil da Empresa no Google. */
export default function SalaFooter() {
  const footLink = "hover:text-foreground transition-colors duration-200";
  const dot = <span aria-hidden="true" className="opacity-40">·</span>;

  return (
    <footer className="relative border-t border-[var(--line)] py-3 pb-24 md:pb-3 text-[0.6875rem] text-[var(--muted)]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 justify-center lg:justify-between">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 justify-center">
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className={footLink}>
            WhatsApp <span className="tabular-nums">{business.phone}</span>
          </a>
          {dot}
          <a href={`mailto:${business.email}`} className={footLink}>{business.email}</a>
          {dot}
          <Link href={LOCAL_PAGE_PATH} className={footLink}>Produtora de vídeo em {business.city}</Link>
          {business.googleMapsUrl && (
            <>
              {dot}
              <a href={business.googleMapsUrl} target="_blank" rel="noopener noreferrer" className={footLink}>Google Maps</a>
            </>
          )}
          {business.googleReviewUrl && (
            <>
              {dot}
              <a href={business.googleReviewUrl} target="_blank" rel="noopener noreferrer" className={footLink}>Avalie no Google</a>
            </>
          )}
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 justify-center">
          <Link href="/o-codigo-brasil" className={footLink}>Método</Link>
          {dot}
          <Link href="/conteudo" className={footLink}>Artigos</Link>
          {dot}
          <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className={footLink}>Instagram</a>
          {dot}
          <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" className={footLink}>LinkedIn</a>
          {dot}
          <span>&copy; 2026 {business.name}</span>
        </span>
      </div>
    </footer>
  );
}
