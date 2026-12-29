"use client";

import { useEffect, useRef } from "react";

const HLS_SRC = "/hls/master.m3u8";

/**
 * Video de fondo "Video Zallud Home" en alta calidad, servido como HLS adaptativo
 * (720p, 1080p, 1440p y 4K) desde el mismo dominio.
 * Safari/iOS lo reproduce de forma nativa; el resto usa hls.js cargado en el cliente.
 * Con prefers-reduced-motion, o si el video falla, queda el póster.
 */
export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hls: { destroy: () => void } | null = null;
    let cancelled = false;
    let started = false;

    const play = () => {
      video.muted = true;
      void video.play().catch(() => undefined);
    };

    const start = () => {
      if (started || motion.matches) return;
      started = true;
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = HLS_SRC;
        play();
        return;
      }
      void import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled) return;
          if (!Hls.isSupported()) return;
          const player = new Hls({
            // Empieza estimando una conexión rápida para mostrar alta calidad desde el inicio.
            abrEwmaDefaultEstimate: 8_000_000,
            capLevelToPlayerSize: true,
            startLevel: -1,
          });
          hls = player;
          player.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal) {
              player.destroy();
              hls = null;
            }
          });
          player.loadSource(HLS_SRC);
          player.attachMedia(video);
          player.on(Hls.Events.MANIFEST_PARSED, play);
        })
        .catch(() => undefined);
    };

    // Ronda 6: el video nuevo muestra a una sola persona, sentada a la izquierda del centro y casi quieta.
    // En móvil vertical basta un encuadre fijo (object-position 40% 50% en CSS), sin paneo.

    const stop = () => {
      video.pause();
    };

    const onMotionChange = () => {
      if (motion.matches) stop();
      else {
        start();
        if (started) play();
      }
    };

    start();
    motion.addEventListener("change", onMotionChange);
    return () => {
      cancelled = true;
      motion.removeEventListener("change", onMotionChange);
      hls?.destroy();
    };
  }, []);

  return (
    <video
      ref={videoRef}
      className="hero-video"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      poster="/home-zallud-poster.jpg"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
  );
}
