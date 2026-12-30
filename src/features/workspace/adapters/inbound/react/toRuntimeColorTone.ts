import type { ColorToneDefinition } from '@ankhorage/zora';

/*** Copy the consumer-owned tone catalogue into Runtime's serializable state. */
export function toRuntimeColorTone(tone: ColorToneDefinition) {
  return {
    accent: tone.accent,
    accentTarget: { chroma: tone.accentTarget.chroma, lightness: tone.accentTarget.lightness },
    id: tone.id,
  };
}
