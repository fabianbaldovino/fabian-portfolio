"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useDataSaver } from "@/hooks/useDataSaver";

const SRC = "/videos/reel_2026_leve.mp4";
const POSTER = "/FOTOS/fabian_baldovino_parque_moinhos_de_vento_porto_alegre_rs.webp";

function timecode(s: number) {
  if (!Number.isFinite(s)) return "00:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/**
 * O reel como tela de projeção. Sem os controles nativos do navegador:
 * só o que interessa (pausar, som, tempo), escrito como legenda.
 * A luz que "vaza" da tela é amostrada do próprio filme, 3 vezes por segundo,
 * e muda de cor devagar (900ms) para não piscar nos cortes.
 */
export default function ReelScreen({ ambientRef }: { ambientRef: React.RefObject<HTMLDivElement | null> }) {
  const { dataSaver, checked } = useDataSaver();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Autoplay sem som, depois da checagem de economia de dados.
  useEffect(() => {
    if (!checked || dataSaver) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    const tryPlay = () => v.play().catch(() => {});
    tryPlay();
    v.addEventListener("canplay", tryPlay, { once: true });
    return () => v.removeEventListener("canplay", tryPlay);
  }, [checked, dataSaver]);

  // Luz ambiente: média de cor de 3 faixas do frame.
  useEffect(() => {
    const v = videoRef.current;
    const amb = ambientRef.current;
    if (!v || !amb || paused) return;
    const canvas = document.createElement("canvas");
    canvas.width = 3;
    canvas.height = 3;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const tone = (d: Uint8ClampedArray, row: number) => {
      let r = 0, g = 0, b = 0;
      for (let x = 0; x < 3; x++) {
        const i = (row * 3 + x) * 4;
        r += d[i]; g += d[i + 1]; b += d[i + 2];
      }
      // Escurece para virar luz de sala, não cor de tela.
      const k = 0.42;
      return `rgb(${Math.round((r / 3) * k)} ${Math.round((g / 3) * k)} ${Math.round((b / 3) * k)})`;
    };
    const id = window.setInterval(() => {
      if (v.readyState < 2) return;
      try {
        ctx.drawImage(v, 0, 0, 3, 3);
        const d = ctx.getImageData(0, 0, 3, 3).data;
        amb.style.setProperty("--amb-a", tone(d, 0));
        amb.style.setProperty("--amb-b", tone(d, 1));
        amb.style.setProperty("--amb-c", tone(d, 2));
      } catch {
        window.clearInterval(id);
      }
    }, 333);
    return () => window.clearInterval(id);
  }, [paused, ambientRef]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) v.play().catch(() => {});
  };

  const iconBtn =
    "press grid place-items-center w-10 h-10 rounded-full text-foreground/90 hover:text-foreground hover:bg-white/10 cursor-pointer";

  return (
    <figure className="sala-curtain relative h-full aspect-[9/16] max-w-full overflow-hidden bg-[#111214] rounded-[3px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
      <video
        ref={videoRef}
        src={SRC}
        poster={POSTER}
        muted
        loop
        playsInline
        preload={dataSaver ? "none" : "metadata"}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onClick={togglePlay}
        className="absolute inset-0 w-full h-full object-cover cursor-pointer"
        aria-label="Reel 2026 de Fabian Baldovino"
      />

      {/* Legenda da tela: título, tempo e controles. */}
      <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-3 pb-3 pt-16 bg-gradient-to-t from-black/70 via-black/25 to-transparent">
        <span className="text-[0.6875rem] uppercase tracking-[0.14em] text-foreground/85 leading-tight pb-1">
          Reel 2026
          <span className="block tabular-nums text-foreground/60 mt-0.5">
            {timecode(time)} / {timecode(duration)}
          </span>
        </span>
        <span className="flex items-center gap-0.5">
          <button type="button" onClick={togglePlay} className={iconBtn} aria-label={paused ? "Assistir o reel" : "Pausar o reel"}>
            {paused ? <Play size={16} className="fill-current translate-x-[1px]" aria-hidden="true" /> : <Pause size={16} className="fill-current" aria-hidden="true" />}
          </button>
          <button type="button" onClick={toggleSound} className={iconBtn} aria-label={muted ? "Ligar o som" : "Desligar o som"}>
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          </button>
        </span>
      </figcaption>
    </figure>
  );
}
