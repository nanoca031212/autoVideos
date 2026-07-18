import type { TransformState, VideoItem, WatermarkState } from "@/lib/types";

export const EXPORT_WIDTH = 1080;
export const EXPORT_HEIGHT = 1920;

type MediaElementWithCapture = HTMLVideoElement & {
  captureStream?: () => MediaStream;
};

function pickMimeType(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
  ];
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported(candidate.mimeType)
    ) {
      return candidate;
    }
  }
  return { mimeType: "video/webm", extension: "webm" };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Falha ao carregar a marca d'água"));
    img.src = url;
  });
}

export function isExportSupported(): boolean {
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof document.createElement("canvas").captureStream === "function"
  );
}

export async function exportVideo(
  item: VideoItem,
  transform: TransformState,
  watermark: WatermarkState,
  onProgress?: (ratio: number) => void
): Promise<{ blob: Blob; extension: string }> {
  const video = document.createElement("video") as MediaElementWithCapture;
  video.src = item.url;
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  await new Promise<void>((resolve, reject) => {
    video.addEventListener("loadedmetadata", () => resolve(), { once: true });
    video.addEventListener("error", () => reject(new Error("Falha ao carregar o vídeo")), {
      once: true,
    });
  });

  const watermarkImg = watermark.url ? await loadImage(watermark.url) : null;

  const canvas = document.createElement("canvas");
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");

  const vidW = video.videoWidth;
  const vidH = video.videoHeight;

  // reproduz o mesmo cálculo de object-fit: cover + pan/zoom usado na prévia
  const coverScale = Math.max(EXPORT_WIDTH / vidW, EXPORT_HEIGHT / vidH);
  const coverW = vidW * coverScale;
  const coverH = vidH * coverScale;
  const coverX = (EXPORT_WIDTH - coverW) / 2;
  const coverY = (EXPORT_HEIGHT - coverH) / 2;

  const centerX = EXPORT_WIDTH / 2;
  const centerY = EXPORT_HEIGHT / 2;
  const drawW = coverW * transform.scale;
  const drawH = coverH * transform.scale;
  const drawX = centerX + (coverX - centerX) * transform.scale + (transform.offsetXPct / 100) * EXPORT_WIDTH;
  const drawY = centerY + (coverY - centerY) * transform.scale + (transform.offsetYPct / 100) * EXPORT_HEIGHT;

  let wmDrawW = 0;
  let wmDrawH = 0;
  let wmX = 0;
  let wmY = 0;
  if (watermarkImg) {
    wmDrawW = (watermark.widthPct / 100) * EXPORT_WIDTH;
    wmDrawH = wmDrawW * (watermarkImg.naturalHeight / watermarkImg.naturalWidth);
    wmX = (watermark.xPct / 100) * EXPORT_WIDTH - wmDrawW / 2;
    wmY = (watermark.yPct / 100) * EXPORT_HEIGHT - wmDrawH / 2;
  }

  function drawFrame() {
    if (!ctx) return;
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    ctx.drawImage(video, 0, 0, vidW, vidH, drawX, drawY, drawW, drawH);
    if (watermarkImg) {
      ctx.globalAlpha = watermark.opacity;
      ctx.drawImage(watermarkImg, wmX, wmY, wmDrawW, wmDrawH);
      ctx.globalAlpha = 1;
    }
  }

  const canvasStream = canvas.captureStream(30);
  const audioTracks = video.captureStream ? video.captureStream().getAudioTracks() : [];
  const combinedStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);

  const { mimeType, extension } = pickMimeType();
  const recorder = new MediaRecorder(combinedStream, { mimeType });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const recordingDone = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  let rafId = 0;
  function tick() {
    drawFrame();
    if (onProgress && video.duration > 0) {
      onProgress(Math.min(1, video.currentTime / video.duration));
    }
    if (!video.ended) {
      rafId = requestAnimationFrame(tick);
    }
  }

  recorder.start();
  await video.play();
  tick();

  await new Promise<void>((resolve) => {
    video.addEventListener(
      "ended",
      () => {
        cancelAnimationFrame(rafId);
        resolve();
      },
      { once: true }
    );
  });

  recorder.stop();
  const blob = await recordingDone;
  video.remove();
  return { blob, extension };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
