"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * Player do YouTube pela IFrame Player API: é ela que deixa ler o tempo
 * exato do vídeo (para prender o comentário no timecode) e pular para um
 * trecho quando o cliente clica num comentário. O vídeo fica "não listado".
 */

/* Tipos mínimos da API, para não depender de pacote extra. */
interface YTPlayer {
  getCurrentTime(): number;
  getDuration(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  getPlayerState(): number;
  destroy(): void;
}
declare global {
  interface Window {
    YT?: {
      Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
      PlayerState: { PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;
function loadApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      // Bloqueado ou sem rede: descarta para a próxima tentativa carregar de novo.
      apiPromise = null;
      s.remove();
      reject(new Error("YouTube IFrame API não carregou"));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

export interface PlayerHandle {
  seek(t: number, play?: boolean): void;
  pause(): void;
  getTime(): number;
}

interface Props {
  videoId: string;
  onTime?: (t: number) => void;
  onDuration?: (d: number) => void;
  onPlayingChange?: (playing: boolean) => void;
}

const YouTubePlayer = forwardRef<PlayerHandle, Props>(function YouTubePlayer(
  { videoId, onTime, onDuration, onPlayingChange },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  /* Só fica preenchido depois do onReady: antes disso a API não tem os métodos. */
  const player = useRef<YTPlayer | null>(null);
  const [failed, setFailed] = useState(false);
  const cbs = useRef({ onTime, onDuration, onPlayingChange });
  cbs.current = { onTime, onDuration, onPlayingChange };

  useImperativeHandle(ref, () => ({
    seek(t, play = true) {
      player.current?.seekTo(t, true);
      if (play) player.current?.playVideo();
      cbs.current.onTime?.(t);
    },
    pause() {
      player.current?.pauseVideo();
    },
    getTime() {
      return player.current?.getCurrentTime() ?? 0;
    },
  }));

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let ytRef: YTPlayer | undefined;
    const mount = document.createElement("div");
    host.current?.appendChild(mount);

    loadApi().then(() => {
      if (cancelled || !window.YT) return;
      const yt: YTPlayer = new window.YT.Player(mount, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, origin: window.location.origin },
        events: {
          onReady: () => {
            if (cancelled) return;
            player.current = yt;
            cbs.current.onDuration?.(yt.getDuration());
            timer = window.setInterval(() => {
              const p = player.current;
              if (!p) return;
              cbs.current.onTime?.(p.getCurrentTime());
              const d = p.getDuration();
              if (d) cbs.current.onDuration?.(d);
            }, 250);
          },
          onStateChange: (e: { data: number }) => {
            cbs.current.onPlayingChange?.(e.data === window.YT?.PlayerState.PLAYING);
          },
        },
      });
      ytRef = yt;
    }).catch(() => {
      if (!cancelled) setFailed(true);
    });

    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
      player.current = null;
      try {
        ytRef?.destroy();
      } catch {
        /* player que não terminou de montar */
      }
      mount.remove();
    };
  }, [videoId]);

  return (
    <>
      <div ref={host} className="absolute inset-0 [&>iframe]:w-full [&>iframe]:h-full" />
      {failed && (
        <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-[0.9375rem] text-foreground/80">
          Não foi possível carregar o vídeo. Confira a conexão (ou o bloqueador de anúncios) e atualize a página.
        </p>
      )}
    </>
  );
});

export default YouTubePlayer;
