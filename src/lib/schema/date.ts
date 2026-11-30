/**
 * Converte uma data do site ("2026", "2026-01", "2026-10-17" ou ISO completa)
 * num datetime ISO 8601 com fuso de Brasília, como o Google pede em
 * VideoObject.uploadDate (e recomenda em datePublished/dateModified).
 * Ex.: "2026-01" -> "2026-01-01T00:00:00-03:00".
 * Datas parciais caem no primeiro dia do período.
 */
const FUSO_BRASILIA = "-03:00";

export function toSchemaDateTime(data: string): string {
  const valor = data.trim();
  // Já tem hora e fuso (Z ou ±hh:mm): mantém.
  if (/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(valor)) return valor;
  // Tem hora mas não fuso: acrescenta o fuso.
  const semFuso = valor.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(:\d{2})?$/);
  if (semFuso) return `${semFuso[1]}T${semFuso[2]}${semFuso[3] ?? ":00"}${FUSO_BRASILIA}`;
  const partes = valor.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/);
  if (!partes) throw new Error(`Data inválida para schema.org: "${data}"`);
  const [, ano, mes = "01", dia = "01"] = partes;
  return `${ano}-${mes}-${dia}T00:00:00${FUSO_BRASILIA}`;
}
