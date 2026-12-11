import { MetadataRoute } from 'next'
import { portfolioProjects } from '@/lib/constants/portfolioProjects'
import { especialidades } from '@/lib/constants/especialidades'
import { conteudos } from '@/lib/constants/conteudos'

const BASE = 'https://www.fabian.art.br';

// lastmod só onde a data é real (artigos). Páginas sem data de edição conhecida
// ficam sem lastmod: marcar tudo como "alterado agora" a cada deploy faz o
// Google passar a ignorar o lastmod do site inteiro.
const ULTIMO_ARTIGO = new Date(
  conteudos.map((c) => c.date).sort().at(-1) ?? '2026-10-17',
);

export default function sitemap(): MetadataRoute.Sitemap {
  const projectEntries: MetadataRoute.Sitemap = portfolioProjects.map((p) => ({
    url: `${BASE}/projetos/${p.slug}`,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const especialidadeEntries: MetadataRoute.Sitemap = especialidades.map((e) => ({
    url: `${BASE}/especialidades/${e.slug}`,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));

  const conteudoEntries: MetadataRoute.Sitemap = conteudos.map((c) => ({
    url: `${BASE}/conteudo/${c.slug}`,
    lastModified: new Date(c.date),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [
    {
      url: BASE,
        changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${BASE}/produtora-de-video-porto-alegre`,
        changeFrequency: 'monthly',
      priority: 0.95,
    },
    {
      url: `${BASE}/especialidades`,
        changeFrequency: 'monthly',
      priority: 0.9,
    },
    ...especialidadeEntries,
    {
      url: `${BASE}/sobre`,
        changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE}/projetos`,
        changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...projectEntries,
    {
      url: `${BASE}/conteudo`,
      lastModified: ULTIMO_ARTIGO,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...conteudoEntries,
    {
      url: `${BASE}/o-codigo-brasil`,
        changeFrequency: 'monthly',
      priority: 0.7,
    },
  ];
}
