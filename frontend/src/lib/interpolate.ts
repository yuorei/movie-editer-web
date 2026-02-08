import { EasingType, Keyframe } from "@/types/timeline";

/** Linear interpolation */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Easing functions */
function easeIn(t: number): number {
  return t * t;
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function applyEasing(t: number, easing: EasingType): number {
  switch (easing) {
    case "ease_in":
      return easeIn(t);
    case "ease_out":
      return easeOut(t);
    case "ease_in_out":
      return easeInOut(t);
    case "linear":
    default:
      return t;
  }
}

/** Interpolate a property value at a given time */
export function interpolateValue(
  keyframes: Keyframe[],
  property: string,
  time: number
): number | null {
  // Filter keyframes for this property
  const propKeyframes = keyframes
    .filter((kf) => kf.property === property)
    .sort((a, b) => a.time - b.time);

  if (propKeyframes.length === 0) return null;

  // Before first keyframe
  if (time <= propKeyframes[0].time) {
    return propKeyframes[0].value;
  }

  // After last keyframe
  if (time >= propKeyframes[propKeyframes.length - 1].time) {
    return propKeyframes[propKeyframes.length - 1].value;
  }

  // Find surrounding keyframes
  for (let i = 0; i < propKeyframes.length - 1; i++) {
    const kfA = propKeyframes[i];
    const kfB = propKeyframes[i + 1];

    if (time >= kfA.time && time <= kfB.time) {
      const duration = kfB.time - kfA.time;
      if (duration === 0) return kfA.value;

      const t = (time - kfA.time) / duration;
      const easedT = applyEasing(t, kfB.easing);
      return lerp(kfA.value, kfB.value, easedT);
    }
  }

  return null;
}

/** Get all unique properties from keyframes */
export function getKeyframeProperties(keyframes: Keyframe[]): string[] {
  const props = new Set<string>();
  for (const kf of keyframes) {
    props.add(kf.property);
  }
  return Array.from(props);
}
