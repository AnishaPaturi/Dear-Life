import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PINK_SANCTUARY } from '../src/design-system/tokens';

function luminance(hex: string): number {
  const channels = hex.slice(1).match(/.{2}/g)!.map(c => {
    const v = parseInt(c, 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
function contrast(a: string, b: string): number {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
for (const [mode, palette] of Object.entries(PINK_SANCTUARY)) {
  test(`Pink Sanctuary ${mode}: normal text and action labels meet 4.5:1 contrast`, () => {
    for (const background of [palette.canvas, palette.surface]) {
      assert.ok(contrast(palette.ink, background) >= 4.5);
      assert.ok(contrast(palette.muted, background) >= 4.5);
    }
    assert.ok(contrast(palette.action, palette.onAction) >= 4.5);
  });
}
