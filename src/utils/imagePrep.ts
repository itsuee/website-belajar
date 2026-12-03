import type { LensImageAttachment } from '../types/study';

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const ALLOWED_IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

export function validateLensImageFile(file: {
  name: string;
  size: number;
  type: string;
}): { ok: boolean; error?: string } {
  const maxBytes = 12 * 1024 * 1024; // 12 MB raw camera photo allowed before client-side resize
  if (file.size <= 0) {
    return {
      ok: false,
      error: 'File foto tampak kosong. Coba pilih foto lain ya.',
    };
  }
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: 'Ukuran foto maksimal 12 MB ya agar proses membacanya tetap cepat.',
    };
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXT.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = ALLOWED_IMAGE_MIME.has(file.type.toLowerCase());

  if (!hasValidMime && !hasValidExt) {
    return {
      ok: false,
      error: 'Gunakan foto berformat JPG, PNG, atau WebP ya.',
    };
  }

  return { ok: true };
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: number = 1600
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 1, height: 1 };
  }
  const longest = Math.max(width, height);
  if (longest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function parseDataUrl(dataUrl: string): {
  mimeType: string;
  base64Data: string;
} {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl.trim());
  if (match) {
    return {
      mimeType: match[1] || 'image/jpeg',
      base64Data: match[2],
    };
  }
  return {
    mimeType: 'image/jpeg',
    base64Data: dataUrl,
  };
}

export async function prepareLensImageFromFile(
  file: File
): Promise<LensImageAttachment> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Format gambar tidak dapat dirender di browser.'));
      element.src = rawDataUrl;
    });

    const target = computeScaledDimensions(img.naturalWidth, img.naturalHeight, 1600);
    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas tidak tersedia.');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.drawImage(img, 0, 0, target.width, target.height);

    const compressedUrl = canvas.toDataURL('image/jpeg', 0.86);
    const { mimeType, base64Data } = parseDataUrl(compressedUrl);
    return {
      fileName: file.name || 'foto-soal.jpg',
      mimeType,
      base64Data,
      previewDataUrl: compressedUrl,
    };
  } catch {
    // Fallback to raw data URL if canvas re-encoding fails (e.g. unsupported browser codec)
    const { mimeType, base64Data } = parseDataUrl(rawDataUrl);
    return {
      fileName: file.name || 'foto-soal',
      mimeType: file.type || mimeType,
      base64Data,
      previewDataUrl: rawDataUrl,
    };
  }
}

export function captureFrameFromVideo(
  video: HTMLVideoElement,
  fileName: string = 'jepretan-soal.jpg'
): LensImageAttachment {
  const target = computeScaledDimensions(
    video.videoWidth || 1280,
    video.videoHeight || 720,
    1600
  );
  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tidak dapat mengambil gambar dari kamera.');
  }
  ctx.drawImage(video, 0, 0, target.width, target.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  const { mimeType, base64Data } = parseDataUrl(dataUrl);
  return {
    fileName,
    mimeType,
    base64Data,
    previewDataUrl: dataUrl,
  };
}
