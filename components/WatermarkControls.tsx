"use client";

import type { WatermarkState } from "@/lib/types";

interface Props {
  watermark: WatermarkState;
  onChange: (w: WatermarkState) => void;
}

export default function WatermarkControls({ watermark, onChange }: Props) {
  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (watermark.url) URL.revokeObjectURL(watermark.url);
    const url = URL.createObjectURL(file);
    onChange({ ...watermark, file, url, xPct: 50, yPct: 50 });
    e.target.value = "";
  }

  function handleRemove() {
    if (watermark.url) URL.revokeObjectURL(watermark.url);
    onChange({ ...watermark, file: null, url: null });
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
        Marca d&apos;água
      </h2>

      {!watermark.url ? (
        <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-neutral-700 px-3 py-6 text-center text-sm text-neutral-400 transition hover:border-neutral-500 hover:text-neutral-200">
          Enviar imagem (PNG)
          <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </label>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={watermark.url}
              alt="Marca d'água"
              className="h-12 w-12 rounded bg-neutral-800 object-contain p-1"
            />
            <button onClick={handleRemove} className="text-xs text-red-400 hover:text-red-300">
              Remover
            </button>
          </div>

          <div>
            <label className="mb-1 flex justify-between text-xs text-neutral-400">
              <span>Tamanho</span>
              <span className="flex items-center gap-1">
                <input
                  type="number"
                  min={2}
                  step={1}
                  value={Math.round(watermark.widthPct)}
                  onChange={(e) =>
                    onChange({
                      ...watermark,
                      widthPct: Math.max(2, Number(e.target.value) || 2),
                    })
                  }
                  className="w-16 rounded border border-neutral-700 bg-neutral-900 px-1 py-0.5 text-right text-neutral-200"
                />
                <span>%</span>
              </span>
            </label>
            <input
              type="range"
              min={2}
              max={300}
              value={Math.min(watermark.widthPct, 300)}
              onChange={(e) => onChange({ ...watermark, widthPct: Number(e.target.value) })}
              className="w-full"
            />
            <p className="mt-1 text-[11px] text-neutral-600">
              O controle deslizante vai até 300%, mas o campo numérico e a alça no canto da
              prévia permitem qualquer tamanho.
            </p>
          </div>

          <div>
            <label className="mb-1 flex justify-between text-xs text-neutral-400">
              <span>Opacidade</span>
              <span>{Math.round(watermark.opacity * 100)}%</span>
            </label>
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(watermark.opacity * 100)}
              onChange={(e) => onChange({ ...watermark, opacity: Number(e.target.value) / 100 })}
              className="w-full"
            />
          </div>

          <button
            onClick={() => onChange({ ...watermark, xPct: 50, yPct: 50 })}
            className="text-xs text-neutral-400 hover:text-neutral-200"
          >
            Centralizar posição
          </button>
        </div>
      )}
    </section>
  );
}
