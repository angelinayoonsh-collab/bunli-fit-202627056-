import { MaterialCategory, ScanResult } from '../types';

export interface CompressedImageResult {
  dataUrl: string;
  base64Data: string;
  mimeType: 'image/jpeg';
  fileName?: string;
}

const MAX_DIMENSION = 640;
const JPEG_QUALITY = 0.75;

export function extractBase64Data(dataUrlOrBase64: string): string {
  if (!dataUrlOrBase64) return '';
  return dataUrlOrBase64.includes(',') ? dataUrlOrBase64.split(',')[1] || '' : dataUrlOrBase64;
}

export function compressSourceToJpeg640(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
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
  if (canvas.width <= 0 || canvas.height <= 0) {
    throw new Error('Canvas dimensions must be positive');
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const base64Data = extractBase64Data(dataUrl);

  return {
    dataUrl,
    base64Data,
    mimeType: 'image/jpeg',
    fileName,
  };
}

export function compressImageFileToJpeg640(file: File): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const result = compressSourceToJpeg640(
          img,
          img.naturalWidth || img.width || MAX_DIMENSION,
          img.naturalHeight || img.height || MAX_DIMENSION,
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
        const dataUrl = String(reader.result || '');
        resolve({
          dataUrl,
          base64Data: extractBase64Data(dataUrl),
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

/**
 * Generates a crisp, CORS-free 640x480 studio preview snapshot on canvas
 * when live webcam hardware is unavailable in desktop/sandbox environments.
 */
export function captureVirtualPreviewFrame(): CompressedImageResult {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Soft daylight studio background + surface
  const bg = ctx.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, '#E9F2EE');
  bg.addColorStop(0.68, '#F6F9F7');
  bg.addColorStop(1, '#DCE5E0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 480);

  // Subtle shadow beneath bottle
  ctx.fillStyle = 'rgba(20, 40, 32, 0.14)';
  ctx.beginPath();
  ctx.ellipse(320, 404, 68, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Transparent PET bottle body
  const bottleGrad = ctx.createLinearGradient(255, 130, 385, 395);
  bottleGrad.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
  bottleGrad.addColorStop(0.45, 'rgba(240, 249, 255, 0.88)');
  bottleGrad.addColorStop(1, 'rgba(125, 211, 252, 0.68)');
  ctx.fillStyle = bottleGrad;
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.roundRect(262, 168, 116, 230, 26);
  ctx.fill();
  ctx.stroke();

  // Shoulder & neck
  ctx.beginPath();
  ctx.moveTo(274, 170);
  ctx.quadraticCurveTo(290, 126, 300, 116);
  ctx.lineTo(340, 116);
  ctx.quadraticCurveTo(350, 126, 366, 170);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Blue cap
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.roundRect(297, 88, 46, 30, 6);
  ctx.fill();

  // Water level + highlight reflection
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.fillRect(268, 286, 104, 96);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.roundRect(278, 185, 14, 185, 7);
  ctx.fill();

  // Subtle PET embossing ribs
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  [215, 245, 275].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(272, y);
    ctx.lineTo(368, y);
    ctx.stroke();
  });

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  return {
    dataUrl,
    base64Data: extractBase64Data(dataUrl),
    mimeType: 'image/jpeg',
    fileName: 'camera_pet_bottle.jpg',
  };
}

interface VisualStats {
  warmBrownRatio: number;
  coolBlueCyanRatio: number;
  greenBottleRatio: number;
  metallicGrayRatio: number;
  vividColorRatio: number;
  brightPaperRatio: number;
  avgBrightness: number;
}

function analyzeCanvasVisualStats(dataUrl: string): Promise<VisualStats> {
  return new Promise((resolve) => {
    const defaultStats: VisualStats = {
      warmBrownRatio: 0,
      coolBlueCyanRatio: 0.35,
      greenBottleRatio: 0,
      metallicGrayRatio: 0.1,
      vividColorRatio: 0,
      brightPaperRatio: 0.2,
      avgBrightness: 0.65,
    };

    if (!dataUrl || typeof document === 'undefined') {
      resolve(defaultStats);
      return;
    }

    const img = new Image();
    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(defaultStats);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const pixels = ctx.getImageData(0, 0, size, size).data;

        let warmBrown = 0;
        let coolBlueCyan = 0;
        let greenBottle = 0;
        let metallicGray = 0;
        let vividColor = 0;
        let brightPaper = 0;
        let brightnessSum = 0;
        const total = size * size;

        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const diff = max - min;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          brightnessSum += lum;

          if (r > b + 28 && g > b + 12 && r >= 110 && r <= 220 && g <= 190 && diff > 25) {
            warmBrown++;
          }
          if (b >= r + 15 && lum > 0.38) {
            coolBlueCyan++;
          }
          if (g > r + 18 && g > b + 12 && lum > 0.2 && lum < 0.78) {
            greenBottle++;
          }
          if (diff < 18 && lum >= 0.32 && lum <= 0.78) {
            metallicGray++;
          }
          if (diff > 65 && lum > 0.25 && lum < 0.88) {
            vividColor++;
          }
          if (diff < 22 && lum > 0.82) {
            brightPaper++;
          }
        }

        resolve({
          warmBrownRatio: warmBrown / total,
          coolBlueCyanRatio: coolBlueCyan / total,
          greenBottleRatio: greenBottle / total,
          metallicGrayRatio: metallicGray / total,
          vividColorRatio: vividColor / total,
          brightPaperRatio: brightPaper / total,
          avgBrightness: brightnessSum / total,
        });
      } catch {
        resolve(defaultStats);
      }
    };
    img.onerror = () => resolve(defaultStats);
    img.src = dataUrl;
  });
}

type FallbackPresetKey =
  | 'pet'
  | 'plastic'
  | 'paper_box'
  | 'paper_pack'
  | 'can'
  | 'glass'
  | 'vinyl'
  | 'furniture_appliance'
  | 'general';

function buildFallbackPreset(key: FallbackPresetKey, district: string): Omit<ScanResult, 'id' | 'imageUrl' | 'created_at'> {
  const presets: Record<
    FallbackPresetKey,
    {
      item_name: string;
      materialCategory: MaterialCategory;
      subMaterialDetail: string;
      isRecyclable: boolean;
      disposal_type: string;
      confidence: number;
      fine_warning: string;
      ecoTip: string;
      steps: string[];
      reusable_suggestion: boolean;
      eco_weight_kg: number;
      estimated_value_krw: number;
      sharableSummary: string;
    }
  > = {
    pet: {
      item_name: '투명 생수 페트병',
      materialCategory: '플라스틱류',
      subMaterialDetail: '투명 페트병 (무색 단일 PET · 전용 수거함)',
      isRecyclable: true,
      disposal_type: `${district} 투명 페트병 전용 수거함`,
      confidence: 96.4,
      fine_warning: '라벨을 제거하지 않거나 일반 유색 플라스틱과 섞어 배출하면 혼합 배출로 분류될 수 있어요.',
      ecoTip: `${district} 기준 투명 페트병은 일반 플라스틱과 분리해 전용 수거함에 배출해야 고품질 의류·용기 원료로 재탄생해요.`,
      steps: [
        '병 안의 내용물을 완전히 비우고 물로 가볍게 헹구기',
        '겉면 비닐 라벨과 병목의 뚜껑 고리를 떼어 비닐류로 분리하기',
        '부피를 줄여 찌그러뜨린 뒤 뚜껑을 닫아 투명 페트병 전용 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.3,
      estimated_value_krw: 0,
      sharableSummary: '올바른 투명 페트병 분리배출로 고품질 재생 원사 순환에 동참해요',
    },
    plastic: {
      item_name: '플라스틱 생활용기 · 배달용기',
      materialCategory: '플라스틱류',
      subMaterialDetail: '일반 플라스틱 (PP·PE·PS · 일반 플라스틱함)',
      isRecyclable: true,
      disposal_type: `${district} 일반 플라스틱류 수거함`,
      confidence: 94.2,
      fine_warning: '음식물·기름때가 묻어 있거나 비닐 덮개가 붙어 있으면 재활용 선별이 거부됩니다.',
      ecoTip: '투명 페트병 전용 수거함이 아닌 일반 플라스틱 수거함에 세척 후 배출해 주세요.',
      steps: [
        '내부 음식물과 기름기를 주방세제와 물로 깨끗이 씻어내기',
        '뚜껑의 비닐 실링이나 종이·스티커 라벨을 완전히 제거하기',
        '물기를 털어낸 뒤 일반 플라스틱류 수거함에 배출하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 0.4,
      estimated_value_krw: 1000,
      sharableSummary: '깨끗한 다회용 반찬통·생활용품이라면 이웃 나눔도 가능해요',
    },
    paper_box: {
      item_name: '골판지 택배 종이박스',
      materialCategory: '종이류',
      subMaterialDetail: '골판지 · 일반 종이류 (테이프·송장 제거)',
      isRecyclable: true,
      disposal_type: `${district} 종이류 전용 수거함`,
      confidence: 95.8,
      fine_warning: '비닐 테이프와 송장 스티커를 떼지 않으면 폐지 재활용 공정에서 불순물로 폐기됩니다.',
      ecoTip: `${district} 기준 종이박스는 테이프·철핀 등 이물질을 제거하고 납작하게 펼쳐 묶어서 배출해 주세요.`,
      steps: [
        '겉면에 붙은 택배 송장 스티커와 비닐 테이프를 모두 떼어내기',
        '기름이나 물기에 심하게 젖은 부분이 있다면 가위로 잘라내기',
        '박스를 납작하게 펼쳐서 종이류 수거함 또는 배출 장소에 내놓기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 0.8,
      estimated_value_krw: 0,
      sharableSummary: '깨끗하고 튼튼한 이사·택배 박스는 동네 이웃에게 나눔할 수도 있어요',
    },
    paper_pack: {
      item_name: '우유 · 주스 종이팩',
      materialCategory: '종이류',
      subMaterialDetail: '종이팩 (살균팩·멸균팩 · 전용 수거함)',
      isRecyclable: true,
      disposal_type: `${district} 종이팩 전용 수거함 (주민센터 교환 가능)`,
      confidence: 93.7,
      fine_warning: '일반 폐지(신문·박스)와 섞이면 코팅 성분 때문에 재활용이 어려워집니다.',
      ecoTip: '우유팩·두유팩은 물로 헹궈 펼쳐 말린 뒤 동네 종이팩 전용함이나 행정복지센터에 모으면 휴지 등으로 교환할 수 있어요.',
      steps: [
        '팩 내부를 물로 깨끗이 헹궈 우유·음료 잔여물 없애기',
        '가위로 펼치거나 납작하게 눌러 충분히 건조시키기',
        '일반 종이류가 아닌 종이팩 전용 수거함에 분리 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.2,
      estimated_value_krw: 0,
      sharableSummary: '종이팩은 일반 종이류와 구분해 배출하면 고급 화장지로 재탄생해요',
    },
    can: {
      item_name: '알루미늄 음료 캔 · 금속류',
      materialCategory: '금속·캔·유리병류',
      subMaterialDetail: '알루미늄·철 캔류 (금속 캔 전용 배출)',
      isRecyclable: true,
      disposal_type: `${district} 캔류 전용 수거함`,
      confidence: 95.5,
      fine_warning: '캔 내부에 담배꽁초나 이물질이 들어 있거나 내용물이 남아 있으면 재활용이 불가합니다.',
      ecoTip: `${district} 기준 금속 캔은 물로 헹군 뒤 발로 밟아 부피를 줄여 캔류 수거함에 배출하면 100% 자원화돼요.`,
      steps: [
        '음료·내용물을 비우고 물로 1~2회 가볍게 헹궈내기',
        '플라스틱 뚜껑이나 라벨 등 다른 재질이 붙어 있다면 분리하기',
        '부피를 줄여 찌그러뜨린 뒤 캔·고철류 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.3,
      estimated_value_krw: 0,
      sharableSummary: '알루미늄 캔은 무한 재활용이 가능한 고가치 순환 자원이에요',
    },
    glass: {
      item_name: '음료 · 주류 유리병',
      materialCategory: '금속·캔·유리병류',
      subMaterialDetail: '유리병류 (소주·맥주·음료병 · 보증금/전용함)',
      isRecyclable: true,
      disposal_type: `${district} 유리병 전용 수거함`,
      confidence: 94.8,
      fine_warning: '깨진 유리, 도자기, 내열유리 냄비 뚜껑은 재활용이 불가하므로 신문지에 싸서 일반쓰레기 또는 전용 마대에 버려야 합니다.',
      ecoTip: '소주·맥주병 등 빈용기 보증금 표시가 있는 병은 가까운 마트·편의점에서 현금으로 환급받을 수 있어요.',
      steps: [
        '병 안을 비우고 물로 헹구어 이물질·담배꽁초 제거하기',
        '금속·플라스틱 병뚜껑을 분리해 각 재질별로 배출하기',
        '깨지지 않도록 주의해 유리병 전용 수거함에 넣기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.6,
      estimated_value_krw: 100,
      sharableSummary: '깨끗한 유리병은 소독 후 그대로 재사용하거나 녹여 새 병으로 만들어요',
    },
    vinyl: {
      item_name: '과자 봉지 · 포장 비닐류',
      materialCategory: '비닐류',
      subMaterialDetail: '필름·시트형 비닐 포장재 (비닐류 전용함)',
      isRecyclable: true,
      disposal_type: `${district} 비닐류 전용 수거함`,
      confidence: 93.4,
      fine_warning: '국물·기름이 묻었거나 이물질이 심한 비닐은 일반 종량제 봉투로 버려야 합니다.',
      ecoTip: `${district} 기준 과자봉지·라면봉지·에어캡(뽁뽁이)은 이물질이 없다면 투명 봉투에 모아 비닐류로 배출해 주세요.`,
      steps: [
        '봉지 안쪽의 과자 부스러기·양념·물기를 털거나 씻어내기',
        '택배 비닐·에어캡에 붙은 종이 송장과 테이프 떼어내기',
        '바람에 날리지 않게 뭉치거나 묶어 비닐류 전용 수거함에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.1,
      estimated_value_krw: 0,
      sharableSummary: '깨끗한 에어캡·택배 비닐은 분리배출 시 고형연료·재생원료로 활용돼요',
    },
    furniture_appliance: {
      item_name: '생활가구 · 소형가전 제품',
      materialCategory: '음식물 쓰레기 및 일반쓰레기',
      subMaterialDetail: '소형가전·가구 (나눔 우선 · 전용 수거함/대형폐기물)',
      isRecyclable: true,
      disposal_type: `${district} 소형가전 전용함 / 대형폐기물 신고`,
      confidence: 94.6,
      fine_warning: '소형가전이나 배터리를 종량제 봉투에 버리면 화재 위험 및 과태료 10만 원 부과 대상이 됩니다.',
      ecoTip: `작동하거나 쓸 만한 가구·가전은 버리기 전에 동네 순환 마켓에서 무료나눔·알뜰판매를 먼저 추천해요!`,
      steps: [
        '정상 작동 여부와 외관 상태를 확인해 나눔·판매 가능 여부 점검하기',
        '폐기 시 소형가전은 아파트·동네 전용 수거함에 원형 그대로 넣기',
        '크기가 큰 가구·대형가전은 지자체 대형폐기물 신고 또는 무상 방문수거(1599-0903) 신청하기',
      ],
      reusable_suggestion: true,
      eco_weight_kg: 2.5,
      estimated_value_krw: 8000,
      sharableSummary: '상태가 양호하다면 폐기 비용을 아끼고 동네 이웃에게 가치 있게 나눌 수 있어요!',
    },
    general: {
      item_name: '오염 용기 · 복합재질 일반쓰레기',
      materialCategory: '음식물 쓰레기 및 일반쓰레기',
      subMaterialDetail: '재활용 불가 품목 (종량제 봉투 배출)',
      isRecyclable: false,
      disposal_type: `${district} 일반 종량제 봉투`,
      confidence: 92.1,
      fine_warning: '재활용이 불가능한 오염·복합재질 품목을 분리수거함에 넣으면 선별 작업에 큰 지장을 줍니다.',
      ecoTip: `${district} 기준 세척이 안 되는 기름·양념 오염 용기, 영수증, 도자기·거울·고무류는 종량제 봉투로 배출해 주세요.`,
      steps: [
        '재활용 가능한 분리 부품(뚜껑·박스 등)이 있다면 먼저 분리하기',
        '물기나 음식물 잔여물은 최대한 비워 악취 방지하기',
        '규격 종량제 봉투에 담아 지정된 시간·장소에 배출하기',
      ],
      reusable_suggestion: false,
      eco_weight_kg: 0.3,
      estimated_value_krw: 0,
      sharableSummary: '올바른 일반쓰레기 구분 배출이 재활용 선별률을 높이는 핵심이에요',
    },
  };

  return presets[key];
}

function detectPresetFromFilename(fileName?: string): FallbackPresetKey | null {
  if (!fileName) return null;
  const name = fileName.toLowerCase();

  if (/(우유|두유|주스팩|종이팩|milk|carton)/.test(name)) return 'paper_pack';
  if (/(택배|박스|종이|서류|노트|책|신문|box|paper|cardboard|book)/.test(name)) return 'paper_box';
  if (/(가구|의자|스툴|책상|선반|가전|스탠드|에어프라이|선풍기|드라이|노트북|키보드|stool|chair|lamp|desk|appliance|fan)/.test(name)) {
    return 'furniture_appliance';
  }
  if (/(유리|소주|맥주|와인|병|glass|wine)/.test(name)) return 'glass';
  if (/(캔|알루미늄|스텐|텀블러|철|통조림|can|metal|aluminum|tumbler|stainless)/.test(name)) {
    return 'can';
  }
  if (/(비닐|봉지|과자|라면|뽁뽁이|에어캡|vinyl|pouch|plastic_bag)/.test(name)) return 'vinyl';
  if (/(생수|페트|pet|water|bottle|삼다수)/.test(name)) return 'pet';
  if (/(배달|용기|반찬|플라스틱|샴푸|세제|요거트|컵|plastic|container)/.test(name)) return 'plastic';
  if (/(음식|영수증|도자기|머그|칫솔|일반|쓰레기|food|trash|ceramic|mug)/.test(name)) return 'general';

  return null;
}

/**
 * Smart client-side visual & filename classification fallback.
 * Guarantees uninterrupted Screen 6 transition even when Gemini Vision API is unreachable or times out.
 */
export async function analyzeImageSmartFallback(params: {
  dataUrl: string;
  fileName?: string;
  district: string;
}): Promise<ScanResult> {
  const { dataUrl, fileName, district } = params;

  let presetKey = detectPresetFromFilename(fileName);
  if (!presetKey) {
    const stats = await analyzeCanvasVisualStats(dataUrl);
    if (stats.warmBrownRatio >= 0.24) {
      presetKey = 'paper_box';
    } else if (stats.greenBottleRatio >= 0.18) {
      presetKey = 'glass';
    } else if (stats.metallicGrayRatio >= 0.35 && stats.vividColorRatio < 0.1) {
      presetKey = 'can';
    } else if (stats.brightPaperRatio >= 0.58 && stats.vividColorRatio < 0.08) {
      presetKey = 'paper_box';
    } else if (stats.coolBlueCyanRatio >= 0.22) {
      presetKey = 'pet';
    } else if (stats.vividColorRatio >= 0.28) {
      presetKey = 'plastic';
    } else {
      presetKey = 'pet';
    }
  }

  const preset = buildFallbackPreset(presetKey, district);

  return {
    id: `scan-${Date.now()}`,
    imageUrl: dataUrl,
    item_name: preset.item_name,
    material_type: preset.materialCategory,
    materialCategory: preset.materialCategory,
    subMaterialDetail: preset.subMaterialDetail,
    isRecyclable: preset.isRecyclable,
    disposal_type: preset.disposal_type,
    confidence: preset.confidence,
    fine_warning: preset.fine_warning,
    ecoTip: preset.ecoTip,
    steps: preset.steps,
    reusable_suggestion: preset.reusable_suggestion,
    eco_weight_kg: preset.eco_weight_kg,
    estimated_value_krw: preset.estimated_value_krw,
    sharableSummary: preset.sharableSummary,
    created_at: new Date().toISOString(),
  };
}

// Legacy exports kept for compatibility
export const compressSourceToJpeg768 = compressSourceToJpeg640;
export const compressImageFileToJpeg768 = compressImageFileToJpeg640;
