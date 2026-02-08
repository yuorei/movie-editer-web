import { Effect, Keyframe } from "@/types/timeline";
import { interpolateValue } from "./interpolate";

/**
 * エフェクト配列とキーフレームからCSS filterとtransform文字列を生成する。
 * ブラウザのCSS filterを使ってリアルタイムにエフェクトをプレビューする。
 */

interface EffectStyles {
  filter: string;
  transform: string;
  clipPath?: string;
}

/** エフェクトパラメータの値を取得（キーフレーム補間対応） */
function getEffectValue(
  effect: Effect,
  key: string,
  defaultValue: number,
  keyframes: Keyframe[] | undefined,
  clipLocalTime: number
): number {
  // キーフレームがあればそちらを優先
  if (keyframes && keyframes.length > 0) {
    const property = `effect.${effect.id}.${key}`;
    const interpolated = interpolateValue(keyframes, property, clipLocalTime);
    if (interpolated !== null) return interpolated;
  }
  return Number(effect.parameters[key] ?? defaultValue);
}

/** Effect[] を CSS filter + transform 文字列に変換 */
export function buildEffectStyles(
  effects: Effect[],
  keyframes?: Keyframe[],
  clipLocalTime?: number
): EffectStyles {
  const filters: string[] = [];
  const transforms: string[] = [];
  let clipPath: string | undefined;
  const time = clipLocalTime ?? 0;

  for (const effect of effects) {
    if (!effect.enabled) continue;

    switch (effect.type) {
      case "brightness": {
        // パラメータ: -1〜1 → CSS brightness: 0〜2 (0がデフォルト→1.0)
        const value = getEffectValue(effect, "value", 0, keyframes, time);
        filters.push(`brightness(${1 + value})`);
        break;
      }
      case "contrast": {
        // パラメータ: 0〜3 → CSS contrast: 0〜3 (1がデフォルト→1.0)
        const value = getEffectValue(effect, "value", 1, keyframes, time);
        filters.push(`contrast(${value})`);
        break;
      }
      case "saturation": {
        // パラメータ: 0〜3 → CSS saturate: 0〜3 (1がデフォルト→1.0)
        const value = getEffectValue(effect, "value", 1, keyframes, time);
        filters.push(`saturate(${value})`);
        break;
      }
      case "sepia": {
        filters.push("sepia(1)");
        break;
      }
      case "monochrome": {
        filters.push("grayscale(1)");
        break;
      }
      case "blur": {
        // パラメータ: 1〜20 (px)
        const value = getEffectValue(effect, "value", 5, keyframes, time);
        filters.push(`blur(${value}px)`);
        break;
      }
      case "rotate": {
        // パラメータ: 0〜360 (deg)
        const angle = getEffectValue(effect, "angle", 0, keyframes, time);
        transforms.push(`rotate(${angle}deg)`);
        break;
      }
      case "chromakey": {
        // クロマキーはCSS単体では不可 — バックエンドFFmpegで処理
        // プレビューではスキップ（将来Canvas/WebGL対応可能）
        break;
      }
      case "crop": {
        const cx = getEffectValue(effect, "x", 0, keyframes, time);
        const cy = getEffectValue(effect, "y", 0, keyframes, time);
        const cw = getEffectValue(effect, "width", 100, keyframes, time);
        const ch = getEffectValue(effect, "height", 100, keyframes, time);
        // inset(top right bottom left)
        const top = cy;
        const left = cx;
        const bottom = Math.max(0, 100 - cy - ch);
        const right = Math.max(0, 100 - cx - cw);
        clipPath = `inset(${top}% ${right}% ${bottom}% ${left}%)`;
        break;
      }
    }
  }

  return {
    filter: filters.length > 0 ? filters.join(" ") : "none",
    transform: transforms.length > 0 ? transforms.join(" ") : "none",
    clipPath,
  };
}
