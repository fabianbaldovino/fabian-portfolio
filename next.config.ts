import type { NextConfig } from "next";

// Testes locais da área do cliente com os emuladores do Firebase.
const EMU_CONNECT = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1" ? " http://127.0.0.1:9099 http://127.0.0.1:8080 ws://127.0.0.1:8080" : "";
// O "Entrar com Google" do emulador usa um quadro servido por ele.
const EMU_FRAME = EMU_CONNECT && " http://127.0.0.1:9099";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    qualities: [75, 80, 90, 100],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [375, 640, 768, 1024, 1280, 1536, 1920],
    remotePatterns: [
      {
        hostname: "images.unsplash.com",
      },
      {
        // thumbnails de video usados nos cards do Journal
        hostname: "img.youtube.com",
      },
    ],
  },
  async redirects() {
    // /especialidades deixou de hospedar cases de cliente e passou a hospedar
    // as especialidades de serviço. Os slugs antigos de cliente consolidam
    // em /projetos/{slug}, que é onde a narrativa do case passou a viver.
    const casosMigrados = [
      "termolar",
      "seival-sul-mineradora",
      "quick-house",
      "copelmi",
      "ristorante-fontana",
      "wedy-nutrition",
    ];

    return [
      ...casosMigrados.map((slug) => ({
        source: `/especialidades/${slug}`,
        destination: `/projetos/${slug}`,
        permanent: true,
      })),
      {
        // Galeria de bastidores foi descontinuada — manda para o hub.
        source: "/especialidades/bastidores",
        destination: "/projetos",
        permanent: true,
      },
      {
        // Artigo renomeado: "O Código Cultural" é o livro do Clotaire Rapaille.
        // O método autoral é "O Código Brasil".
        source: "/conteudo/codigo-cultural-forca-brand-filmmaking-wedy",
        destination: "/conteudo/codigo-brasil-forca-brand-filmmaking-wedy",
        permanent: true,
      },
      // Capas renomeadas sem espaço no nome. Com espaço, a URL saía crua no
      // JSON-LD ("…/wedy nutrition.png") e o Googlebot cortava no espaço,
      // rastreando "/FOTOS/trabalhos/wedy" e "/FOTOS/trabalhos/ele" → 404.
      {
        source: "/FOTOS/trabalhos/wedy%20nutrition.png",
        destination: "/FOTOS/trabalhos/wedy-nutrition.png",
        permanent: true,
      },
      {
        source: "/FOTOS/trabalhos/ele%20nao%20foi%20embora.jpg",
        destination: "/FOTOS/trabalhos/ele-nao-foi-embora.jpg",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://images.unsplash.com https://img.youtube.com; font-src 'self'; connect-src 'self' https://vitals.vercel-insights.com; frame-src 'self' https://www.youtube.com https://www.instagram.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
          },
        ],
      },
      {
        // Área do cliente: login e dados no Firebase; o player usa a IFrame API do YouTube
        // (script em www.youtube.com, vídeo em youtube-nocookie). Vem depois
        // da regra geral para substituir só a CSP nestas rotas.
        source: '/cliente/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://www.youtube.com https://s.ytimg.com https://apis.google.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://img.youtube.com https://i.ytimg.com; font-src 'self'; connect-src 'self' https://vitals.vercel-insights.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com" + EMU_CONNECT + "; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://fabian-area-do-cliente.firebaseapp.com" + EMU_FRAME + "; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
