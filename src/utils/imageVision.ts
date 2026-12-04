import { VISUAL_ASSETS } from '../data/mockVisuals';
import { MaterialCategory, ScanResult } from '../types';

export interface CompressedImageResult {
  dataUrl: string;
  base64Data: string;
  mimeType: string;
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

export interface ManualDisposalEntry {
  id: string;
  objectName: string;
  keywords: string;
  materialComposition: string;
  disposalCategory: MaterialCategory;
  disposalLocation: string;
  isRecyclable: boolean;
  steps: string[];
  ecoTip: string;
  fineWarning: string;
  isSharable: boolean;
  estimatedValueKrw: number;
  ecoWeightKg: number;
  sharableSummary: string;
  imageUrl?: string;
}

export const MANUAL_DISPOSAL_CATALOG: ManualDisposalEntry[] = [
  {
    id: 'wireless-mouse',
    objectName: '무선 컴퓨터 마우스',
    keywords: '마우스 무선 전자기기 컴퓨팅 pc 주변기기 배터리',
    materialComposition: 'ABS 플라스틱 외장 + 내부 전자기판 및 배터리 복합재질',
    disposalCategory: '소형폐가전',
    disposalLocation: '소형폐가전 전용 수거함 또는 동 주민센터',
    isRecyclable: true,
    steps: [
      '하단 커버를 열어 건전지(배터리)를 분리한 뒤 폐건전지함에 따로 배출하기',
      '겉면이 플라스틱이어도 내부 기판 때문에 일반 플라스틱 수거함 배출 금지',
      '아파트 단지 내 소형폐가전 수거함 또는 가까운 동 주민센터에 무료 배출하기',
    ],
    ecoTip: '작동에 문제가 없다면 동네 순환 마켓에서 무료나눔·알뜰판매로 먼저 나눠보세요.',
    fineWarning: '소형폐가전이나 배터리를 종량제 봉투·일반 플라스틱함에 섞어 버리면 화재 위험 및 과태료 대상이 됩니다.',
    isSharable: true,
    estimatedValueKrw: 5000,
    ecoWeightKg: 0.4,
    sharableSummary: '정상 작동하는 무선 마우스는 동네 이웃에게 유용하게 나눌 수 있어요',
  },
  {
    id: 'keyboard-charger',
    objectName: '키보드 · 충전기 · 케이블',
    keywords: '키보드 충전기 어댑터 케이블 멀티탭 전선 전자제품',
    materialComposition: '플라스틱 외장 + 구리 배선 및 전자회로기판(PCB)',
    disposalCategory: '소형폐가전',
    disposalLocation: '소형폐가전 전용 수거함 또는 동 주민센터',
    isRecyclable: true,
    steps: [
      '무선 키보드 등 배터리가 들어간 제품은 건전지를 먼저 분리하기',
      '케이블·전선은 끊지 말고 원형 그대로 돌돌 말아 묶어두기',
      '소형폐가전 전용 수거함이나 주민센터·전자제품 매장 수거함에 배출하기',
    ],
    ecoTip: '내부 구리와 희귀금속 회수를 위해 일반 플라스틱이 아닌 소형폐가전함에 배출해야 합니다.',
    fineWarning: '전선이나 충전기를 일반 종량제 봉투에 넣으면 폐기물 처리시설 화재 원인이 될 수 있어요.',
    isSharable: true,
    estimatedValueKrw: 4000,
    ecoWeightKg: 0.6,
    sharableSummary: '사용 가능한 충전기와 키보드는 동네 이웃 나눔 수요가 높아요',
  },
  {
    id: 'earbuds-small-appliance',
    objectName: '블루투스 이어폰 · 소형가전',
    keywords: '이어폰 에어팟 버즈 헤드폰 보조배터리 리튬이온',
    materialComposition: '플라스틱 하우징 + 리튬이온 배터리 및 마이크로 회로기판',
    disposalCategory: '소형폐가전',
    disposalLocation: '폐건전지·소형폐가전 전용 수거함',
    isRecyclable: true,
    steps: [
      '리튬이온 배터리가 내장되어 있어 임의로 분해하거나 구멍 내지 않기',
      '충전 케이스와 이어버드를 함께 묶어 물기가 닿지 않게 보관하기',
      '동 주민센터·아파트 소형폐가전 전용 수거함 또는 폐건전지함에 배출하기',
    ],
    ecoTip: '내장 리튬 배터리는 압축 시 폭발 위험이 있어 반드시 소형폐가전 전용 수거함으로 배출해야 합니다.',
    fineWarning: '소형 리튬 배터리 제품을 종량제 봉투에 버리면 쓰레기 수거차 화재의 주원인이 됩니다.',
    isSharable: false,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.2,
    sharableSummary: '소형폐가전 분리배출로 유해 물질 유출을 막고 희소 금속을 회수해요',
  },
  {
    id: 'hairdryer-appliance',
    objectName: '헤어드라이어 · 소형 생활가전',
    keywords: '드라이기 선풍기 전기포트 다리미 토스터 스탠드 가전',
    materialComposition: '내열 ABS 플라스틱 외장 + 모터·열선 및 구리 전선',
    disposalCategory: '소형폐가전',
    disposalLocation: '소형폐가전 전용 수거함 (대형 시 폐가전 무상 방문수거)',
    isRecyclable: true,
    steps: [
      '전원 코드를 뽑아 잔열을 식히고 전선을 본체에 감아 정리하기',
      '먼지 필터나 분리 가능한 노즐이 흔들리지 않게 함께 묶어두기',
      '소형폐가전 전용 수거함에 넣거나 5개 이상 시 e-순환거버넌스(1599-0903) 무료 방문수거 신청하기',
    ],
    ecoTip: '정상 작동하는 드라이기·탁상 스탠드는 버리기 전 이웃 나눔을 올리면 빠르게 거래돼요.',
    fineWarning: '소형가전을 일반 플라스틱·종량제 봉투에 버리면 과태료 부과 대상이 됩니다.',
    isSharable: true,
    estimatedValueKrw: 7000,
    ecoWeightKg: 0.9,
    sharableSummary: '정상 작동하는 소형 생활가전은 동네 마켓에서 이웃에게 바로 나눌 수 있어요',
  },
  {
    id: 'pet-bottle',
    objectName: '투명 생수 · 음료 페트병',
    keywords: '생수 페트병 물병 음료수 투명 pet',
    materialComposition: '무색 단일 PET 몸체 + PP 뚜껑 + 비닐 라벨',
    disposalCategory: '플라스틱류',
    disposalLocation: '투명 페트병 전용 수거함',
    isRecyclable: true,
    steps: [
      '병 안의 음료·생수를 완전히 비우고 물로 가볍게 헹궈내기',
      '겉면 비닐 라벨과 병목 고리를 떼어 라벨은 비닐류로 따로 배출하기',
      '발이나 손으로 눌러 찌그러뜨린 뒤 뚜껑을 닫아 투명 페트병 전용 수거함에 넣기',
    ],
    ecoTip: '투명 페트병은 일반 유색 플라스틱과 분리해야 고품질 재생 의류 원사로 재활용됩니다.',
    fineWarning: '라벨이 붙어 있거나 일반 플라스틱과 섞이면 혼합 배출로 과태료 대상이 될 수 있어요.',
    isSharable: false,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.3,
    sharableSummary: '깨끗한 투명 페트병 분리배출로 고품질 재생 원사 순환에 동참해요',
    imageUrl: VISUAL_ASSETS.pet_bottle,
  },
  {
    id: 'plastic-container',
    objectName: '플라스틱 배달용기 · 반찬통',
    keywords: '플라스틱 배달 용기 반찬통 샴푸통 요거트컵 텀블러',
    materialComposition: '일반 플라스틱 (PP·PE·PS 단일 또는 착색 플라스틱)',
    disposalCategory: '플라스틱류',
    disposalLocation: '일반 플라스틱류 수거함',
    isRecyclable: true,
    steps: [
      '내부 음식물 찌꺼기와 기름기를 주방세제·물로 깨끗하게 세척하기',
      '뚜껑의 비닐 실링, 종이 스티커, 라벨 등 다른 재질을 떼어내기',
      '물기를 털어 건조한 뒤 투명 페트병함이 아닌 일반 플라스틱 수거함에 배출하기',
    ],
    ecoTip: '기름이나 빨간 양념이 세척되지 않고 붉게 착색된 용기는 일반쓰레기(종량제봉투)로 버려주세요.',
    fineWarning: '음식물이 묻은 플라스틱 용기를 수거함에 넣으면 다른 재활용품까지 오염됩니다.',
    isSharable: true,
    estimatedValueKrw: 1000,
    ecoWeightKg: 0.4,
    sharableSummary: '깨끗한 다회용 밀폐용기·반찬통은 동네 이웃에게 나눔할 수도 있어요',
  },
  {
    id: 'cardboard-box',
    objectName: '골판지 택배 종이 상자',
    keywords: '종이 박스 택배 상자 골판지 책 서류 쇼핑백',
    materialComposition: '골판지(천연 펄프) + 비닐 테이프·송장 스티커',
    disposalCategory: '종이류',
    disposalLocation: '종이류 전용 수거함',
    isRecyclable: true,
    steps: [
      '상자 겉면에 붙은 비닐 테이프와 개인정보 택배 송장 스티커를 모두 제거하기',
      '물이나 음식물 기름에 심하게 젖은 부위가 있다면 가위로 잘라 종량제 봉투에 버리기',
      '박스를 납작하게 펼쳐 차곡차곡 묶어서 종이류 수거함에 배출하기',
    ],
    ecoTip: '송장 스티커와 테이프를 떼어야 폐지 해리 공정에서 불순물 없이 깨끗한 종이로 재탄생합니다.',
    fineWarning: '비닐 코팅지·감열지 영수증·테이프가 붙은 채 배출하면 재활용 선별이 거부될 수 있어요.',
    isSharable: true,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.8,
    sharableSummary: '튼튼한 이사·택배 박스는 동네 이웃에게 무료 나눔해도 좋아요',
    imageUrl: VISUAL_ASSETS.bookstand,
  },
  {
    id: 'paper-carton',
    objectName: '우유 · 주스 종이팩(멸균팩)',
    keywords: '우유팩 두유팩 주스팩 멸균팩 종이팩',
    materialComposition: '천연 펄프 + 내부 폴리에틸렌(PE)·알루미늄 코팅',
    disposalCategory: '종이류',
    disposalLocation: '종이팩 전용 수거함 또는 주민센터 교환 창구',
    isRecyclable: true,
    steps: [
      '팩 안의 우유·음료 잔여물을 물로 깨끗이 헹궈내기',
      '가위로 팩을 펼쳐 내부 물기를 완전히 건조시키기',
      '일반 폐지함이 아닌 종이팩 전용 수거함이나 행정복지센터에 별도 배출하기',
    ],
    ecoTip: '우유팩과 멸균팩을 모아 가까운 주민센터에 가져가면 화장지·종량제봉투 등으로 교환해 주는 지자체가 많아요.',
    fineWarning: '종이팩을 일반 신문·박스와 섞으면 코팅층 때문에 폐지 재활용이 어려워집니다.',
    isSharable: false,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.2,
    sharableSummary: '종이팩은 일반 종이류와 구분해 배출하면 고급 미용티슈로 재활용돼요',
  },
  {
    id: 'vinyl-pouch',
    objectName: '과자 봉지 · 포장 비닐 · 에어캡',
    keywords: '비닐 과자봉지 라면봉지 뽁뽁이 에어캡 택배비닐',
    materialComposition: '필름형 합성수지(LDPE·PP·증착 필름)',
    disposalCategory: '비닐류',
    disposalLocation: '비닐류 전용 수거함',
    isRecyclable: true,
    steps: [
      '봉지 안쪽 부스러기와 기름기·물기를 깨끗이 털거나 헹궈 말리기',
      '택배 비닐·에어캡에 붙은 종이 송장과 테이프 조각 떼어내기',
      '바람에 날리지 않게 투명 봉투에 모아 묶은 뒤 비닐류 전용 수거함에 배출하기',
    ],
    ecoTip: '국물·양념이 심하게 묻어 지워지지 않는 비닐은 깨끗이 씻기 어렵다면 종량제 봉투에 버려주세요.',
    fineWarning: '이물질이 묻은 비닐을 재활용함에 넣으면 선별 작업장 전체가 오염됩니다.',
    isSharable: false,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.1,
    sharableSummary: '깨끗한 에어캡과 포장 비닐은 고형연료·재생 원료로 소중히 활용돼요',
  },
  {
    id: 'aluminum-can',
    objectName: '알루미늄 음료 캔 · 부탄가스',
    keywords: '캔 알루미늄 음료캔 맥주캔 참치캔 부탄가스 철캔',
    materialComposition: '알루미늄 또는 철 금속',
    disposalCategory: '금속·캔·유리병류',
    disposalLocation: '캔·고철류 전용 수거함',
    isRecyclable: true,
    steps: [
      '음료나 내용물을 완전히 비우고 물로 1~2회 가볍게 헹궈내기',
      '플라스틱 뚜껑·비닐 라벨이 붙어 있다면 떼어내 각각 분리하기',
      '부피를 줄여 찌그러뜨린 뒤 캔류 수거함에 넣기 (부탄가스는 야외에서 구멍 뚫어 가스 완전히 제거 후 배출)',
    ],
    ecoTip: '알루미늄 캔은 녹여서 무한 재활용이 가능한 최고 가치의 순환 자원입니다.',
    fineWarning: '캔 안에 담배꽁초나 이물질을 넣으면 선별이 불가해 과태료 대상이 될 수 있어요.',
    isSharable: false,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.3,
    sharableSummary: '깨끗한 캔 분리배출은 새 알루미늄 생산 에너지의 95%를 절약해요',
  },
  {
    id: 'glass-bottle',
    objectName: '음료 · 주류 · 소스 유리병',
    keywords: '유리병 소주병 맥주병 와인병 잼병 소스병',
    materialComposition: '소다석회 유리 몸체 + 금속·플라스틱 마개',
    disposalCategory: '금속·캔·유리병류',
    disposalLocation: '유리병 전용 수거함 (빈용기 보증금 마트 환급 가능)',
    isRecyclable: true,
    steps: [
      '병 안의 음료·소스 찌꺼기를 비우고 물로 깨끗이 헹궈내기',
      '금속 왕관 뚜껑이나 플라스틱 마개는 분리해 각 재질별 수거함에 배출하기',
      '깨지지 않게 주의하여 유리병 전용 수거함에 넣기 (소주·맥주병은 마트에서 보증금 환급 가능)',
    ],
    ecoTip: '깨진 유리, 도자기 머그컵, 내열유리 냄비 뚜껑은 유리병이 아니므로 불연성 마대/종량제 봉투로 배출해야 합니다.',
    fineWarning: '도자기나 깨진 유리를 유리병 수거함에 섞으면 수거 작업자가 크게 다칠 수 있어요.',
    isSharable: false,
    estimatedValueKrw: 100,
    ecoWeightKg: 0.6,
    sharableSummary: '빈용기 보증금 병을 마트에 반환하면 환경 보호와 소액 환급을 동시에 챙겨요',
  },
  {
    id: 'stainless-tumbler',
    objectName: '스테인리스 텀블러 · 금속 식기',
    keywords: '텀블러 보온병 스테인리스 스텐 냄비 프라이팬 식기',
    materialComposition: '스테인리스 스틸(SUS) 몸체 + 실리콘 패킹 및 플라스틱 뚜껑',
    disposalCategory: '금속·캔·유리병류',
    disposalLocation: '고철·금속류 수거함 (상태 양호 시 이웃 나눔 권장)',
    isRecyclable: true,
    steps: [
      '뚜껑의 플라스틱 부분과 실리콘 패킹을 분리해 각각 플라스틱·일반쓰레기로 구분하기',
      '스테인리스 본체는 세척 후 물기를 제거하기',
      '사용 가능한 상태라면 동네 마켓에 나눔하고, 폐기 시 캔·고철류 수거함에 배출하기',
    ],
    ecoTip: '텀블러는 플라스틱이 아닌 금속(스테인리스) 제품이므로 고철·금속류 또는 나눔을 권장해요.',
    fineWarning: '실리콘 패킹·플라스틱 뚜껑을 분리하지 않으면 고철 재활용 품질이 떨어집니다.',
    isSharable: true,
    estimatedValueKrw: 4000,
    ecoWeightKg: 0.5,
    sharableSummary: '세척 후 깔끔한 텀블러는 동네 이웃 나눔으로도 인기가 많아요',
    imageUrl: VISUAL_ASSETS.tumbler,
  },
  {
    id: 'clothing-textile',
    objectName: '의류 · 에코백 · 수건 원단',
    keywords: '옷 의류 티셔츠 바지 패딩 에코백 수건 담요 신발 가방',
    materialComposition: '면·폴리에스터 등 섬유 원단',
    disposalCategory: '의류·원단',
    disposalLocation: '의류수거함 또는 동네 순환 마켓 나눔',
    isRecyclable: true,
    steps: [
      '오염·젖음이 없는지 확인하고 주머니 속 물건(영수증·동전 등) 비우기',
      '지퍼·단추가 멀쩡해 입을 수 있는 옷은 동네 이웃 나눔 또는 의류수거함에 배출하기',
      '심하게 찢어지거나 젖은 옷, 솜이불·베개는 의류수거함 대신 종량제·대형폐기물로 배출하기',
    ],
    ecoTip: '수건·면티셔츠·에코백은 깨끗하다면 지역 유기동물 보호소 기부나 동네 마켓 나눔도 좋아요.',
    fineWarning: '젖거나 곰팡이 핀 옷·솜이불을 의류수거함에 넣으면 전체 의류가 폐기될 수 있어요.',
    isSharable: true,
    estimatedValueKrw: 3000,
    ecoWeightKg: 1.0,
    sharableSummary: '안 입는 깨끗한 옷과 에코백은 이웃에게 나누면 탄소 발자국을 크게 줄여요',
  },
  {
    id: 'furniture-stool',
    objectName: '원목 의자 · 소형 생활가구',
    keywords: '의자 스툴 책상 선반 협탁 행거 서랍장 가구',
    materialComposition: '원목·MDF 합판 및 금속 체결 부속',
    disposalCategory: '가구·대형폐기물',
    disposalLocation: '지자체 대형폐기물 신고 또는 동네 마켓 무료나눔',
    isRecyclable: true,
    steps: [
      '사용 가능한 상태라면 버리기 전 동네 순환 마켓에 무료나눔·알뜰판매 먼저 등록하기',
      '폐기해야 할 경우 거주 지자체 홈페이지나 앱(여기로 등)에서 대형폐기물 스티커 발급하기',
      '신고 필증을 부착해 지정된 날짜·장소에 내놓기',
    ],
    ecoTip: '가구는 폐기 수수료(2,000~10,000원)가 발생하므로 쓸 수 있다면 무료나눔이 훨씬 경제적이에요!',
    fineWarning: '스티커 없이 가구를 무단 배출하면 폐기물관리법 위반으로 과태료가 부과됩니다.',
    isSharable: true,
    estimatedValueKrw: 8000,
    ecoWeightKg: 3.5,
    sharableSummary: '멀쩡한 소형 가구는 이웃에게 무료나눔하면 폐기 수수료를 100% 아낄 수 있어요',
    imageUrl: VISUAL_ASSETS.ikea_table,
  },
  {
    id: 'ceramic-broken-glass',
    objectName: '도자기 머그컵 · 깨진 유리 · 거울',
    keywords: '도자기 머그컵 그릇 접시 깨진유리 거울 냄비뚜껑',
    materialComposition: '세라믹(도자기) · 강화/내열유리 (재활용 불가 불연성)',
    disposalCategory: '일반쓰레기(종량제봉투)',
    disposalLocation: '불연성 폐기물 전용 마대 또는 신문지 포장 후 종량제 봉투',
    isRecyclable: false,
    steps: [
      '유리병 수거함이 아닌 일반 폐기 대상(불연성)임을 확인하기',
      '날카로운 파편이 봉투를 뚫지 않도록 두꺼운 신문지·박스로 여러 겹 감싸기',
      '양에 따라 소량은 일반 종량제 봉투(표기), 다량은 주민센터·마트 불연성 마대에 배출하기',
    ],
    ecoTip: '금 간 곳이 없는 예쁜 머그컵이나 식기류는 이웃에게 나눔하면 쓰레기를 줄일 수 있어요.',
    fineWarning: '도자기나 깨진 유리를 유리병 재활용함에 버리면 재활용 공정 사고 및 과태료 대상이 됩니다.',
    isSharable: false,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.4,
    sharableSummary: '재활용 불가 불연성 품목을 안전하게 구분 배출해 수거 안전을 지켜요',
  },
  {
    id: 'general-waste',
    objectName: '영수증 · 칫솔 · 복합재질 일반쓰레기',
    keywords: '영수증 칫솔 면도기 고무장갑 코팅지 알약포장 일반쓰레기',
    materialComposition: '복합 합성수지 · 감열지 · 다중 재질 (분리 불가)',
    disposalCategory: '일반쓰레기(종량제봉투)',
    disposalLocation: '일반 종량제 봉투',
    isRecyclable: false,
    steps: [
      '분리해서 떼어낼 수 있는 종이상자·포장재만 먼저 따로 빼두기',
      '남은 물기와 음식물 이물질은 최대한 털어내 악취 방지하기',
      '거주 지역 규격 종량제 봉투에 담아 지정된 배출 시간·장소에 버리기',
    ],
    ecoTip: '영수증(감열지), 코팅 종이, 칫솔, 고무장갑, 보냉 아이스팩(젤형)은 종량제 봉투 대상이에요.',
    fineWarning: '복합재질 일반쓰레기를 재활용함에 섞으면 선별장 폐기 비용과 과태료가 발생할 수 있어요.',
    isSharable: false,
    estimatedValueKrw: 0,
    ecoWeightKg: 0.2,
    sharableSummary: '올바른 일반쓰레기 구분 배출이 우리 동네 재활용 선별률을 높여요',
  },
];

export function buildManualScanResult(
  entry: ManualDisposalEntry,
  district: string,
  customImageUrl?: string,
): ScanResult {
  const imageUrl =
    customImageUrl && customImageUrl.trim().length > 0
      ? customImageUrl
      : entry.imageUrl || '';

  return {
    id: `manual-${entry.id}-${Date.now()}`,
    imageUrl,
    item_name: entry.objectName,
    step1_identifiedObject: entry.objectName,
    step2_materialComposition: entry.materialComposition,
    step3_disposalCategory: entry.disposalCategory,
    material_type: entry.disposalCategory,
    materialCategory: entry.disposalCategory,
    subMaterialDetail: entry.materialComposition,
    isRecyclable: entry.isRecyclable,
    disposal_type: `${district} · ${entry.disposalLocation}`,
    confidence: 100,
    fine_warning: entry.fineWarning,
    ecoTip: entry.ecoTip,
    steps: entry.steps,
    reusable_suggestion: entry.isSharable,
    eco_weight_kg: entry.ecoWeightKg,
    estimated_value_krw: entry.estimatedValueKrw,
    sharableSummary: entry.sharableSummary,
    created_at: new Date().toISOString(),
    scannedAt: Date.now(),
  };
}

// Legacy compatibility exports
export const compressSourceToJpeg768 = compressSourceToJpeg640;
export const compressImageFileToJpeg768 = compressImageFileToJpeg640;
