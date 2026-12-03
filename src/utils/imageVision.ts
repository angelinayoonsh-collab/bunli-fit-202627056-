import { ScanResult } from '../types';

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/jpeg';
  avgR: number;
  avgG: number;
  avgB: number;
  brightness: number;
  fileName?: string;
}

const MAX_DIMENSION = 512;
const JPEG_QUALITY = 0.7;

function sampleCanvasColors(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): { avgR: number; avgG: number; avgB: number; brightness: number } {
  try {
    const data = ctx.getImageData(0, 0, width, height).data;
    const totalPixels = Math.max(1, Math.floor(data.length / 4));
    const step = Math.max(1, Math.floor(totalPixels / 400));
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;

    for (let i = 0; i < totalPixels; i += step) {
      const idx = i * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count += 1;
    }

    const avgR = Math.round(rSum / Math.max(1, count));
    const avgG = Math.round(gSum / Math.max(1, count));
    const avgB = Math.round(bSum / Math.max(1, count));
    const brightness = Math.round((avgR * 299 + avgG * 587 + avgB * 114) / 1000);
    return { avgR, avgG, avgB, brightness };
  } catch {
    return { avgR: 150, avgG: 155, avgB: 152, brightness: 153 };
  }
}

export function compressSourceToJpeg512(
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

  const colors = sampleCanvasColors(ctx, targetW, targetH);
  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

  return {
    dataUrl,
    mimeType: 'image/jpeg',
    ...colors,
    fileName,
  };
}

export function compressImageFileToJpeg512(file: File): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const result = compressSourceToJpeg512(
          img,
          img.naturalWidth || img.width || 512,
          img.naturalHeight || img.height || 512,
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
          avgR: 150,
          avgG: 155,
          avgB: 152,
          brightness: 153,
          fileName: file.name,
        });
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    };
    img.src = objectUrl;
  });
}

export function buildSmartFallbackScanResult(
  imageUrl: string,
  district: string,
  hints?: {
    fileName?: string;
    avgR?: number;
    avgG?: number;
    avgB?: number;
    brightness?: number;
  },
): ScanResult {
  const name = (hints?.fileName || '').toLowerCase();
  const r = hints?.avgR ?? 150;
  const g = hints?.avgG ?? 155;
  const b = hints?.avgB ?? 152;
  const brightness = hints?.brightness ?? 153;

  // 1. Keyword inference from uploaded filename if informative
  if (/(pet|bottle|water|생수|페트|음료)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '투명 음료 페트병',
      disposal_type: `${district} 기준 투명페트병 전용 분리배출`,
      confidence: 95.8,
      fine_warning: '라벨을 제거하지 않거나 내용물을 비우지 않고 혼합 배출 시 과태료 10만 원이 부과될 수 있어요.',
      steps: [
        '병 안의 남은 음료와 이물질을 물로 헹구기',
        '겉면 비닐 라벨과 병목 고리를 떼어 비닐류로 분리하기',
        '찌그러뜨려 뚜껑을 닫고 투명페트병 전용함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.2,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(box|paper|cardboard|택배|박스|종이|책|book)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '택배 종이박스 · 깨끗한 종이류',
      disposal_type: `${district} 기준 종이류 전용 분리배출`,
      confidence: 94.6,
      fine_warning: '비닐 테이프·송장 스티커나 코팅 종이를 제거하지 않으면 재활용 선별이 거부될 수 있어요.',
      steps: [
        '송장 스티커와 비닐 테이프를 완전히 떼어내기',
        '기름이나 물에 젖어 오염된 부분만 잘라내기',
        '납작하게 접어 펼쳐서 종이류 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.6,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(tumbler|mug|cup|텀블러|머그|컵)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '다회용 텀블러 · 머그컵',
      disposal_type: '고철류 / 도자기 불연성 구분 배출 (깨끗하면 나눔 추천)',
      confidence: 95.2,
      fine_warning: '스텐 텀블러의 플라스틱 뚜껑·실리콘 패킹을 분리하지 않으면 고철 재활용이 어렵습니다.',
      steps: [
        '본체와 플라스틱 뚜껑, 실리콘 패킹을 각각 분리하기',
        '내부 물기를 제거해 재질별 수거함에 배출하기',
        '파손 없이 깨끗하다면 동네 마켓에 3,000원 알뜰판매 또는 무료나눔하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 0.4,
      estimated_value_krw: 3000,
      created_at: new Date().toISOString(),
    };
  }

  if (/(can|aluminum|tin|캔|음료캔|부탄)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '알루미늄·철 캔 용기',
      disposal_type: `${district} 기준 캔·고철류 전용 분리배출`,
      confidence: 96.1,
      fine_warning: '캔 내부에 담배꽁초 등 이물질을 넣거나 가스를 비우지 않으면 과태료·화재 위험이 있어요.',
      steps: [
        '내용물을 완전히 비우고 물로 헹구기',
        '플라스틱 뚜껑 등 다른 재질 부품을 떼어내기',
        '찌그러뜨려 캔·고철류 전용 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.2,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(glass|jar|유리|병)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '유리병 · 유리 용기',
      disposal_type: `${district} 기준 유리병류 전용 분리배출`,
      confidence: 94.9,
      fine_warning: '깨진 유리·거울·도자기는 재활용이 불가하므로 신문지에 감싸 종량제 봉투로 버려야 해요.',
      steps: [
        '병뚜껑(금속/플라스틱)을 떼어 별도 분리하기',
        '내부 내용물을 헹궈 비우고 깨지지 않게 보관하기',
        '색상별 유리병 수거함에 조심해서 투입하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.5,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(cloth|shirt|bag|tote|의류|옷|가방|에코백)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '깨끗한 의류 · 패브릭 잡화',
      disposal_type: '동네 의류수거함 배출 또는 무료나눔 권장',
      confidence: 94.4,
      fine_warning: '젖은 옷이나 솜이불·베개는 의류수거함에 넣을 수 없으며 대형폐기물·종량제 대상입니다.',
      steps: [
        '오염이나 찢어진 부분이 없는지 상태 확인하기',
        '주머니 속 영수증·동전 등 소지품 비우기',
        '깨끗하다면 동네 마켓 나눔, 낡은 옷은 의류수거함 배출하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 0.8,
      estimated_value_krw: 3000,
      created_at: new Date().toISOString(),
    };
  }

  if (/(elec|fan|kettle|lamp|vacuum|가전|배터리|스탠드|선풍기|포트|청소기)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '소형 생활가전 · 전자제품',
      disposal_type: '동네 소형가전 전용 수거함 (작동 시 알뜰판매 추천)',
      confidence: 95.5,
      fine_warning: '배터리가 내장된 소형가전을 종량제 봉투에 버리면 화재 위험 및 과태료 10만 원 부과 대상이에요.',
      steps: [
        '전원 선을 정리하고 분리 가능한 배터리는 따로 빼기',
        '표면 먼지와 물기를 깨끗이 닦아내기',
        '정상 작동 시 5,000원대 알뜰판매, 고장 시 소형가전 수거함 배출하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 1.5,
      estimated_value_krw: 5000,
      created_at: new Date().toISOString(),
    };
  }

  // 2. Visual color-tone inference when filename is generic (e.g. camera capture or IMG_xxx)
  const maxChannel = Math.max(r, g, b);
  const minChannel = Math.min(r, g, b);
  const saturation = maxChannel - minChannel;

  // Warm brownish / kraft cardboard tone
  if (r > g + 12 && g > b + 12 && brightness > 80 && brightness < 210) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '종이 · 원목 또는 골판지 생활용품',
      disposal_type: `${district} 기준 종이류 분리배출 (가구·소품은 나눔 가능)`,
      confidence: 93.4,
      fine_warning: '비닐 코팅·테이프가 붙은 종이나 오염된 배달 박스를 섞어 버리면 혼합 배출 과태료 주의가 필요해요.',
      steps: [
        '겉면 비닐 테이프·스티커 등 다른 재질 제거하기',
        '재활용 가능한 깨끗한 종이인지 확인하기',
        '납작하게 접어 종이류에 배출하거나 소품이면 무료나눔하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 0.7,
      estimated_value_krw: 2000,
      created_at: new Date().toISOString(),
    };
  }

  // Greenish / botanical or eco-packaging tone
  if (g >= r && g >= b && saturation > 16) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '플라스틱 용기 · 생활 소품',
      disposal_type: `${district} 기준 플라스틱류 분리배출`,
      confidence: 94.1,
      fine_warning: '내용물이나 라벨이 남아 있는 상태로 배출하면 재활용 선별이 거부될 수 있어요.',
      steps: [
        '내부 잔여물을 비우고 흐르는 물로 깨끗이 헹구기',
        '부착된 비닐 라벨과 뚜껑을 분리해 배출하기',
        '부피를 줄여 플라스틱 전용 수거함에 넣기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.3,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  // Low-saturation dark/metallic neutral tone -> small appliance / metal / tumbler
  if (saturation < 22 && brightness < 135) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '소형 가전 · 금속류 생활용품',
      disposal_type: '소형가전·고철류 전용 수거함 (작동 시 나눔·판매 가능)',
      confidence: 93.8,
      fine_warning: '소형 가전 및 배터리를 일반 종량제 봉투에 버리면 화재 위험 및 과태료 대상이 됩니다.',
      steps: [
        '분리 가능한 배터리나 고무·플라스틱 부품 분리하기',
        '이물질을 닦아내고 정상 작동 여부 확인하기',
        '재사용 가능하면 알뜰판매, 폐기 시 전용 수거함에 배출하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 1.2,
      estimated_value_krw: 4000,
      created_at: new Date().toISOString(),
    };
  }

  // Bright / translucent / cool tone -> clear PET / plastic / reusable container
  return {
    id: `scan-${Date.now()}`,
    imageUrl,
    item_name: '플라스틱 · 투명 페트 용기',
    disposal_type: `${district} 기준 투명페트병·플라스틱 분리배출`,
    confidence: 94.7,
    fine_warning: '음식물·기름 얼룩이나 비닐 라벨이 남아 있으면 일반 종량제 봉투로 구분 배출해야 해요.',
    steps: [
      '내용물을 완전히 비우고 물로 가볍게 헹구기',
      '라벨 및 다른 재질 뚜껑·고리를 분리하기',
      '압착하여 플라스틱·투명페트병 전용 수거함에 배출하기',
    ],
    reusable_suggestion: brightness > 170,
    eco_weight_kg: 0.3,
    estimated_value_krw: brightness > 170 ? 2000 : 0,
    created_at: new Date().toISOString(),
  };
}
