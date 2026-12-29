"use client";

import { useEffect, useRef, type MutableRefObject } from "react";

export type VoiceTaps = {
  mic: AnalyserNode | null;
  voice: AnalyserNode | null;
};

type Phase = "idle" | "connecting" | "listening" | "speaking";

const POINTS = 84;

function rms(data: Uint8Array) {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const centered = (data[i] - 128) / 128;
    sum += centered * centered;
  }
  return Math.sqrt(sum / data.length);
}

function prepareLogo(image: HTMLImageElement) {
  const sheet = document.createElement("canvas");
  sheet.width = image.naturalWidth;
  sheet.height = image.naturalHeight;
  const paint = sheet.getContext("2d", { willReadFrequently: true });
  if (!paint) return sheet;
  paint.drawImage(image, 0, 0);
  const pixels = paint.getImageData(0, 0, sheet.width, sheet.height);
  const cx = (sheet.width - 1) / 2;
  const cy = (sheet.height - 1) / 2;
  const keep = Math.min(sheet.width, sheet.height) * 0.39;
  const fade = Math.min(sheet.width, sheet.height) * 0.49;
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      const i = (y * sheet.width + x) * 4;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist <= keep) {
        pixels.data[i + 3] = 255;
        continue;
      }
      const light = pixels.data[i] + pixels.data[i + 1] + pixels.data[i + 2];
      if (dist >= fade || light < 16) {
        pixels.data[i + 3] = 0;
      } else {
        pixels.data[i + 3] = Math.max(0, Math.min(255, Math.round((light - 16) * 2.4)));
      }
    }
  }
  paint.putImageData(pixels, 0, 0);
  return sheet;
}

export function VoiceOrb({ phase, taps }: { phase: Phase; taps: MutableRefObject<VoiceTaps> }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const logo = new Image();
    let mark: HTMLCanvasElement | null = null;
    logo.onload = () => {
      mark = prepareLogo(logo);
    };
    logo.src = "/logo.png";

    const freq = new Uint8Array(128);
    const time = new Uint8Array(256);
    const smooth = new Float32Array(POINTS);
    let frame = 0;
    let running = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const draw = (now: number) => {
      if (!running) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const logoSize = Math.min(width, height) * 0.58;
      const ring = logoSize * 0.46;
      const reach = Math.min(width, height) * 0.49;
      const current = phaseRef.current;
      const tap = current === "speaking" ? taps.current.voice : current === "listening" ? taps.current.mic : null;

      let energy = 0;
      if (tap && !motion.matches) {
        tap.getByteFrequencyData(freq);
        tap.getByteTimeDomainData(time);
        energy = Math.min(1, rms(time) * 4.2);
      }

      const t = now / 1000;
      for (let i = 0; i < POINTS; i++) {
        const angle = (i / POINTS) * Math.PI * 2;
        let target = 0.12;
        if (!motion.matches) {
          const breath = 0.5 + 0.5 * Math.sin(t * 1.7 + angle * 2);
          const syllable = Math.abs(Math.sin(t * 3.4 + i * 0.55)) * Math.abs(Math.sin(t * 1.1 + i * 0.17));
          const idle = 0.22 + breath * 0.16 + syllable * 0.28;
          if (tap && energy > 0.015) {
            const bin = 2 + Math.floor((i / POINTS) * 42);
            const speech = (freq[bin] || 0) / 255;
            const voiced = Math.max(0, Math.sin(angle * 3 + t * 9)) * energy;
            target = 0.16 + speech * 0.78 + voiced * 0.22 + energy * 0.12;
          } else if (current === "connecting") {
            target = 0.28 + Math.sin(t * 4 + angle * 3) * 0.12;
          } else {
            target = idle;
          }
        }
        smooth[i] += (target - smooth[i]) * (tap && energy > 0.015 ? 0.42 : 0.16);
      }

      const glow = ctx.createRadialGradient(cx, cy, logoSize * 0.34, cx, cy, reach);
      glow.addColorStop(0, "rgba(104, 224, 240, 0)");
      glow.addColorStop(0.42, `rgba(104, 224, 240, ${0.1 + energy * 0.2})`);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, reach, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(cx, cy, logoSize * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      if (mark) {
        ctx.drawImage(mark, cx - logoSize / 2, cy - logoSize / 2, logoSize, logoSize);
      } else if (logo.complete && logo.naturalWidth > 0) {
        mark = prepareLogo(logo);
        ctx.drawImage(mark, cx - logoSize / 2, cy - logoSize / 2, logoSize, logoSize);
      }

      if (!motion.matches) {
        for (let i = 0; i < POINTS; i++) {
          const angle = (i / POINTS) * Math.PI * 2 - Math.PI / 2;
          const inner = ring * 1.08;
          const outer = inner + (reach - inner) * smooth[i];
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
          ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
          const cyan = i % 2 === 0;
          ctx.strokeStyle = cyan ? "rgba(104, 224, 240, 0.95)" : "rgba(176, 132, 255, 0.88)";
          ctx.lineWidth = cyan ? 2.6 : 2.1;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }

      const drawWave = (lift: number, color: string, line: number) => {
        ctx.beginPath();
        for (let i = 0; i <= POINTS; i++) {
          const index = i % POINTS;
          const angle = (index / POINTS) * Math.PI * 2 - Math.PI / 2;
          const radius = ring * 1.02 + (reach - ring) * smooth[index] * lift;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = color;
        ctx.lineWidth = line;
        ctx.lineJoin = "round";
        ctx.stroke();
      };

      drawWave(0.55, "rgba(176, 132, 255, 0.7)", 2);
      drawWave(0.92, "rgba(255, 255, 255, 0.78)", 1.6);

      frame = window.requestAnimationFrame(draw);
    };

    frame = window.requestAnimationFrame(draw);
    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
    };
  }, [taps]);

  return <canvas ref={canvasRef} className="orbit-canvas" aria-hidden="true" />;
}
