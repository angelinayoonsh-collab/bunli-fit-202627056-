export interface CompressedImageResult {
  dataUrl: string;
  base64Data: string;
  mimeType: string;
  fileName?: string;
}

const MAX_DIMENSION = 512;
const JPEG_QUALITY = 0.75;
const MAX_TARGET_BASE64_LEN = 120000; // ~90KB binary JPEG ceiling for crisp 512px detail

export function extractBase64Data(dataUrlOrBase64: string): string {
  if (!dataUrlOrBase64) return '';
  const stripped = dataUrlOrBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/i, '');
  if (stripped !== dataUrlOrBase64) {
    return stripped.trim();
  }
  return (stripped.includes(',') ? stripped.split(',')[1] || '' : stripped).trim();
}

export function compressSourceToJpeg512(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement | ImageBitmap,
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

  let dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  let base64Data = extractBase64Data(dataUrl);

  // Softly step down quality only if an unusually dense photo exceeds ~90KB
  if (base64Data.length > MAX_TARGET_BASE64_LEN) {
    const tighterDataUrl = canvas.toDataURL('image/jpeg', 0.62);
    const tighterBase64 = extractBase64Data(tighterDataUrl);
    if (tighterDataUrl.startsWith('data:image/jpeg') && tighterBase64.length >= 20) {
      dataUrl = tighterDataUrl;
      base64Data = tighterBase64;
    }
  }

  if (!dataUrl.startsWith('data:image/jpeg') || base64Data.length < 20) {
    throw new Error('JPEG 이미지 인코딩에 실패했습니다.');
  }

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
      if (!dataUrl || base64Data.length < 20) {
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

function loadAndCompressViaImageSrc(
  src: string,
  fileName?: string,
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const result = compressSourceToJpeg512(
          img,
          img.naturalWidth || img.width || MAX_DIMENSION,
          img.naturalHeight || img.height || MAX_DIMENSION,
          fileName,
          1,
        );
        resolve(result);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('이미지를 디코딩하지 못했습니다.'));
    img.src = src;
  });
}

export async function compressImageFileToJpeg512(file: File): Promise<CompressedImageResult> {
  // 1) Prefer createImageBitmap for iOS Safari / Android Chrome EXIF orientation & high-res downsampling
  if (typeof createImageBitmap === 'function') {
    let bitmap: ImageBitmap | null = null;
    try {
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch {
        bitmap = await createImageBitmap(file);
      }
      if (bitmap && bitmap.width > 0 && bitmap.height > 0) {
        return compressSourceToJpeg512(
          bitmap,
          bitmap.width,
          bitmap.height,
          file.name,
          1,
        );
      }
    } catch {
      // Fall through cleanly to HTMLImageElement + FileReader decoders
    } finally {
      if (bitmap && typeof bitmap.close === 'function') {
        bitmap.close();
      }
    }
  }

  // 2) ObjectURL + Image onload -> Canvas 512px JPEG
  const objectUrl = URL.createObjectURL(file);
  try {
    return await loadAndCompressViaImageSrc(objectUrl, file.name);
  } catch {
    // Fall through to FileReader dataURL re-draw
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  // 3) FileReader DataURL -> Image onload -> Canvas 512px JPEG (or raw DataURL fallback)
  const rawPayload = await readFileAsDataUrlPayload(file);
  try {
    return await loadAndCompressViaImageSrc(rawPayload.dataUrl, file.name);
  } catch {
    return rawPayload;
  }
}

export async function normalizeImageInputToJpeg512(
  input: File | string | CompressedImageResult,
): Promise<CompressedImageResult> {
  if (input instanceof File) {
    return compressImageFileToJpeg512(input);
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('data:image/')) {
      try {
        return await loadAndCompressViaImageSrc(trimmed, 'camera_capture.jpg');
      } catch {
        return {
          dataUrl: trimmed,
          base64Data: extractBase64Data(trimmed),
          mimeType: 'image/jpeg',
          fileName: 'camera_capture.jpg',
        };
      }
    }
    const cleanB64 = extractBase64Data(trimmed);
    const dataUrl = `data:image/jpeg;base64,${cleanB64}`;
    try {
      return await loadAndCompressViaImageSrc(dataUrl, 'camera_capture.jpg');
    } catch {
      return {
        dataUrl,
        base64Data: cleanB64,
        mimeType: 'image/jpeg',
        fileName: 'camera_capture.jpg',
      };
    }
  }

  // CompressedImageResult already from canvas or caller: ensure normalized JPEG & clean base64
  if (input.dataUrl && (!input.base64Data || input.mimeType !== 'image/jpeg')) {
    try {
      return await loadAndCompressViaImageSrc(input.dataUrl, input.fileName);
    } catch {
      // Fall back to sanitized input below
    }
  }

  return {
    dataUrl: input.dataUrl,
    base64Data: extractBase64Data(input.base64Data || input.dataUrl),
    mimeType: 'image/jpeg',
    fileName: input.fileName,
  };
}

// Compatibility aliases
export const compressSourceToJpeg256 = compressSourceToJpeg512;
export const compressImageFileToJpeg256 = compressImageFileToJpeg512;
export const normalizeImageInputToJpeg256 = normalizeImageInputToJpeg512;
export const compressSourceToJpeg320 = compressSourceToJpeg512;
export const compressImageFileToJpeg320 = compressImageFileToJpeg512;
export const compressSourceToJpeg1024 = compressSourceToJpeg512;
export const compressImageFileToJpeg1024 = compressImageFileToJpeg512;
export const compressSourceToJpeg640 = compressSourceToJpeg512;
export const compressImageFileToJpeg640 = compressImageFileToJpeg512;
export const compressSourceToJpeg768 = compressSourceToJpeg512;
export const compressImageFileToJpeg768 = compressImageFileToJpeg512;
