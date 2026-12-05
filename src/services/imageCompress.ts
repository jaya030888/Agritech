/**
 * Resizes an image file on the phone to maxWidth (default 1000px) and
 * prefers WebP where supported, falling back to compressed JPEG.
 * Also returns a deterministic hash to prevent duplicate uploads.
 */
function supportsWebp(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export function computePhotoHash(dataUrl: string): string {
  let hash = 2166136261;
  const step = Math.max(1, Math.floor(dataUrl.length / 512));
  for (let i = 0; i < dataUrl.length; i += step) {
    hash ^= dataUrl.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ph-${(hash >>> 0).toString(16)}-${dataUrl.length}`;
}

export async function compressPhotoOnPhone(
  file: File,
  maxWidth = 1000,
  quality = 0.72,
): Promise<{ dataUrl: string; mimeType: string; sizeKb: number; photoHash: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const fallbackUrl = String(reader.result);
          resolve({
            dataUrl: fallbackUrl,
            mimeType: file.type || 'image/jpeg',
            sizeKb: Math.max(1, Math.round(file.size / 1024)),
            photoHash: computePhotoHash(fallbackUrl),
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const mimeType = supportsWebp() ? 'image/webp' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        resolve({
          dataUrl,
          mimeType,
          sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
          photoHash: computePhotoHash(dataUrl),
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
