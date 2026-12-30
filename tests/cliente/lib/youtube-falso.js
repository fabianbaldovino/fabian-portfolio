/* eslint-disable @typescript-eslint/no-this-alias, @typescript-eslint/no-unused-expressions */
/* Imitação da YouTube IFrame Player API para quando a rede bloqueia o YouTube.
 * Segue o comportamento que a sala de revisão usa: os métodos só existem depois do onReady
 * (antes disso, só destroy), o tempo avança em segundos reais quando está tocando,
 * seekTo respeita a duração, estados PLAYING/PAUSED disparam onStateChange,
 * e o alvo é substituído pelo "quadro" do player, como na API de verdade. */
(function () {
  const PLAYING = 1;
  const PAUSED = 2;
  const stats = (window.__yt = window.__yt || { created: 0, destroyed: 0, ready: 0, players: new Set() });
  window.__ytDurations = window.__ytDurations || { a01rHmvCfN4: 200, _ijnZb_6aHA: 95 };
  if (window.__ytReadyDelay === undefined) window.__ytReadyDelay = 300;

  function Player(target, opts) {
    const self = this;
    let base = 0;
    let since = null;
    let dead = false;
    const id = opts.videoId;
    const duration = () => window.__ytDurations[id] || 120;
    const now = () => Math.min(duration(), since === null ? base : base + (performance.now() - since) / 1000);
    const state = (s) => opts.events && opts.events.onStateChange && opts.events.onStateChange({ data: s, target: self });

    const frame = document.createElement("div");
    frame.dataset.fakeYt = id;
    frame.style.cssText = "width:100%;height:100%;display:grid;place-items:center;color:#777;font:13px sans-serif;cursor:pointer;background:#111";
    frame.textContent = "player simulado · " + id;
    target.replaceWith(frame);
    stats.created++;
    stats.players.add(self);

    const play = () => {
      if (since !== null) return;
      if (base >= duration()) base = 0;
      since = performance.now();
      state(PLAYING);
    };
    const pause = () => {
      if (since === null) return;
      base = now();
      since = null;
      state(PAUSED);
    };
    frame.addEventListener("click", () => (since === null ? play() : pause()));

    self.destroy = () => {
      if (dead) return;
      dead = true;
      clearTimeout(timer);
      stats.destroyed++;
      stats.players.delete(self);
      frame.remove();
    };

    const timer = setTimeout(() => {
      if (dead) return;
      Object.assign(self, {
        videoId: id,
        playVideo: play,
        pauseVideo: pause,
        getCurrentTime: now,
        getDuration: duration,
        getPlayerState: () => (since === null ? PAUSED : PLAYING),
        seekTo(t) {
          const playing = since !== null;
          base = Math.max(0, Math.min(duration(), t));
          since = playing ? performance.now() : null;
        },
      });
      stats.ready++;
      opts.events && opts.events.onReady && opts.events.onReady({ target: self });
    }, window.__ytReadyDelay);
  }

  window.YT = { Player: Player, PlayerState: { PLAYING: PLAYING, PAUSED: PAUSED } };
  if (window.onYouTubeIframeAPIReady) window.onYouTubeIframeAPIReady();
})();
