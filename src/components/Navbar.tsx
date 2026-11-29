import SalaNav from "./sala/SalaNav";

/**
 * Menu das páginas que ainda não foram redesenhadas: já usa o menu novo,
 * para o site ter uma navegação só.
 */
export default function Navbar() {
  return (
    <div className="mb-4">
      <SalaNav />
    </div>
  );
}
