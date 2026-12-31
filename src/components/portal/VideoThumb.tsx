"use client";

import { useState } from "react";
import { Play } from "lucide-react";

/**
 * Quadro do vídeo, direto do YouTube. O "maxres" nem sempre existe (vem uma
 * imagem cinza de 120px no lugar); aí usa o "hq", que o corte 16:9 limpa.
 */
export default function VideoThumb({
  videoId,
  small = false,
  whole = false,
  className = "",
}: {
  videoId: string;
  small?: boolean;
  /** Mostra o quadro inteiro (letreiro não corta); o que sobra da caixa é o próprio quadro desfocado. */
  whole?: boolean;
  className?: string;
}) {
  const [state, setState] = useState<{ id: string; step: number }>({ id: videoId, step: 0 });
  const step = state.id === videoId ? state.step : 0;
  const names = small ? ["mqdefault"] : ["maxresdefault", "hqdefault"];
  const next = () => setState({ id: videoId, step: step + 1 });

  return (
    <span className={`relative block overflow-hidden bg-[var(--panel)] ${className}`}>
      <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
        <Play className={small ? "h-4 w-4 text-foreground/40" : "h-8 w-8 text-foreground/30"} />
      </span>
      {step < names.length && (
        /* eslint-disable @next/next/no-img-element -- miniatura externa e já no tamanho certo */
        <>
          {whole && (
            <img
              src={`https://i.ytimg.com/vi/${videoId}/${names[step]}.jpg`}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-50"
            />
          )}
          <img
            key={`${videoId}-${step}`}
            src={`https://i.ytimg.com/vi/${videoId}/${names[step]}.jpg`}
            alt=""
            className={`absolute inset-0 h-full w-full ${whole ? "object-contain" : "object-cover"}`}
            onError={next}
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth <= 120) next();
            }}
          />
        </>
        /* eslint-enable @next/next/no-img-element */
      )}
    </span>
  );
}
