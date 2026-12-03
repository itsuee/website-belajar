import test from 'node:test';
import assert from 'node:assert/strict';
import { splitMathSegments } from './mathFormat';
import {
  computeScaledDimensions,
  parseDataUrl,
  validateLensImageFile,
} from './imagePrep';

test('splitMathSegments splits inline and block math while preserving plain prose and currency', () => {
  const text = 'Gunakan rumus $v = v_0 + a t$ atau $$F = \\frac{m \\cdot v^2}{r}$$ dan harga buku $50 tetap aman.';
  const parts = splitMathSegments(text);

  assert.deepEqual(parts, [
    { type: 'text', content: 'Gunakan rumus ' },
    { type: 'inline-math', content: 'v = v_0 + a t' },
    { type: 'text', content: ' atau ' },
    { type: 'block-math', content: 'F = \\frac{m \\cdot v^2}{r}' },
    { type: 'text', content: ' dan harga buku $50 tetap aman.' },
  ]);
});

test('splitMathSegments keeps multi-dollar currency strings as plain text', () => {
  const text = 'Harga awal $10 dan diskon $2 menjadi $8.';
  const parts = splitMathSegments(text);
  assert.deepEqual(parts, [{ type: 'text', content: text }]);
});

test('validateLensImageFile accepts JPG/PNG/WebP under 12MB and rejects PDF/oversized files', () => {
  assert.equal(
    validateLensImageFile({ name: 'soal-fisika.jpg', size: 2_400_000, type: 'image/jpeg' }).ok,
    true
  );
  assert.equal(
    validateLensImageFile({ name: 'catatan.webp', size: 512_000, type: 'image/webp' }).ok,
    true
  );
  const pdfResult = validateLensImageFile({
    name: 'materi.pdf',
    size: 500_000,
    type: 'application/pdf',
  });
  assert.equal(pdfResult.ok, false);

  const bigResult = validateLensImageFile({
    name: 'huge.png',
    size: 15 * 1024 * 1024,
    type: 'image/png',
  });
  assert.equal(bigResult.ok, false);
});

test('computeScaledDimensions preserves aspect ratio within maxDimension', () => {
  assert.deepEqual(computeScaledDimensions(3200, 1600, 1600), {
    width: 1600,
    height: 800,
  });
  assert.deepEqual(computeScaledDimensions(1000, 800, 1600), {
    width: 1000,
    height: 800,
  });
});

test('parseDataUrl extracts mimeType and base64 payload cleanly', () => {
  assert.deepEqual(parseDataUrl('data:image/png;base64,iVBORw0KGgo='), {
    mimeType: 'image/png',
    base64Data: 'iVBORw0KGgo=',
  });
});
