/** An sRGB color with 8-bit channels; `a` is 0–255 (255 = opaque). */
export interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

export const WHITE: Color = { r: 255, g: 255, b: 255, a: 255 };
export const BLACK: Color = { r: 0, g: 0, b: 0, a: 255 };

const clamp = (v: number): number => Math.min(255, Math.max(0, Math.round(v)));
const hex2 = (v: number): string => clamp(v).toString(16).padStart(2, '0');

/** Parse a KConfig color value: "r,g,b" or "r,g,b,a" (decimal). Returns undefined if malformed. */
export function parseKdeColor(value: string): Color | undefined {
  const parts = value.split(',').map((p) => p.trim());
  if (parts.length !== 3 && parts.length !== 4) return undefined;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  if (nums.some((n) => Number.isNaN(n) || n > 255)) return undefined;
  return { r: nums[0], g: nums[1], b: nums[2], a: nums.length === 4 ? nums[3] : 255 };
}

/** "#rrggbb", or "#rrggbbaa" when not fully opaque. */
export function toHex(c: Color): string {
  const rgb = `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
  return clamp(c.a) >= 255 ? rgb : rgb + hex2(c.a);
}

/** Same color with the given opacity (0–1). */
export function withAlpha(c: Color, alpha: number): Color {
  return { ...c, a: clamp(alpha * 255) };
}

/** Linear blend: t=0 → a, t=1 → b. */
export function mix(a: Color, b: Color, t: number): Color {
  const lerp = (x: number, y: number): number => x + (y - x) * t;
  return { r: clamp(lerp(a.r, b.r)), g: clamp(lerp(a.g, b.g)), b: clamp(lerp(a.b, b.b)), a: clamp(lerp(a.a, b.a)) };
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function luminance(c: Color): number {
  const ch = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
}

export function isDark(c: Color): boolean {
  return luminance(c) < 0.4;
}
