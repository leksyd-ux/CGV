import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// DS-09, WCAG 1.4.3, 1.4.11: the token roles must keep readable contrast.
const css = readFileSync("src/config/design-tokens.css", "utf8");

const variables = new Map<string, string>();
for (const match of css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/gi)) {
  variables.set(match[1], match[2].trim());
}

function resolve(name: string, depth = 0): string {
  const value = variables.get(name);
  if (!value) throw new Error(`Missing token --${name}`);
  const alias = value.match(/^var\(--([a-z0-9-]+)\)$/i);
  if (alias) {
    if (depth > 10) throw new Error(`Token cycle at --${name}`);
    return resolve(alias[1], depth + 1);
  }
  return value;
}

function rgb(hex: string): [number, number, number] {
  const match = hex.match(/^#([0-9a-f]{6})$/i);
  if (!match) throw new Error(`Unsupported colour value: ${hex}`);
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(rgb(resolve(`colour-roles-${foreground}`)));
  const b = luminance(rgb(resolve(`colour-roles-${background}`)));
  const [high, low] = a > b ? [a, b] : [b, a];
  return (high + 0.05) / (low + 0.05);
}

const PAIRS: Array<[string, string, number]> = [
  ["text", "background", 4.5],
  ["text", "surface", 4.5],
  ["text-muted", "background", 4.5],
  ["text-muted", "surface", 4.5],
  ["text-muted", "surface-variant", 4.5],
  ["on-primary", "primary", 4.5],
  ["error", "background", 4.5],
  ["on-error-container", "error-container", 4.5],
  ["success", "success-container", 4.5],
  ["focus", "background", 3],
];

describe("DS-09, WCAG 1.4.3 contrast roles", () => {
  for (const [foreground, background, minimum] of PAIRS) {
    it(`${foreground} on ${background} is at least ${minimum}:1`, () => {
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(minimum);
    });
  }
});
