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

// Separate, independent single-material fallback builders (never merging 투명 페트병 and 일반 플라스틱)
function buildClearPetFallback(imageUrl: string, district: string): ScanResult {
  return {
    id: `scan-${Date.now()}`,
    imageUrl,
    item_name: '투명 페트병 (생수·음료병)',
    material_type: '투명 페트병',
    disposal_type: `${district} 기준 투명 페트병 전용 수거함`,
    confidence: 96.4,
    fine_warning: '라벨을 떼지 않거나 일반 플라스틱과 섞어 배출하면 선별 거부 및 과태료 10만 원 대상이 됩니다.',
    steps: [
      '병 안의 남은 음료와 물기를 완전히 비우고 헹구기',
      '겉면 비닐 라벨과 병목 고리를 떼어 비닐류로 분리하기',
      '찌그러뜨려 뚜껑을 닫고 투명 페트병 전용 수거함에 배출하기',
    ],
    reusable_suggestion: false,
    eco_weight_kg: 0.2,
    estimated_value_krw: 0,
    created_at: new Date().toISOString(),
  };
}

function buildGeneralPlasticFallback(imageUrl: string, district: string): ScanResult {
  return {
    id: `scan-${Date.now()}`,
    imageUrl,
    item_name: '플라스틱 (배달용기·생활용품)',
    material_type: '플라스틱 (PP)',
    disposal_type: `${district} 기준 일반 플라스틱류 수거함`,
    confidence: 95.3,
    fine_warning: '기름기와 음식물을 씻지 않고 넣으면 재활용이 불가능하며, 세척 불가한 오염 용기는 종량제 봉투로 버려야 해요.',
    steps: [
      '배달용기·반찬통 내부 음식물을 닦고 세제로 헹구기',
      '비닐 덮개나 스티커 등 다른 재질 부품을 떼어내기',
      '투명 페트병 함이 아닌 일반 플라스틱류 수거함에 배출하기',
    ],
    reusable_suggestion: false,
    eco_weight_kg: 0.3,
    estimated_value_krw: 0,
    created_at: new Date().toISOString(),
  };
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

  // 1. Strict single-material keyword inference
  if (/(dirty|oil|stain|broken|trash|receipt|mirror|toothbrush|오염|기름|깨진|영수증|거울|칫솔|일반쓰레기)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '오염·파손 폐기물',
      material_type: '일반쓰레기 (종량제봉투)',
      disposal_type: '일반쓰레기 (종량제봉투)',
      confidence: 95.7,
      fine_warning: '세척되지 않은 기름 오염 용기나 깨진 유리를 재활용함에 섞으면 혼합 배출 과태료 10만 원이 부과될 수 있어요.',
      steps: [
        '재활용 세척이 불가능한 오염·복합재질인지 확인하기',
        '깨진 유리나 날카로운 부분은 신문지로 여러 겹 감싸기',
        '재활용함이 아닌 일반 종량제 봉투에 담아 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.3,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(pet|water|mineral|생수|페트|투명)/.test(name)) {
    return buildClearPetFallback(imageUrl, district);
  }

  if (/(delivery|yogurt|shampoo|detergent|plastic|container|cup|배달|반찬|샴푸|세제|요거트|플라스틱|용기)/.test(name)) {
    return buildGeneralPlasticFallback(imageUrl, district);
  }

  if (/(milk|carton|juice|우유|두유|주스팩|종이팩)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '우유팩',
      material_type: '종이팩 (우유·주스팩)',
      disposal_type: `${district} 기준 종이팩 전용 수거함`,
      confidence: 95.6,
      fine_warning: '일반 종이류와 섞으면 재활용 공정이 달라 폐기되므로 반드시 종이팩 전용함에 따로 배출해 주세요.',
      steps: [
        '내용물을 비우고 물로 깨끗이 헹군 뒤 펼치기',
        '플라스틱 빨대나 마개는 떼어내 별도 분리하기',
        '햇볕에 말려 종이팩 전용 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.2,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(vinyl|wrapper|bag|pouch|비닐|과자봉지|에어캡)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '포장 비닐봉투',
      material_type: '비닐류',
      disposal_type: `${district} 기준 비닐류 전용 수거함`,
      confidence: 94.8,
      fine_warning: '음식물이나 물기가 묻은 비닐은 재활용이 불가능하므로 씻기지 않으면 일반 종량제 봉투로 버려야 해요.',
      steps: [
        '비닐 안에 남은 부스러기나 이물질 털어내기',
        '기름·소스 묻은 부분은 물로 씻거나 가위로 잘라내기',
        '흩날리지 않게 한데 모아 비닐류 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.1,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(box|paper|cardboard|택배|박스|종이|책|book)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '택배 종이박스',
      material_type: '종이류',
      disposal_type: `${district} 기준 종이류 전용 수거함`,
      confidence: 95.1,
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

  if (/(tumbler|mug|can|aluminum|tin|텀블러|캔|음료캔|부탄)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '알루미늄 음료 캔',
      material_type: '캔류 (알루미늄·철)',
      disposal_type: `${district} 기준 캔·고철류 전용 수거함`,
      confidence: 96.1,
      fine_warning: '캔 내부에 담배꽁초 등 이물질을 넣거나 가스를 비우지 않으면 과태료·화재 위험이 있어요.',
      steps: [
        '내용물을 완전히 비우고 물로 헹구기',
        '플라스틱 뚜껑 등 다른 재질 부품을 떼어내기',
        '찌그러뜨려 캔류 전용 수거함에 배출하기',
      ],
      reusable_suggestion: name.includes('tumbler') || name.includes('텀블러'),
      eco_weight_kg: 0.2,
      estimated_value_krw: name.includes('tumbler') || name.includes('텀블러') ? 3000 : 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(glass|jar|유리|소주병|맥주병)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '투명 유리병',
      material_type: '유리병',
      disposal_type: `${district} 기준 유리병 전용 수거함`,
      confidence: 95.0,
      fine_warning: '깨진 유리·거울·도자기는 재활용이 불가하므로 신문지에 감싸 종량제 봉투로 버려야 해요.',
      steps: [
        '병뚜껑(금속)을 떼어 별도 분리하기',
        '내부 내용물을 헹궈 비우고 깨지지 않게 보관하기',
        '색상별 유리병 수거함에 조심해서 투입하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.5,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  if (/(cloth|shirt|tote|의류|옷|에코백|원단)/.test(name)) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '면 에코백',
      material_type: '의류·원단',
      disposal_type: '동네 의류수거함 (깨끗하면 무료나눔 추천)',
      confidence: 94.5,
      fine_warning: '젖은 옷이나 솜이불·베개는 의류수거함에 넣을 수 없으며 종량제·대형폐기물 대상입니다.',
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
      item_name: '소형 생활가전',
      material_type: '소형가전',
      disposal_type: '동네 소형가전 전용 수거함 (작동 시 알뜰판매 추천)',
      confidence: 95.5,
      fine_warning: '배터리가 내장된 소형가전을 종량제 봉투에 버리면 화재 위험 및 과태료 10만 원 부과 대상이에요.',
      steps: [
        '전원 선을 정리하고 분리 가능한 배터리는 따로 빼기',
        '표면 먼지와 물기를 깨끗이 닦아내기',
        '정상 작동 시 알뜰판매, 고장 시 소형가전 수거함 배출하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 1.5,
      estimated_value_krw: 5000,
      created_at: new Date().toISOString(),
    };
  }

  // 2. Visual color-tone fallback when filename is generic (e.g. camera_capture.jpg)
  const maxChannel = Math.max(r, g, b);
  const minChannel = Math.min(r, g, b);
  const saturation = maxChannel - minChannel;

  // Warm kraft cardboard brown -> 종이류
  if (r > g + 14 && g > b + 12 && brightness > 85 && brightness < 205) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '골판지 종이박스',
      material_type: '종이류',
      disposal_type: `${district} 기준 종이류 전용 수거함`,
      confidence: 93.8,
      fine_warning: '비닐 테이프와 송장 스티커를 떼지 않고 버리면 재활용 선별이 거부될 수 있어요.',
      steps: [
        '겉면 비닐 테이프와 택배 송장 스티커 제거하기',
        '음식물이나 기름이 묻은 오염 부위 잘라내기',
        '납작하게 펼쳐 종이류 전용 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.6,
      estimated_value_krw: 0,
      created_at: new Date().toISOString(),
    };
  }

  // Dark neutral metallic/grey -> 소형가전
  if (saturation < 22 && brightness < 125) {
    return {
      id: `scan-${Date.now()}`,
      imageUrl,
      item_name: '소형 전자기기',
      material_type: '소형가전',
      disposal_type: '동네 소형가전 전용 수거함',
      confidence: 93.9,
      fine_warning: '소형 가전 및 배터리를 일반 종량제 봉투에 버리면 화재 위험 및 과태료 10만 원 대상이 됩니다.',
      steps: [
        '분리 가능한 배터리나 전원 케이블 따로 정리하기',
        '외부 먼지를 닦고 정상 작동 여부 확인하기',
        '작동 시 알뜰판매, 폐기 시 소형가전 전용 수거함 배출하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 1.2,
      estimated_value_krw: 4000,
      created_at: new Date().toISOString(),
    };
  }

  // Clear/cool bright tone -> 투명 페트병 (completely separated from 일반 플라스틱)
  if (brightness >= 165 && b >= r - 6) {
    return buildClearPetFallback(imageUrl, district);
  }

  // Colored / opaque plastic container -> 플라스틱 (PP)
  return buildGeneralPlasticFallback(imageUrl, district);
}
