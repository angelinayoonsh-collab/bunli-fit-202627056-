export interface CompressedImageResult {
  dataUrl: string;
  base64Data: string;
  mimeType: string;
  fileName?: string;
}

const MAX_DIMENSION = 320;
const JPEG_QUALITY = 0.55;

export function extractBase64Data(dataUrlOrBase64: string): string {
  if (!dataUrlOrBase64) return '';
  return dataUrlOrBase64.includes(',') ? dataUrlOrBase64.split(',')[1] || '' : dataUrlOrBase64;
}

export function compressSourceToJpeg320(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  sourceWidth: number,
  sourceHeight: number,
  fileName?: string,
  zoomFactor = 1,
): CompressedImageResult {
  const safeW = Math.max(1, sourceWidth);
  const safeH = Math.max(1, sourceHeight);
  const clampedZoom = Math.max(1, Math.min(4, Number.isFinite(zoomFactor) ? zoomFactor : 1));

  // Center-crop source region according to active camera zoom level
  const cropW = safeW / clampedZoom;
  const cropH = safeH / clampedZoom;
  const sx = (safeW - cropW) / 2;
  const sy = (safeH - cropH) / 2;

  const scale = Math.min(1, MAX_DIMENSION / Math.max(cropW, cropH));
  const targetW = Math.max(1, Math.round(cropW * scale));
  const targetH = Math.max(1, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  if (canvas.width <= 0 || canvas.height <= 0) {
    throw new Error('Canvas dimensions must be positive');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(source, sx, sy, cropW, cropH, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const base64Data = extractBase64Data(dataUrl);

  return {
    dataUrl,
    base64Data,
    mimeType: 'image/jpeg',
    fileName,
  };
}

export function readFileAsDataUrlPayload(file: File): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64Data = extractBase64Data(dataUrl);
      if (!dataUrl || !base64Data) {
        reject(new Error('이미지 파일을 읽을 수 없습니다.'));
        return;
      }
      resolve({
        dataUrl,
        base64Data,
        mimeType: file.type && file.type.startsWith('image/') ? file.type : 'image/jpeg',
        fileName: file.name,
      });
    };
    reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
    reader.readAsDataURL(file);
  });
}

export function compressImageFileToJpeg320(file: File): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const result = compressSourceToJpeg320(
          img,
          img.naturalWidth || img.width || MAX_DIMENSION,
          img.naturalHeight || img.height || MAX_DIMENSION,
          file.name,
          1,
        );
        URL.revokeObjectURL(objectUrl);
        resolve(result);
      } catch {
        URL.revokeObjectURL(objectUrl);
        readFileAsDataUrlPayload(file).then(resolve).catch(reject);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      readFileAsDataUrlPayload(file).then(resolve).catch(reject);
    };
    img.src = objectUrl;
  });
}

// Compatibility aliases
export const compressSourceToJpeg1024 = compressSourceToJpeg320;
export const compressImageFileToJpeg1024 = compressImageFileToJpeg320;
export const compressSourceToJpeg640 = compressSourceToJpeg320;
export const compressImageFileToJpeg640 = compressImageFileToJpeg320;
export const compressSourceToJpeg768 = compressSourceToJpeg320;
export const compressImageFileToJpeg768 = compressImageFileToJpeg320;

