"use client";

import { useEffect, useMemo, useState } from "react";
import EditorCanvas from "@/components/EditorCanvas";
import FolderPanel from "@/components/FolderPanel";
import TransformControls from "@/components/TransformControls";
import WatermarkControls from "@/components/WatermarkControls";
import {
  DEFAULT_TRANSFORM,
  DEFAULT_WATERMARK,
  type TransformState,
  type VideoItem,
  type WatermarkState,
} from "@/lib/types";
import { generateThumbnail, isVideoFile } from "@/lib/video";
import { downloadBlob, exportVideo, isExportSupported } from "@/lib/export";

function fileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

interface ExportState {
  current: number;
  total: number;
  name: string;
}

export default function Home() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [includedIds, setIncludedIds] = useState<Set<string>>(new Set());
  const [watermark, setWatermark] = useState<WatermarkState>(DEFAULT_WATERMARK);
  const [transform, setTransform] = useState<TransformState>(DEFAULT_TRANSFORM);
  const [dragDepth, setDragDepth] = useState(0);
  const [exportState, setExportState] = useState<ExportState | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const selectedVideo = useMemo(
    () => videos.find((v) => v.id === selectedId) ?? null,
    [videos, selectedId],
  );

  // adiciona vídeos ao lote atual (seleção de pasta, seleção avulsa ou arrastar-e-soltar)
  function addFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList).filter(isVideoFile);
    if (incoming.length === 0) return;

    setVideos((prev) => {
      const existingKeys = new Set(prev.map((v) => fileKey(v.file)));
      const newItems: VideoItem[] = incoming
        .filter((file) => !existingKeys.has(fileKey(file)))
        .map((file) => ({
          id: crypto.randomUUID(),
          file,
          url: URL.createObjectURL(file),
          name: file.name,
        }));

      if (newItems.length === 0) return prev;

      setIncludedIds((prevIncluded) => {
        const next = new Set(prevIncluded);
        newItems.forEach((item) => next.add(item.id));
        return next;
      });

      setSelectedId((prevSelected) => prevSelected ?? newItems[0].id);

      return [...prev, ...newItems];
    });
  }

  function removeVideo(id: string) {
    const removedIndex = videos.findIndex((v) => v.id === id);
    const removed = videos[removedIndex];
    if (removed) URL.revokeObjectURL(removed.url);

    const remaining = videos.filter((v) => v.id !== id);
    setVideos(remaining);
    setIncludedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setSelectedId((prev) => {
      if (prev !== id) return prev;
      return remaining[Math.min(removedIndex, remaining.length - 1)]?.id ?? null;
    });
  }

  function clearAll() {
    videos.forEach((v) => URL.revokeObjectURL(v.url));
    setVideos([]);
    setIncludedIds(new Set());
    setSelectedId(null);
  }

  function toggleIncluded(id: string) {
    setIncludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setIncludedIds((prev) =>
      prev.size === videos.length
        ? new Set()
        : new Set(videos.map((v) => v.id)),
    );
  }

  // gera as miniaturas sequencialmente para não sobrecarregar o navegador
  useEffect(() => {
    let cancelled = false;

    async function run() {
      for (const item of videos) {
        if (cancelled) return;
        if (item.thumbnail) continue;
        try {
          const thumbnail = await generateThumbnail(item.file);
          if (cancelled) return;
          setVideos((prev) =>
            prev.map((v) => (v.id === item.id ? { ...v, thumbnail } : v)),
          );
        } catch {
          // sem miniatura disponível, segue para o próximo
        }
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [videos]);

  async function handleExport() {
    if (!isExportSupported()) {
      setExportError("Este navegador não suporta exportação de vídeo (MediaRecorder indisponível).");
      return;
    }

    const toExport = videos.filter((v) => includedIds.has(v.id));
    if (toExport.length === 0) return;

    setExportError(null);
    let failures = 0;

    for (let i = 0; i < toExport.length; i++) {
      const item = toExport[i];
      setExportState({ current: i + 1, total: toExport.length, name: item.name });
      try {
        const { blob, extension } = await exportVideo(item, transform, watermark);
        const base = item.name.replace(/\.[^./\\]+$/, "");
        downloadBlob(blob, `${base}_9x16.${extension}`);
      } catch (err) {
        failures += 1;
        console.error(`Falha ao exportar ${item.name}`, err);
      }
    }

    setExportState(null);
    if (failures > 0) {
      setExportError(`${failures} de ${toExport.length} vídeo(s) falharam ao exportar.`);
    }
  }

  function handleDragEnter(e: React.DragEvent) {
    e.preventDefault();
    if (e.dataTransfer.types.includes("Files")) setDragDepth((d) => d + 1);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setDragDepth((d) => Math.max(0, d - 1));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragDepth(0);
    if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }

  return (
    <div
      className="relative flex h-screen w-full overflow-hidden bg-neutral-900 text-white"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {dragDepth > 0 && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center border-4 border-dashed border-white/60 bg-black/60">
          <p className="text-lg font-medium text-white">Solte os vídeos para adicioná-los</p>
        </div>
      )}

      <FolderPanel
        videos={videos}
        selectedId={selectedId}
        includedIds={includedIds}
        onSelect={setSelectedId}
        onToggleIncluded={toggleIncluded}
        onToggleAll={toggleAll}
        onFilesSelected={addFiles}
        onRemove={removeVideo}
        onClearAll={clearAll}
      />

      <EditorCanvas
        video={selectedVideo}
        transform={transform}
        watermark={watermark}
        onTransformChange={setTransform}
        onWatermarkChange={setWatermark}
      />

      <aside className="flex h-full w-80 shrink-0 flex-col gap-6 overflow-y-auto border-l border-neutral-800 bg-neutral-950 p-4">
        <WatermarkControls watermark={watermark} onChange={setWatermark} />
        <TransformControls transform={transform} onChange={setTransform} />

        <div className="mt-auto space-y-2 border-t border-neutral-800 pt-4">
          <button
            disabled
            title="Exportação em lote ainda não implementada"
            className="w-full cursor-not-allowed rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-neutral-500"
          >
            Exportar em lote (em breve)
          </button>
          <p className="text-center text-xs text-neutral-600">
            {includedIds.size} vídeo(s) prontos para exportação futura
          </p>
        </div>
      </aside>
    </div>
  );
}
