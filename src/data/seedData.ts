import { ChatThread, Listing, NotificationItem, ScanResult } from '../types';
import { VISUAL_ASSETS } from './mockVisuals';
import { getUserAvatar } from '../utils/userAvatars';
import stainlessLunchboxImg from '../assets/images/stainless_lunchbox_1796373027885.jpg';

export const FALLBACK_LISTINGS: Listing[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    title: '이케아 원목 접이식 테이블',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '용현동이웃',
    campus_zone: '용현동 힐스테이트 301동',
    urgency_badge: '오늘 20:00 수거 전 급처',
    image_url: VISUAL_ASSETS.ikea_table,
    created_at: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    title: '스텐 보온보냉 텀블러 (500ml)',
    price_krw: 3000,
    category: '알뜰판매',
    seller_name: '미추홀에코',
    campus_zone: '인하대 후문 정류장 앞',
    urgency_badge: '상태 최상 · 미개봉',
    image_url: VISUAL_ASSETS.tumbler,
    created_at: new Date(Date.now() - 29 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    title: '소형 미니 에어프라이어 2L',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '에코리사이클러',
    campus_zone: '용현시장 입구 거점',
    urgency_badge: '정상 작동 · 세척 완료',
    image_url: VISUAL_ASSETS.airfryer,
    created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    title: '세라믹 화분 & 몬스테라 미니',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '초록식집사',
    campus_zone: '용현동 SK뷰 105동 앞',
    urgency_badge: '문고리 비대면 가능',
    image_url: VISUAL_ASSETS.monstera,
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    title: '이사 정리로 깨끗한 원목 독서대 알뜰 나눔',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '책벌레나눔',
    campus_zone: '용현2동 주민센터 앞',
    urgency_badge: 'AI 판독 완료',
    image_url: VISUAL_ASSETS.bookstand,
    created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    title: '다육이 번식 화분 2개 예쁘게 키워주실 분',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '햇살가득',
    campus_zone: '용현5동 주민센터 앞',
    urgency_badge: '오늘 20:00 수거 전 급처',
    image_url: VISUAL_ASSETS.succulent,
    created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111107',
    title: '수납용 다단 바구니 3단 깨끗하게 세척 완료',
    price_krw: 5000,
    category: '알뜰판매',
    seller_name: '정리왕이웃',
    campus_zone: '용현동 단지내',
    urgency_badge: '문고리 비대면 가능',
    image_url: VISUAL_ASSETS.basket,
    created_at: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
  {
    id: '11111111-1111-4111-8111-111111111108',
    title: '[구함] 자취방 소형 책상이나 접이식 의자 구해요',
    price_krw: 0,
    category: '구함',
    seller_name: '새내기자취생',
    campus_zone: '용현1·4동 인하대 정문',
    urgency_badge: '무료나눔 희망 · 이번 주 내로',
    reward_condition: '무료나눔 희망',
    needed_by: '이번 주 내로',
    image_url: null,
    created_at: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    isCompleted: false,
  },
];

export type LiveFeedTemplate = Omit<Listing, 'id' | 'created_at' | 'isCompleted'>;

export const LIVE_FEED_POOL: LiveFeedTemplate[] = [
  {
    title: '원목 스툴 보조의자',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '용현동이웃',
    campus_zone: '용현동 힐스테이트 301동 앞 분리수거장',
    urgency_badge: '오늘 20:00 수거 전 급처',
    image_url: 'https://images.unsplash.com/photo-1471171768346-d08fb2813c45?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '무인양품 스타일 LED 탁상 스탠드',
    price_krw: 5000,
    category: '알뜰판매',
    seller_name: '에코리사이클러',
    campus_zone: '용현1·4동 인하대 후문 정류장 앞',
    urgency_badge: '정상 작동 · 세척 완료',
    image_url: 'https://images.unsplash.com/photo-1419640303358-44f0d27f48e7?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '스투키 공기정화 미니 화분 2개 세트',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '초록지킴이',
    campus_zone: '용현5동 주민센터 앞',
    urgency_badge: '문고리 비대면 가능',
    image_url: 'https://images.unsplash.com/photo-1551893665-f843f600794e?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '스테인리스 전기포트 1.5L',
    price_krw: 3000,
    category: '알뜰판매',
    seller_name: '햇살가득',
    campus_zone: '용현동 SK뷰 105동 앞',
    urgency_badge: 'AI 판독 완료',
    image_url: 'https://images.unsplash.com/photo-1643114786355-ff9e52736eab?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '원목 2단 책꽂이 정리함',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '그린라이프',
    campus_zone: '용현시장 입구 거점',
    urgency_badge: '오늘 20:00 수거 전 급처',
    image_url: 'https://images.unsplash.com/photo-1622957330641-688585c44b7b?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '캠핑용 접이식 경량 체어',
    price_krw: 7000,
    category: '알뜰판매',
    seller_name: '아웃도어에코',
    campus_zone: '용현2동 행정복지센터 앞',
    urgency_badge: '상태 최상 · 세척 완료',
    image_url: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '도자기 머그컵 4P 미사용 세트',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '제로웨이스트맘',
    campus_zone: '용현동 엑슬루타워 정문 앞',
    urgency_badge: '문고리 비대면 가능',
    image_url: 'https://images.unsplash.com/photo-1539032760301-ca0ef7fd18d1?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '미니 핸디 무선 청소기',
    price_krw: 8000,
    category: '알뜰판매',
    seller_name: '깔끔이웃',
    campus_zone: '용현1·4동 수인분당선 인하대역 2번 출구',
    urgency_badge: '정상 작동 · 필터 교체',
    image_url: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '에코백 & 린넨 파우치 3종 묶음',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '지구사랑',
    campus_zone: '용현동 금호어울림 202동 앞',
    urgency_badge: 'AI 판독 완료',
    image_url: 'https://images.unsplash.com/photo-1561715276-a2d087060f1d?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '아이패드·태블릿 알루미늄 거치대',
    price_krw: 4000,
    category: '알뜰판매',
    seller_name: '테크순환러',
    campus_zone: '인하대 정문 앞 편의점',
    urgency_badge: '상태 최상 · 기스 없음',
    image_url: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '라탄 수납 바구니 대형',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '미니멀리스트',
    campus_zone: '용현동 힐스테이트 603동 앞',
    urgency_badge: '오늘 20:00 수거 전 급처',
    image_url: 'https://images.unsplash.com/photo-1496660988113-291c5f308503?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '아로마 디퓨저 공병 & 우드 스틱 새제품',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '향기로운동네',
    campus_zone: '용현5동 대우아파트 상가 앞',
    urgency_badge: '문고리 비대면 가능',
    image_url: 'https://images.unsplash.com/photo-1607006555489-eb09c4c195d5?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '북유럽 패턴 쿠션 커버 2장 세트',
    price_krw: 2000,
    category: '알뜰판매',
    seller_name: '포근한홈',
    campus_zone: '용현동 토지금고 시장 입구',
    urgency_badge: '세탁 완료 · 새상품급',
    image_url: 'https://images.unsplash.com/photo-1576909023157-8cfea9e53818?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: '스테인리스 런치박스 도시락통',
    price_krw: 0,
    category: '무료나눔',
    seller_name: '제로도시락',
    campus_zone: '인하대 후문 학생회관 앞',
    urgency_badge: '미사용 · 세척 완료',
    image_url: stainlessLunchboxImg,
  },
  {
    title: '미니 블루투스 스피커',
    price_krw: 6000,
    category: '알뜰판매',
    seller_name: '뮤직순환러',
    campus_zone: '용현1·4동 인하대역 1번 출구',
    urgency_badge: '정상 작동 · 충전선 포함',
    image_url: 'https://images.unsplash.com/photo-1525004277915-9e455d05ca5d?auto=format&fit=crop&w=800&q=80',
  },
];

export function resolveRealPhotoForListing(title: string, id?: string): string {
  const cleanTitle = title.replace(/\s*\(이웃\s*(?:새\s*등록|재등록\s*#\d+)\)\s*$/u, '').trim();
  const matchedLive = LIVE_FEED_POOL.find(
    (item) => item.title === cleanTitle || item.title === title,
  );
  if (matchedLive?.image_url) return matchedLive.image_url;

  const matchedFallback = FALLBACK_LISTINGS.find(
    (item) => item.title === cleanTitle || item.title === title || (id && item.id === id),
  );
  if (matchedFallback?.image_url) return matchedFallback.image_url;

  return `https://picsum.photos/seed/${encodeURIComponent(id || cleanTitle || 'boonrifit')}/600/600`;
}

export const WANTED_FEED_POOL: LiveFeedTemplate[] = [
  {
    title: '[구함] 자취방용 접이식 좌식 테이블 구해요',
    price_krw: 0,
    category: '구함',
    seller_name: '자취새내기',
    campus_zone: '용현1·4동 인하대 후문',
    urgency_badge: '무료나눔 희망 · 이번 주 내로',
    reward_condition: '무료나눔 희망',
    needed_by: '이번 주 내로',
    image_url: null,
  },
  {
    title: '[구함] 안 쓰는 C타입 고속 충전기나 멀티탭 구합니다',
    price_krw: 0,
    category: '구함',
    seller_name: '공대생이웃',
    campus_zone: '인하대 정문 앞 정류장',
    urgency_badge: '소액 구매 가능 · 오늘 바로 필요',
    reward_condition: '소액 구매 가능',
    needed_by: '오늘 바로 필요',
    image_url: null,
  },
  {
    title: '[구함] 작은 다육이 화분이나 분갈이용 흙 남으신 분 계실까요?',
    price_krw: 0,
    category: '구함',
    seller_name: '베란다정원',
    campus_zone: '용현동 SK뷰 105동 앞',
    urgency_badge: '무료나눔 희망 · 시간 상관없음',
    reward_condition: '무료나눔 희망',
    needed_by: '시간 상관없음',
    image_url: null,
  },
  {
    title: '[구함] 이사 박스(우체국 4~5호 크기) 3개 정도 구해요',
    price_krw: 0,
    category: '구함',
    seller_name: '용현이사준비',
    campus_zone: '용현동 힐스테이트 301동 앞',
    urgency_badge: '무료나눔 희망 · 이번 주말까지',
    reward_condition: '무료나눔 희망',
    needed_by: '이번 주말까지',
    image_url: null,
  },
  {
    title: '[구함] 아이 그림책이나 동화책 나눔 구합니다',
    price_krw: 0,
    category: '구함',
    seller_name: '두아이맘',
    campus_zone: '용현5동 행정복지센터 인근',
    urgency_badge: '소액 구매 가능 · 시간 상관없음',
    reward_condition: '소액 구매 가능',
    needed_by: '시간 상관없음',
    image_url: null,
  },
  {
    title: '[구함] 안 쓰시는 스텐 텀블러나 보온병 구해요',
    price_krw: 0,
    category: '구함',
    seller_name: '제로웨이스트초보',
    campus_zone: '용현시장 입구 거점',
    urgency_badge: '무료나눔 희망 · 이번 주 내로',
    reward_condition: '무료나눔 희망',
    needed_by: '이번 주 내로',
    image_url: null,
  },
  {
    title: '[구함] 옷장 정리용 옷걸이 10~20개 정도 구합니다',
    price_krw: 0,
    category: '구함',
    seller_name: '정리왕꿈나무',
    campus_zone: '용현2동 주민센터 앞',
    urgency_badge: '무료나눔 희망 · 오늘 저녁 가능',
    reward_condition: '무료나눔 희망',
    needed_by: '오늘 저녁 가능',
    image_url: null,
  },
  {
    title: '[구함] 원룸용 미니 스탠드 조명이나 무드등 구해요',
    price_krw: 0,
    category: '구함',
    seller_name: '감성자취러',
    campus_zone: '인하대역 2번 출구 인근',
    urgency_badge: '소액 구매 가능 · 이번 주 내로',
    reward_condition: '소액 구매 가능',
    needed_by: '이번 주 내로',
    image_url: null,
  },
];

export const SCAN_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;

export function getScanTimestamp(scan: Pick<ScanResult, 'scannedAt' | 'created_at'>): number {
  if (typeof scan.scannedAt === 'number' && Number.isFinite(scan.scannedAt) && scan.scannedAt > 0) {
    return scan.scannedAt;
  }
  const parsed = Date.parse(scan.created_at);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now();
}

export function pruneExpiredScanHistory(
  scans: ScanResult[],
  now: number = Date.now(),
): ScanResult[] {
  return scans
    .map((item) => {
      const ts = getScanTimestamp(item);
      return item.scannedAt === ts ? item : { ...item, scannedAt: ts };
    })
    .filter((item) => now - (item.scannedAt ?? now) < SCAN_RETENTION_MS);
}

export const INITIAL_SCAN_HISTORY: ScanResult[] = [
  {
    id: 'scan-1',
    imageUrl: VISUAL_ASSETS.pet_bottle,
    item_name: '라벨 부착 음료 페트병',
    material_type: '투명 페트병',
    materialCategory: '플라스틱류',
    subMaterialDetail: '투명 페트병 (무색 단일 PET · 전용 수거함)',
    isRecyclable: true,
    disposal_type: '투명 페트병 전용 수거함',
    confidence: 98.4,
    fine_warning: '내용물을 비우지 않거나 일반 플라스틱·일반쓰레기와 혼합 배출 시 과태료 10만 원이 부과될 수 있어요',
    ecoTip: '투명 페트병은 일반 플라스틱과 섞지 않고 라벨 제거·압착 후 전용 수거함에 배출하면 고품질 재생 원사로 재탄생해요.',
    steps: [
      '내용물을 깨끗이 비우고 물로 헹구기',
      '비닐 라벨을 떼어내어 비닐류로 분리하기',
      '찌그러뜨려 뚜껑을 닫고 투명 페트병 전용 수거함에 배출하기',
    ],
    reusable_suggestion: false,
    eco_weight_kg: 0.2,
    estimated_value_krw: 0,
    sharableSummary: '깨끗하게 배출 시 약 0.2kg 플라스틱 자원 순환 효과',
    created_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    scannedAt: Date.now() - 40 * 60 * 1000,
  },
  {
    id: 'scan-2',
    imageUrl: VISUAL_ASSETS.tumbler,
    item_name: '스텐 텀블러',
    material_type: '금속·캔·유리병류',
    materialCategory: '금속·캔·유리병류',
    subMaterialDetail: '스테인리스 금속류 (뚜껑 플라스틱 분리)',
    isRecyclable: true,
    disposal_type: '고철·금속류 분리배출 (또는 이웃 나눔)',
    confidence: 96.8,
    fine_warning: '실리콘·플라스틱 뚜껑을 분리하지 않고 고철에 넣으면 재활용 선별이 거부될 수 있어요',
    ecoTip: '내부 세척 후 상태가 깨끗하다면 버리지 말고 동네 마켓에서 이웃에게 무료나눔해 보세요.',
    steps: [
      '본체 스테인리스와 플라스틱 뚜껑을 분리하기',
      '뚜껑 내부 고무 패킹을 떼어내 일반쓰레기 배출',
      '깨끗한 상태라면 이웃에게 무료나눔 등록하기',
    ],
    reusable_suggestion: true,
    eco_weight_kg: 0.4,
    estimated_value_krw: 3000,
    sharableSummary: '깨끗한 상태 기준 약 3,000원 상당 동네 나눔·알뜰판매 가능',
    created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    scannedAt: Date.now() - 3 * 60 * 60 * 1000,
  },
  {
    id: 'scan-3',
    imageUrl: VISUAL_ASSETS.airfryer,
    item_name: '미니 에어프라이어',
    material_type: '소형 폐가전 전용 수거함',
    materialCategory: '음식물 쓰레기 및 일반쓰레기',
    subMaterialDetail: '소형 폐가전 (전용 수거함 · 정상 작동 시 나눔 추천)',
    isRecyclable: true,
    disposal_type: '소형 폐가전 전용 수거함',
    confidence: 97.2,
    fine_warning: '소형 가전을 종량제 봉투에 버리거나 스티커 없이 무단 배출 시 과태료 20만 원이 부과돼요',
    ecoTip: '정상 작동하는 소형가전은 동네 마켓 알뜰판매나 무료나눔 시 폐기물 3.1kg 이상을 절감할 수 있어요.',
    steps: [
      '내부 바스켓의 기름때와 음식물 잔여물 닦아내기',
      '전원 코드를 정리해 안전하게 묶기',
      '정상 작동한다면 무료나눔, 고장 시 소형가전 수거함 배출',
    ],
    reusable_suggestion: true,
    eco_weight_kg: 3.1,
    estimated_value_krw: 8000,
    sharableSummary: '정상 작동 시 약 8,000원 상당 동네 순환 거래 추천',
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    scannedAt: Date.now() - 24 * 60 * 60 * 1000,
  },
];

export const INITIAL_CHAT_THREADS: ChatThread[] = [
  {
    id: 'chat-1',
    listingId: '11111111-1111-4111-8111-111111111101',
    listingTitle: '이케아 원목 접이식 테이블',
    listingPriceKrw: 0,
    listingImageUrl: VISUAL_ASSETS.ikea_table,
    partnerName: '용현동이웃',
    partnerDistrict: '용현1·4동',
    partnerAvatar: getUserAvatar('용현동이웃'),
    status: 'active',
    unreadCount: 1,
    lastTimeText: '방금 전',
    messages: [], // Empty initially per requirement: partner never speaks first!
  },
  {
    id: 'chat-2',
    listingId: '11111111-1111-4111-8111-111111111103',
    listingTitle: '소형 미니 에어프라이어 2L',
    listingPriceKrw: 0,
    listingImageUrl: VISUAL_ASSETS.airfryer,
    partnerName: '에코리사이클러',
    partnerDistrict: '용현2동',
    partnerAvatar: getUserAvatar('에코리사이클러'),
    status: 'active',
    unreadCount: 0,
    lastTimeText: '2시간 전',
    messages: [
      {
        id: 'm-2-1',
        sender: 'me',
        text: '🚪 문고리 비대면 거래 원해요',
        timeText: '오후 4:10',
      },
      {
        id: 'm-2-2',
        sender: 'partner',
        text: '문고리 비대면 약속 카드가 확정되었어요! 도착하시면 말씀해 주세요 😊',
        timeText: '오후 4:12',
      },
    ],
  },
  {
    id: 'chat-3',
    listingId: '11111111-1111-4111-8111-111111111199',
    listingTitle: '대형 곰돌이 쿠션 깨끗한 상태',
    listingPriceKrw: 0,
    listingImageUrl: VISUAL_ASSETS.teddy,
    partnerName: '초록지킴이',
    partnerDistrict: '용현5동',
    partnerAvatar: getUserAvatar('초록지킴이'),
    status: 'completed',
    unreadCount: 0,
    lastTimeText: '어제',
    messages: [
      {
        id: 'm-3-1',
        sender: 'me',
        text: '👋 무료나눔 받고 싶어요',
        timeText: '어제 오후 7:05',
      },
      {
        id: 'm-3-2',
        sender: 'partner',
        text: '나눔 감사합니다! 덕분에 쓰레기 줄였어요 🌱',
        timeText: '어제 오후 7:30',
      },
    ],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    title: '오늘 밤은 투명페트병·재활용 배출일!',
    body: '20:00~24:00 사이에 라벨을 제거하고 압착해 배출해 주세요.',
    time: '15분 전',
    read: false,
    targetScreen: 'calendar',
  },
  {
    id: 'n-2',
    title: '용현동이웃님과의 나눔 대화 대기 중',
    body: '이케아 원목 접이식 테이블 채팅방에서 의향 칩을 눌러 대화를 시작해보세요.',
    time: '1시간 전',
    read: false,
    targetScreen: 'chat_list',
  },
  {
    id: 'n-3',
    title: '에코 포인트 +150P 적립 완료',
    body: '초록지킴이님과의 나눔 완료로 소나무 0.4그루 보호 효과를 달성했어요.',
    time: '어제',
    read: true,
    targetScreen: 'mypage',
  },
];

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  if (day === 1) return '어제';
  return `${day}일 전`;
}
