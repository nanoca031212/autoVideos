export interface VideoItem {
  id: string;
  file: File;
  url: string;
  name: string;
  thumbnail?: string;
}

export interface WatermarkState {
  file: File | null;
  url: string | null;
  xPct: number;
  yPct: number;
  widthPct: number;
  opacity: number;
}

export interface TransformState {
  scale: number;
  offsetXPct: number;
  offsetYPct: number;
}

export const DEFAULT_WATERMARK: WatermarkState = {
  file: null,
  url: null,
  xPct: 50,
  yPct: 50,
  widthPct: 25,
  opacity: 1,
};

export const DEFAULT_TRANSFORM: TransformState = {
  scale: 1,
  offsetXPct: 0,
  offsetYPct: 0,
};
