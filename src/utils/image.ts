/**
 * Compresses an uploaded or camera-captured image File into a compact 4:3 JPEG Data URL
 * suitable for crisp display on product cards and reliable localStorage persistence.
 */
export async function compressProductImage(
  file: File,
  maxWidth = 600,
  quality = 0.78
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, atau WebP).');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca gambar. Coba foto lain.'));
      el.src = objectUrl;
    });

    const targetRatio = 4 / 3;
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const srcRatio = srcW / srcH;

    // Center-crop to 4:3 so product cards stay clean and uniform
    let cropX = 0;
    let cropY = 0;
    let cropW = srcW;
    let cropH = srcH;

    if (srcRatio > targetRatio) {
      cropW = srcH * targetRatio;
      cropX = (srcW - cropW) / 2;
    } else if (srcRatio < targetRatio) {
      cropH = srcW / targetRatio;
      cropY = (srcH - cropH) / 2;
    }

    const outW = Math.min(maxWidth, Math.round(cropW));
    const outH = Math.round(outW / targetRatio);

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar.');
    }

    ctx.fillStyle = '#F6F4EF';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
