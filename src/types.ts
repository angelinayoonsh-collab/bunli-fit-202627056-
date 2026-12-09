export type ScreenId =
  | 'login'
  | 'signup'
  | 'location'
  | 'home'
  | 'camera'
  | 'disposal_detail'
  | 'market'
  | 'item_detail'
  | 'write_listing'
  | 'chat_list'
  | 'chat_room'
  | 'calendar'
  | 'map'
  | 'fines'
  | 'mypage'
  | 'favorites';

export type ListingCategory = '무료나눔' | '알뜰판매' | '구함';

export type HousingType = '아파트 · 오피스텔' | '빌라 · 단독 · 원룸';

export type MaterialCategory =
  | '소형폐가전'
  | '종이류'
  | '플라스틱류'
  | '비닐류'
  | '금속·캔·유리병류'
  | '의류·원단'
  | '대형폐기물'
  | '가구·대형폐기물'
  | '일반쓰레기(종량제봉투)'
  | '음식물 쓰레기 및 일반쓰레기';

// Exact PostgreSQL `listings` table schema
export interface Listing {
  id: string;
  title: string;
  price_krw: number;
  min_price_krw?: number;
  max_price_krw?: number;
  category: ListingCategory;
  seller_name: string;
  campus_zone: string;
  urgency_badge: string;
  image_url: string | null;
  created_at: string;
  isCompleted?: boolean;
  reward_condition?: string;
  needed_by?: string;
}

export interface UserProfile {
  nickname: string;
  email: string;
  district: string; // e.g., "인천광역시 남동구 논현동"
  gu: string;       // e.g., "남동구"
  dong: string;     // e.g., "논현동"
  lat: number;
  lon: number;
  radiusKm: number;
  housingType: HousingType;
  avatarUrl: string;
  points: number;
  aiScans: number;
  shareCount: number;
  savedKg: number;
  fineSavedManwon: number;
  circularTemp: number;
  pushReminder: boolean;
  ecoPayBalance?: number;
}

export interface ScanResult {
  id: string;
  imageUrl: string;
  item_name: string;
  visualObservation?: string;
  visualReason?: string;
  step1_identifiedObject?: string;
  step2_materialComposition?: string;
  step3_disposalCategory?: string;
  material_type?: string;
  materialCategory?: MaterialCategory;
  subMaterialDetail?: string;
  isRecyclable?: boolean;
  disposal_type: string;
  disposalGuide?: string;
  confidence: number;
  fine_warning: string;
  ecoTip?: string;
  steps: string[];
  reusable_suggestion: boolean;
  eco_weight_kg: number;
  estimated_value_krw?: number;
  sharableSummary?: string;
  created_at: string;
  scannedAt?: number;
}

export interface DoorPromiseData {
  dayLabel: string;
  timeText: string;
  locationText: string;
  passcode: string;
  lat: number;
  lon: number;
}

export interface PartnerReplyContext {
  text?: string;
  isQuickChip?: boolean;
  doorPromise?: DoorPromiseData;
  ecoPayAmount?: number;
  hasImage?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'partner' | 'system';
  text?: string;
  imageUrl?: string;
  doorPromise?: DoorPromiseData;
  ecoPayAmount?: number;
  timeText: string;
}

export interface ChatThread {
  id: string;
  roomKey?: string;
  listingId: string;
  listingTitle: string;
  listingPriceKrw: number;
  listingMinPriceKrw?: number;
  listingMaxPriceKrw?: number;
  listingImageUrl: string | null;
  sellerName?: string;
  listingCategory?: ListingCategory;
  listingCampusZone?: string;
  listingUrgencyBadge?: string;
  partnerName: string;
  partnerDistrict: string;
  partnerAvatar: string;
  status: 'active' | 'completed';
  unreadCount: number;
  lastTimeText: string;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  targetScreen?: ScreenId;
}

export interface RecyclingBin {
  id: string;
  name: string;
  types: Array<'폐건전지·형광등' | '소형가전' | '의류수거함' | '투명페트병'>;
  lat: number;
  lon: number;
  distanceMeters: number;
  walkMinutes: number;
  warningText: string;
}
