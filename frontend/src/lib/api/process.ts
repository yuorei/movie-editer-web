import { apiPost } from "./client";

export interface TrimRequest {
  project_id: string;
  clip_id: string;
  start: number;
  end: number;
}

export interface EffectRequest {
  project_id: string;
  clip_id: string;
  effect: {
    id: string;
    type: string;
    parameters: Record<string, number | string | boolean>;
    enabled: boolean;
  };
}

export interface TransitionRequest {
  project_id: string;
  transition: {
    id: string;
    type: string;
    duration: number;
    clip_a_id: string;
    clip_b_id: string;
  };
}

export interface ChromaKeyRequest {
  project_id: string;
  clip_id: string;
  color: string;
  similarity: number;
  blend: number;
}

export interface AudioProcessRequest {
  project_id: string;
  clip_id: string;
  volume: number;
  fade_in: number;
  fade_out: number;
  normalize: boolean;
}

export interface TextRenderRequest {
  project_id: string;
  clip_id: string;
  text_overlay: {
    id: string;
    text: string;
    font_family: string;
    font_size: number;
    color: string;
    x: number;
    y: number;
    start_time: number;
    end_time: number;
    bold: boolean;
    italic: boolean;
  };
}

export function processTrim(req: TrimRequest) {
  return apiPost("/process/trim", req);
}

export function processEffect(req: EffectRequest) {
  return apiPost("/process/effect", req);
}

export function processTransition(req: TransitionRequest) {
  return apiPost("/process/transition", req);
}

export function processChromaKey(req: ChromaKeyRequest) {
  return apiPost("/process/chromakey", req);
}

export function processAudio(req: AudioProcessRequest) {
  return apiPost("/process/audio", req);
}

export function processText(req: TextRenderRequest) {
  return apiPost("/process/text", req);
}

export interface EqualizerRequest {
  project_id: string;
  clip_id: string;
  bands: { frequency: number; gain: number }[];
}

export interface NoiseRemovalRequest {
  project_id: string;
  clip_id: string;
  strength: number;
}

export interface NormalizeRequest {
  project_id: string;
  clip_id: string;
  target_level: number;
}

export interface MaskRequest {
  project_id: string;
  clip_id: string;
  mask: {
    type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    feather: number;
    invert: boolean;
  };
}

export interface PipRequest {
  project_id: string;
  clip_id: string;
  pip: {
    enabled: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    opacity: number;
  };
}

export function processEqualizer(req: EqualizerRequest) {
  return apiPost("/process/equalizer", req);
}

export function processNoiseRemoval(req: NoiseRemovalRequest) {
  return apiPost("/process/noise-removal", req);
}

export function processNormalize(req: NormalizeRequest) {
  return apiPost("/process/normalize", req);
}

export function processMask(req: MaskRequest) {
  return apiPost("/process/mask", req);
}

export function processPip(req: PipRequest) {
  return apiPost("/process/pip", req);
}
