"use client";

import { useRef } from "react";
import type { TransformState, VideoItem, WatermarkState } from "@/lib/types";
import { clamp } from "@/lib/utils";

interface Props {
  video: VideoItem | null;
  transform: TransformState;
  watermark: WatermarkState;
  onTransformChange: (t: TransformState) => void;
  onWatermarkChange: (w: WatermarkState) => void;
}

export default function EditorCanvas({
  video,
  transform,
  watermark,
  onTransformChange,
  onWatermarkChange,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null);

  function handlePanPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startOffsetX = transform.offsetXPct;
    const startOffsetY = transform.offsetYPct;
    const maxOffset = (transform.scale - 1) * 50;

    function onMove(ev: PointerEvent) {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      onTransformChange({
        scale: transform.scale,
        offsetXPct: clamp(startOffsetX + dxPct, -maxOffset, maxOffset),
        offsetYPct: clamp(startOffsetY + dyPct, -maxOffset, maxOffset),
      });
    }
    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function handleWatermarkPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();

    function onMove(ev: PointerEvent) {
      const xPct = ((ev.clientX - rect.left) / rect.width) * 100;
      const yPct = ((ev.clientY - rect.top) / rect.height) * 100;
      onWatermarkChange({
        ...watermark,
        xPct: clamp(xPct, 0, 100),
        yPct: clamp(yPct, 0, 100),
      });
    }
    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function handleResizePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const startWidthPct = watermark.widthPct;

    function onMove(ev: PointerEvent) {
      // a marca d'água é ancorada pelo centro, então o arrasto na borda
      // altera a largura total em 2x o deslocamento
      const dxPct = ((ev.clientX - startX) / rect.width) * 100 * 2;
      onWatermarkChange({
        ...watermark,
        widthPct: Math.max(2, startWidthPct + dxPct),
      });
    }
    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <div
        ref={frameRef}
        className="relative w-full max-w-[340px] overflow-hidden rounded-xl bg-black shadow-2xl ring-1 ring-white/10"
        style={{ aspectRatio: "9 / 16" }}
      >
        {video ? (
          <video
            key={video.id}
            src={video.url}
            muted
            loop
            autoPlay
            playsInline
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
            style={{
              transform: `translate(${transform.offsetXPct}%, ${transform.offsetYPct}%) scale(${transform.scale})`,
              transformOrigin: "center center",
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-neutral-600">
            Selecione um vídeo à esquerda
          </div>
        )}

        {video && (
          <div
            onPointerDown={handlePanPointerDown}
            className="absolute inset-0 cursor-grab active:cursor-grabbing"
          />
        )}

        {watermark.url && (
          <div
            className="absolute select-none"
            style={{
              left: `${watermark.xPct}%`,
              top: `${watermark.yPct}%`,
              width: `${watermark.widthPct}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <img
              src={watermark.url}
              alt="Marca d'água"
              draggable={false}
              onPointerDown={handleWatermarkPointerDown}
              className="w-full cursor-grab select-none active:cursor-grabbing"
              style={{ opacity: watermark.opacity }}
            />
            <div
              onPointerDown={handleResizePointerDown}
              title="Arraste para redimensionar"
              className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-neutral-900 shadow"
            />
          </div>
        )}
      </div>
      <p className="text-xs text-neutral-500">Formato de saída fixo: 9:16</p>
    </div>
  );
}
