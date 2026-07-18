"use client";

import { DEFAULT_TRANSFORM, type TransformState } from "@/lib/types";
import { clamp } from "@/lib/utils";

interface Props {
  transform: TransformState;
  onChange: (t: TransformState) => void;
}

export default function TransformControls({ transform, onChange }: Props) {
  function handleScaleChange(scale: number) {
    const maxOffset = (scale - 1) * 50;
    onChange({
      scale,
      offsetXPct: clamp(transform.offsetXPct, -maxOffset, maxOffset),
      offsetYPct: clamp(transform.offsetYPct, -maxOffset, maxOffset),
    });
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
        Corte / Enquadramento
      </h2>
      <div>
        <label className="mb-1 flex justify-between text-xs text-neutral-400">
          <span>Zoom</span>
          <span>{transform.scale.toFixed(2)}x</span>
        </label>
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={transform.scale}
          onChange={(e) => handleScaleChange(Number(e.target.value))}
          className="w-full"
        />
      </div>
      <p className="text-xs text-neutral-500">
        Arraste o vídeo na prévia para reposicionar o enquadramento dentro do quadro 9:16.
      </p>
      <button
        onClick={() => onChange(DEFAULT_TRANSFORM)}
        className="text-xs text-neutral-400 hover:text-neutral-200"
      >
        Redefinir
      </button>
    </section>
  );
}
