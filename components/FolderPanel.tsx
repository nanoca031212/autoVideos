"use client";

import { useRef } from "react";
import type { VideoItem } from "@/lib/types";

interface Props {
  videos: VideoItem[];
  selectedId: string | null;
  includedIds: Set<string>;
  onSelect: (id: string) => void;
  onToggleIncluded: (id: string) => void;
  onToggleAll: () => void;
  onFilesSelected: (files: FileList) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export default function FolderPanel({
  videos,
  selectedId,
  includedIds,
  onSelect,
  onToggleIncluded,
  onToggleAll,
  onFilesSelected,
  onRemove,
  onClearAll,
}: Props) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const allIncluded = videos.length > 0 && includedIds.size === videos.length;

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-neutral-800 bg-neutral-950">
      <div className="space-y-2 border-b border-neutral-800 p-4">
        <button
          onClick={() => folderInputRef.current?.click()}
          className="w-full rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/20"
        >
          Selecionar pasta de vídeos
        </button>
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // atributos não padrão do input, usados para permitir seleção de pasta
          {...{ webkitdirectory: "", directory: "" }}
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onFilesSelected(e.target.files);
            }
            e.target.value = "";
          }}
        />

        <button
          onClick={() => filesInputRef.current?.click()}
          className="w-full rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-neutral-300 transition hover:border-white/20 hover:text-white"
        >
          Adicionar vídeos avulsos
        </button>
        <input
          ref={filesInputRef}
          type="file"
          multiple
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onFilesSelected(e.target.files);
            }
            e.target.value = "";
          }}
        />

        <p className="text-center text-[11px] text-neutral-600">
          ou arraste e solte os vídeos em qualquer lugar da tela
        </p>

        {videos.length > 0 && (
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>
              {includedIds.size} de {videos.length} selecionados
            </span>
            <div className="flex items-center gap-3">
              <button onClick={onToggleAll} className="text-neutral-300 hover:text-white">
                {allIncluded ? "Desmarcar todos" : "Marcar todos"}
              </button>
              <button onClick={onClearAll} className="text-red-400 hover:text-red-300">
                Limpar
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {videos.length === 0 ? (
          <p className="p-4 text-center text-sm text-neutral-500">
            Nenhum vídeo carregado ainda. Selecione uma pasta para começar.
          </p>
        ) : (
          <ul className="space-y-1">
            {videos.map((video) => (
              <li key={video.id} className="group relative">
                <button
                  onClick={() => onSelect(video.id)}
                  className={`flex w-full items-center gap-3 rounded-lg p-2 pr-7 text-left transition ${
                    selectedId === video.id ? "bg-white/15" : "hover:bg-white/5"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={includedIds.has(video.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => onToggleIncluded(video.id)}
                    className="shrink-0"
                  />
                  <div className="h-12 w-8 shrink-0 overflow-hidden rounded bg-neutral-800">
                    {video.thumbnail && (
                      <img src={video.thumbnail} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <span className="truncate text-sm text-neutral-200">{video.name}</span>
                </button>
                <button
                  onClick={() => onRemove(video.id)}
                  title="Remover vídeo"
                  className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-1 text-neutral-500 opacity-0 transition hover:text-red-400 group-hover:opacity-100"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
