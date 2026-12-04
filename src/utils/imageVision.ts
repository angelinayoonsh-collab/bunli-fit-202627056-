export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/jpeg';
  fileName?: string;
}

const MAX_DIMENSION = 768;
const JPEG_QUALITY = 0.8;

export function compressSourceToJpeg768(
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number,
  fileName?: string,
): CompressedImageResult {
  const safeW = Math.max(1, sourceWidth);
  const safeH = Math.max(1, sourceHeight);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(safeW, safeH));
  const targetW = Math.max(1, Math.round(safeW * scale));
  const targetH = Math.max(1, Math.round(safeH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(source, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

  return {
    dataUrl,
    mimeType: 'image/jpeg',
    fileName,
  };
}

export function compressImageFileToJpeg768(file: File): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const result = compressSourceToJpeg768(
          img,
          img.naturalWidth || img.width || 768,
          img.naturalHeight || img.height || 768,
          file.name,
        );
        URL.revokeObjectURL(objectUrl);
        resolve(result);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          dataUrl: String(reader.result || ''),
          mimeType: 'image/jpeg',
          fileName: file.name,
        });
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    };
    img.src = objectUrl;
  });
}
