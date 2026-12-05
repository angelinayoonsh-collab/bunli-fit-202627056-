import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Bell, BellOff } from 'lucide-react';
import {
  ChatMessage,
  ChatThread,
  HousingType,
  Listing,
  ListingCategory,
  NotificationItem,
  PartnerReplyContext,
  ScanResult,
  ScreenId,
  UserProfile,
} from './types';
import {
  FALLBACK_LISTINGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SCAN_HISTORY,
  LIVE_FEED_POOL,
  LiveFeedTemplate,
  WANTED_FEED_POOL,
  pruneExpiredScanHistory,
  resolveRealPhotoForListing,
} from './data/seedData';
import { VISUAL_ASSETS } from './data/mockVisuals';
import { TopAppBar } from './components/TopAppBar';
import { BottomNav } from './components/BottomNav';
import { LoginScreen, SignupScreen, LocationSettingScreen } from './components/AuthScreens';
import { HomeScreen } from './components/HomeScreen';
import {
  LiveCameraScreen,
  DisposalDetailScreen,
  ImageAnalysisPayload,
  AnalysisProgressOverlay,
  HumanSubjectBlockedModal,
  VisionFallbackSearchModal,
} from './components/CameraAndDetailScreens';
import {
  extractBase64Data,
  normalizeImageInputToJpeg256,
  readFileAsDataUrlPayload,
} from './utils/imageVision';
import { loadBeopjeongdongEntries } from './utils/beopjeongdong';
import { getUserAvatar } from './utils/userAvatars';
import {
  TownMarketScreen,
  ItemDetailScreen,
  WriteListingScreen,
  FavoritesScreen,
} from './components/MarketScreens';
import { ChatListScreen, ChatRoomScreen } from './components/ChatScreens';
import { CalendarScreen, MapScreen, FinesScreen } from './components/ScheduleMapFineScreens';
import { MyPageScreen } from './components/MyPageScreen';

const SUPABASE_URL = 'https://hdjbeylqhjhtnqfgxeqk.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const STORAGE_KEYS = {
  profile: 'boonrifit_profile_v2',
  listings: 'boonrifit_listings_v2',
  favorites: 'boonrifit_favorites_v2',
  completedListings: 'boonrifit_completed_listings_v2',
  chats: 'boonrifit_chats_v2',
  scans: 'boonrifit_scans_v2',
  loggedIn: 'boonrifit_logged_in_v2',
  newListingAlert: 'boonrifit_new_listing_alert_v2',
};

const DEFAULT_PROFILE: UserProfile = {
  nickname: '지구는내가지킨다',
  email: 'eco@boonrifit.kr',
  district: '인천 미추홀구 용현동',
  gu: '미추홀구',
  dong: '용현동',
  lat: 37.4508,
  lon: 126.6572,
  radiusKm: 2,
  housingType: '아파트 · 오피스텔',
  avatarUrl: VISUAL_ASSETS.avatar_tree,
  points: 1450,
  aiScans: 18,
  shareCount: 7,
  savedKg: 14.2,
  fineSavedManwon: 20,
  circularTemp: 38.5,
  pushReminder: true,
  ecoPayBalance: 50000,
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const LEGACY_SEED_CHAT_IDS = new Set(['chat-1', 'chat-2', 'chat-3']);

function buildChatRoomKey(listingId: string, partnerName: string): string {
  return `${listingId}_${partnerName.trim()}`;
}

function deduplicateChatThreads(threads: ChatThread[]): ChatThread[] {
  const map = new Map<string, ChatThread>();
  for (const thread of threads) {
    if (!thread || !thread.listingId || !thread.partnerName) continue;
    const roomKey = thread.roomKey || buildChatRoomKey(thread.listingId, thread.partnerName);
    const existing = map.get(roomKey);
    if (!existing) {
      map.set(roomKey, { ...thread, roomKey });
    } else if ((thread.messages?.length ?? 0) > (existing.messages?.length ?? 0)) {
      map.set(roomKey, { ...thread, roomKey });
    }
  }
  return Array.from(map.values());
}

function generatePartnerReply(
  ctx: PartnerReplyContext,
  partnerName: string,
  priceKrw: number,
  options?: { isGiver?: boolean; isFirstPartnerReply?: boolean; isPaidSale?: boolean },
): string {
  const isGiver = Boolean(options?.isGiver);
  const isFirstPartnerReply = Boolean(options?.isFirstPartnerReply);
  const isPaidSale = Boolean(options?.isPaidSale) || priceKrw > 0;
  const userText = ctx.text || '';
  const priceLabel = priceKrw > 0 ? `${priceKrw.toLocaleString()}원` : '유료';

  // Case B: 내가 타인의 '구함' 게시글에 나눠주려고 채팅을 건 경우 (상대방 = 받는 사람/요청자)
  if (isGiver) {
    if (ctx.doorPromise) {
      const { dayLabel, timeText, locationText } = ctx.doorPromise;
      const time = `${dayLabel} ${timeText}`.trim();
      const cleanAddress = locationText.replace(/\s*문\s*앞$/, '').trim() || locationText;
      return `확인했습니다! 알려주신 ${time}에 ${cleanAddress} 문 앞 문고리에서 조용히 잘 수령해 갈게요. 정말 감사합니다 🙏`;
    }
    if (
      ctx.ecoPayAmount !== undefined ||
      /거래\s*완료|수령\s*완료|나눔\s*완료|잘\s*쓰세요/.test(userText)
    ) {
      return '감사합니다! 나눔해주신 물건 소중히 잘 쓰겠습니다 🌱';
    }
    if (ctx.hasImage) {
      return '사진 확인했습니다! 말씀해주신 일정에 맞춰서 방문할게요. 도착하면 메시지 남기겠습니다 😊';
    }
    if (
      isFirstPartnerReply ||
      /요청하신\s*물건|가지고\s*있어요|나눠드릴/.test(userText)
    ) {
      return '와 정말요?! 마침 꼭 필요했는데 나눠주신다니 너무 감사해요! 편하신 시간이나 문고리 위치 알려주시면 제가 맞춰서 가지러 갈게요 😊';
    }
    return '네, 알겠습니다! 말씀해주신 일정에 맞춰서 방문할게요. 도착하면 메시지 남기겠습니다 😊';
  }

  // Case A: 일반 나눔·판매글에 내가 채팅을 건 경우 (상대방 = 주는 사람/나눔·판매자)
  if (ctx.doorPromise) {
    const { dayLabel, timeText, locationText } = ctx.doorPromise;
    return `확인했습니다! 말씀해주신 ${dayLabel} ${timeText}에 ${locationText} 문고리에 안전하게 걸어둘게요. 도착하시면 편하게 말씀해 주세요 😊`;
  }
  if (ctx.ecoPayAmount !== undefined) {
    return '송금 확인했습니다! 약속된 시간에 맞춰 문고리에 잘 걸어둘게요 😊';
  }
  if (ctx.hasImage) {
    return '사진 확인했습니다! 깔끔하네요. 편하신 거래 시간 알려주세요 😊';
  }

  // 유료 판매글 전용 맥락 분기 (무료나눔/공짜 요청 시 가격 안내 및 정중한 거절)
  if (isPaidSale) {
    if (/무료|나눔|공짜|그냥\s*주시면/.test(userText)) {
      return `앗, 이 글은 무료나눔이 아니라 ${priceLabel} 알뜰판매 상품이에요 😅 제시된 금액(${priceLabel})으로 구매 원하시면 편하신 거래 시간 알려주세요!`;
    }
    if (userText.includes('에코페이') || userText.includes('문고리')) {
      return `좋아요! 하단 + 버튼에서 [에코페이 송금]과 [문고리 약속] 카드를 보내주시면 ${priceKrw > 0 ? `${priceKrw.toLocaleString()}원 ` : ''}거래 시간 맞춰둘게요 🚪`;
    }
    if (userText.includes('알뜰구매')) {
      return `네, 안녕하세요! 😊 ${priceKrw > 0 ? `${priceKrw.toLocaleString()}원에` : '제시된 가격에'} 거래 가능해요. 하단 + 버튼에서 에코페이 송금과 문고리 비대면 약속 잡아주시면 맞춰드릴게요!`;
    }
    if (userText.includes('상태가 어떤지')) {
      return `상태 아주 깨끗하고 정상 작동해요! 😊 ${priceKrw > 0 ? `${priceKrw.toLocaleString()}원 ` : ''}알뜰판매 상품이라 보시고 만족하실 거예요. 궁금하신 점 더 있으시면 말씀해 주세요!`;
    }
    return `${partnerName}입니다! ${priceKrw > 0 ? `${priceKrw.toLocaleString()}원 ` : ''}알뜰판매 상품 확인했어요. 구매 원하시면 편하신 수령 시간이나 문고리 위치를 알려주세요 😊`;
  }

  // 무료나눔글 전용 응답
  if (userText.includes('무료나눔')) {
    return '네! 안녕하세요 😊 오늘 저녁 7시 이후로 편하신 시간에 가능해요. 문고리 비대면 약속 잡아드릴까요?';
  }
  if (userText.includes('상태가 어떤지')) {
    return '상태 깨끗하게 잘 보관해 두었어요! 😊 바로 나눔 가능하니 편하신 수령 시간 알려주세요.';
  }
  if (userText.includes('문고리')) {
    return '좋아요! 하단 + 버튼에서 [문고리 약속] 카드를 보내주시면 공동현관 정보랑 시간 맞춰둘게요 🚪';
  }
  return `${partnerName}입니다! 메시지 확인했어요. 원하시는 수령 시간이나 문고리 위치를 알려주시면 바로 맞춰드릴게요 😊`;
}

function isDeterministicTradeContext(ctx: PartnerReplyContext, isPaidSale = false): boolean {
  if (ctx.doorPromise || ctx.ecoPayAmount !== undefined || ctx.hasImage || ctx.isQuickChip) {
    return true;
  }
  const text = (ctx.text || '').trim();
  if (!text) return true;
  if (isPaidSale && /무료|나눔|공짜|그냥\s*주시면/.test(text)) {
    return true;
  }
  return /거래\s*완료|수령\s*완료|나눔\s*완료|잘\s*쓰세요|요청하신\s*물건|가지고\s*있어요|나눠드릴/.test(
    text,
  );
}

function generateFreeTalkFallback(
  userText: string,
  partnerName: string,
  listingTitle: string,
  district: string,
  isGiver: boolean,
  priceKrw = 0,
  isPaidSale = false,
): string {
  const text = userText.trim();
  if (/계좌번호|비밀번호|주민번호|카드번호|씨발|병신|개새|섹스|야동|마약|대마/.test(text)) {
    return '어머, 그런 내용이나 민감한 개인정보 이야기는 채팅에서 어렵겠어요 😅 대신 우리 동네 거래 이야기로 편하게 얘기 나눠요!';
  }
  if (!isGiver && isPaidSale && /무료|나눔|공짜|그냥\s*주시면/.test(text)) {
    const priceLabel = priceKrw > 0 ? `${priceKrw.toLocaleString()}원` : '유료';
    return `앗, 이 글은 무료나눔이 아니라 ${priceLabel} 알뜰판매 상품이에요 😅 제시된 금액(${priceLabel})으로 구매 원하시면 편하신 거래 시간 알려주세요!`;
  }
  if (/뭐\s*하|뭐\s*해|안녕|반가|잘\s*지내|하이|hello/i.test(text)) {
    return '방금 집에서 잠깐 쉬면서 여유 보내고 있었어요! 😊 오늘 하루도 바쁘셨나요?';
  }
  if (/날씨|비|눈|추워|춥|더워|덥|맑|미세먼지|바람/.test(text)) {
    return '그러게요! 오늘 날씨가 참 체감되네요 🌤️ 외출하실 때 컨디션 잘 챙기시길 바라요!';
  }
  if (/맛집|밥|저녁|점심|아침|커피|카페|배고|음식|추천/.test(text)) {
    return `오 저도 동네 맛있는 곳 찾아다니는 거 좋아해요! 😊 ${district} 쪽에 조용하고 분위기 좋은 카페랑 식당이 꽤 있더라고요.`;
  }
  if (/사용감|상태|깨끗|하자|크기|사이즈|작동|얼마|사진|궁금/.test(text)) {
    if (isGiver) {
      return `신경 써서 챙겨주셔서 감사해요! '${listingTitle}' 관련해서 편하실 때 말씀해 주시면 맞춰갈게요 😊`;
    }
    if (isPaidSale && priceKrw > 0) {
      return `네! '${listingTitle}'(${priceKrw.toLocaleString()}원 알뜰판매) 깔끔하게 보관해 둔 상태라 쓰시기 괜찮으실 거예요 😊 궁금하신 점 더 편하게 물어보세요!`;
    }
    return `네! '${listingTitle}' 깔끔하게 보관해 둔 상태라 쓰시기 괜찮으실 거예요 😊 궁금하신 점 더 편하게 물어보세요!`;
  }
  if (/고마|감사|ㅋㅋ|ㅎㅎ|좋아|최고|굿/.test(text)) {
    return '아니에요, 저야말로 좋은 동네 이웃분 만나서 기분 좋네요 🌱 오늘도 좋은 하루 보내세요!';
  }
  return `${partnerName}입니다! 말씀해 주셔서 감사해요 😊 편하게 이야기 나누시고, '${listingTitle}' 관련해서 궁금한 점 있으시면 언제든 말씀 주세요!`;
}

function preventDuplicateImages(
  pool: LiveFeedTemplate[],
  currentListings: Listing[],
  cursorRef: React.MutableRefObject<number>,
): {
  template: LiveFeedTemplate;
  resolvedImageUrl: string;
  cycleSuffix: string;
  cycleBadge?: string;
} {
  const CYCLE_BADGES = [
    '방금 올라온 이웃 나눔',
    '문고리 비대면 가능',
    'AI 판독 완료',
    '상태 최상 · 세척 완료',
  ];
  const usedImageUrls = new Set(
    currentListings
      .map((l) => l.image_url?.trim())
      .filter((u): u is string => Boolean(u)),
  );
  const existingTitles = new Set(currentListings.map((l) => l.title));

  // 1. Prefer an unposted item whose image_url is not yet in usedImageUrls
  const freshIdx = pool.findIndex(
    (item) =>
      !existingTitles.has(item.title) &&
      (!item.image_url || !usedImageUrls.has(item.image_url)),
  );
  if (freshIdx !== -1) {
    cursorRef.current = (freshIdx + 1) % pool.length;
    return {
      template: pool[freshIdx],
      resolvedImageUrl:
        pool[freshIdx].image_url || resolveRealPhotoForListing(pool[freshIdx].title),
      cycleSuffix: '',
    };
  }

  // 2. Skip any pool item whose image_url is already used; select next unused image
  const unusedImageIdx = pool.findIndex(
    (item) => item.image_url && !usedImageUrls.has(item.image_url),
  );
  if (unusedImageIdx !== -1) {
    const round = Math.floor(cursorRef.current / pool.length) + 1;
    cursorRef.current = (unusedImageIdx + 1) % pool.length;
    return {
      template: pool[unusedImageIdx],
      resolvedImageUrl: pool[unusedImageIdx].image_url!,
      cycleSuffix: ' (이웃 새 등록)',
      cycleBadge: CYCLE_BADGES[(unusedImageIdx + round) % CYCLE_BADGES.length],
    };
  }

  // 3. All 15 real photos are already active -> reuse the item's matched real photo URL (never 2D SVG)
  const idx = cursorRef.current % pool.length;
  const round = Math.floor(cursorRef.current / pool.length) + 1;
  cursorRef.current += 1;
  const template = pool[idx];
  return {
    template,
    resolvedImageUrl: template.image_url || resolveRealPhotoForListing(template.title),
    cycleSuffix: round > 1 ? ` (이웃 재등록 #${round})` : ' (이웃 새 등록)',
    cycleBadge: CYCLE_BADGES[(idx + round) % CYCLE_BADGES.length],
  };
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>(() => {
    const isLogged = loadStored<boolean>(STORAGE_KEYS.loggedIn, false);
    return isLogged ? 'home' : 'login';
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    const stored = loadStored<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
    return {
      ...DEFAULT_PROFILE,
      ...stored,
      avatarUrl: stored.avatarUrl || VISUAL_ASSETS.avatar_tree,
      circularTemp:
        typeof stored.circularTemp === 'number'
          ? stored.circularTemp
          : DEFAULT_PROFILE.circularTemp,
      ecoPayBalance:
        typeof stored.ecoPayBalance === 'number'
          ? stored.ecoPayBalance
          : DEFAULT_PROFILE.ecoPayBalance,
    };
  });
  const [completedListingIds, setCompletedListingIds] = useState<string[]>(() => {
    const raw = loadStored<unknown>(STORAGE_KEYS.completedListings, []);
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  });
  const [listings, setListings] = useState<Listing[]>(() => {
    const stored = loadStored<Listing[]>(STORAGE_KEYS.listings, FALLBACK_LISTINGS);
    const wantedSeedTitles = new Set([
      FALLBACK_LISTINGS[7].title,
      ...WANTED_FEED_POOL.map((w) => w.title),
    ]);
    return stored.map((l) => {
      const normalizedCategory: ListingCategory =
        (l.category as string) === '나눔요청' ? '구함' : l.category;
      const shouldClearLegacyWantedPhoto =
        normalizedCategory === '구함' &&
        (l.id === FALLBACK_LISTINGS[7].id || wantedSeedTitles.has(l.title)) &&
        l.image_url &&
        !l.image_url.startsWith('data:');
      const rawUrl = l.image_url?.trim() || '';
      const needsRealPhotoMigration =
        normalizedCategory !== '구함' &&
        (!rawUrl ||
          rawUrl.startsWith('data:image/svg+xml') ||
          rawUrl.includes('plus.unsplash.com'));
      const resolvedUrl = shouldClearLegacyWantedPhoto
        ? null
        : needsRealPhotoMigration
          ? resolveRealPhotoForListing(l.title, l.id)
          : l.image_url;
      return {
        ...l,
        category: normalizedCategory,
        image_url: resolvedUrl,
        isCompleted: false,
      };
    });
  });
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadStored<string[]>(STORAGE_KEYS.favorites, [
      FALLBACK_LISTINGS[4].id,
      FALLBACK_LISTINGS[5].id,
      FALLBACK_LISTINGS[1].id,
      FALLBACK_LISTINGS[6].id,
    ]),
  );
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() => {
    const stored = loadStored<ChatThread[]>(STORAGE_KEYS.chats, []);
    if (!Array.isArray(stored)) return [];
    const normalized = stored
      .filter((t) => t && !LEGACY_SEED_CHAT_IDS.has(t.id) && (t.messages?.length ?? 0) > 0)
      .map((t) => {
        const normalizedCategory: ListingCategory | undefined =
          (t.listingCategory as string) === '나눔요청' ? '구함' : t.listingCategory;
        const base =
          normalizedCategory !== t.listingCategory
            ? { ...t, listingCategory: normalizedCategory }
            : t;
        const rawThreadImg = base.listingImageUrl?.trim() || '';
        const fixedThreadImg =
          base.listingCategory !== '구함' &&
          (rawThreadImg.startsWith('data:image/svg+xml') ||
            rawThreadImg.includes('plus.unsplash.com'))
            ? resolveRealPhotoForListing(base.listingTitle, base.listingId)
            : base.listingImageUrl;
        const roomKey = base.roomKey || buildChatRoomKey(base.listingId, base.partnerName);
        return {
          ...base,
          roomKey,
          listingImageUrl: fixedThreadImg,
          partnerAvatar: getUserAvatar(base.partnerName),
        };
      });
    return deduplicateChatThreads(normalized);
  });
  const [scanHistory, setScanHistory] = useState<ScanResult[]>(() =>
    pruneExpiredScanHistory(
      loadStored<ScanResult[]>(STORAGE_KEYS.scans, INITIAL_SCAN_HISTORY),
    ),
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const [selectedListingId, setSelectedListingId] = useState<string>(FALLBACK_LISTINGS[0].id);
  const [detailFallbackListing, setDetailFallbackListing] = useState<Listing | null>(null);
  const [detailBackTarget, setDetailBackTarget] = useState<{
    screen: ScreenId;
    chatThreadId?: string;
  } | null>(null);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [activeChatThreadId, setActiveChatThreadId] = useState<string>('');
  const [draftChatThread, setDraftChatThread] = useState<ChatThread | null>(null);
  const chatThreadsRef = useRef<ChatThread[]>(chatThreads);
  const draftChatThreadRef = useRef<ChatThread | null>(draftChatThread);
  const [typingThreadIds, setTypingThreadIds] = useState<Record<string, boolean>>({});
  const [openDoorOnChatEnter, setOpenDoorOnChatEnter] = useState(false);
  const [activeScanResult, setActiveScanResult] = useState<ScanResult>(INITIAL_SCAN_HISTORY[0]);
  const [scanBackTarget, setScanBackTarget] = useState<'home' | 'mypage'>('home');
  const [writePrefill, setWritePrefill] = useState<{
    title?: string;
    imageUrl?: string;
    category?: ListingCategory;
  }>({});
  const [isAnalyzingAlbum, setIsAnalyzingAlbum] = useState(false);
  const [awardedQuizIds, setAwardedQuizIds] = useState<string[]>([]);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [newPostBadge, setNewPostBadge] = useState<{ text: string; fading: boolean } | null>(null);
  const [isNewListingAlertEnabled, setIsNewListingAlertEnabled] = useState<boolean>(() => {
    const stored = loadStored<unknown>(STORAGE_KEYS.newListingAlert, true);
    return typeof stored === 'boolean' ? stored : true;
  });
  const [locationReturnScreen, setLocationReturnScreen] = useState<ScreenId>('home');
  const [visionError, setVisionError] = useState<string | null>(null);
  const [humanSubjectBlocked, setHumanSubjectBlocked] = useState<{
    previewUrl: string;
    reason?: string;
  } | null>(null);
  const [visionFallbackData, setVisionFallbackData] = useState<{
    previewUrl: string;
    failureHint?: string;
  } | null>(null);
  const [analysisOverlay, setAnalysisOverlay] = useState<{
    previewUrl: string;
    startedAt: number;
  } | null>(null);
  const analysisAbortRef = useRef<AbortController | null>(null);
  const analysisCancelledRef = useRef<boolean>(false);
  const analysisObjectUrlRef = useRef<string | null>(null);

  const cleanupAnalysisOverlay = useCallback(() => {
    if (analysisObjectUrlRef.current) {
      URL.revokeObjectURL(analysisObjectUrlRef.current);
      analysisObjectUrlRef.current = null;
    }
    setAnalysisOverlay(null);
  }, []);

  const handleCancelAnalysis = useCallback(() => {
    analysisCancelledRef.current = true;
    analysisAbortRef.current?.abort();
    analysisAbortRef.current = null;
    cleanupAnalysisOverlay();
    setIsAnalyzingAlbum(false);
    setVisionError(null);
  }, [cleanupAnalysisOverlay]);

  const navigateToScreen = useCallback(
    (nextScreen: ScreenId) => {
      if (nextScreen === 'location' && screen !== 'location') {
        setLocationReturnScreen(screen === 'signup' ? 'home' : screen);
      }
      setScreen(nextScreen);
    },
    [screen],
  );

  const isSelfChatThread = useCallback((t: ChatThread, nickname: string) => {
    return t.partnerName === nickname || t.partnerName === '지구는내가지킨다';
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 2600);
  }, []);

  // Persist reactive states in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.listings, JSON.stringify(listings));
    } catch {
      // Ignore
    }
  }, [listings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {
      // Ignore
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.completedListings, JSON.stringify(completedListingIds));
    } catch {
      // Ignore
    }
  }, [completedListingIds]);

  useEffect(() => {
    chatThreadsRef.current = chatThreads;
    try {
      localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(chatThreads));
    } catch {
      // Ignore
    }
  }, [chatThreads]);

  useEffect(() => {
    draftChatThreadRef.current = draftChatThread;
  }, [draftChatThread]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.scans, JSON.stringify(scanHistory));
    } catch {
      // Ignore
    }
  }, [scanHistory]);

  const handlePruneExpiredScans = useCallback(() => {
    setScanHistory((prev) => {
      const pruned = pruneExpiredScanHistory(prev);
      return pruned.length === prev.length &&
        pruned.every((item, idx) => item === prev[idx])
        ? prev
        : pruned;
    });
  }, []);

  const handleDeleteScan = useCallback(
    (scanId: string) => {
      setScanHistory((prev) => {
        const next = prev.filter((item) => item.id !== scanId);
        try {
          localStorage.setItem(STORAGE_KEYS.scans, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
      showToast('스캔 기록이 삭제되었습니다.');
    },
    [showToast],
  );

  // Automatically filter out expired (>72h) scan logs whenever entering MyPage
  useEffect(() => {
    if (screen === 'mypage') {
      handlePruneExpiredScans();
    }
  }, [screen, handlePruneExpiredScans]);

  // Preload nationwide legal-dong CSV on app startup
  useEffect(() => {
    void loadBeopjeongdongEntries();
  }, []);

  // Purge any previously created self-chat threads and deduplicate by roomKey
  useEffect(() => {
    setChatThreads((prev) => {
      const filtered = deduplicateChatThreads(
        prev.filter((t) => !isSelfChatThread(t, profile.nickname)),
      );
      return filtered.length === prev.length &&
        filtered.every((item, idx) => item.id === prev[idx]?.id)
        ? prev
        : filtered;
    });
  }, [profile.nickname, isSelfChatThread]);

  const listingsRef = useRef(listings);
  const nicknameRef = useRef(profile.nickname);
  const screenRef = useRef(screen);
  const isNewListingAlertEnabledRef = useRef(isNewListingAlertEnabled);
  const liveFeedCursorRef = useRef(0);
  const hasFetchedInitialRef = useRef(false);
  const badgeFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const badgeClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    listingsRef.current = listings;
  }, [listings]);

  useEffect(() => {
    nicknameRef.current = profile.nickname;
  }, [profile.nickname]);

  useEffect(() => {
    isNewListingAlertEnabledRef.current = isNewListingAlertEnabled;
    try {
      localStorage.setItem(STORAGE_KEYS.newListingAlert, JSON.stringify(isNewListingAlertEnabled));
    } catch {
      // Ignore
    }
    if (!isNewListingAlertEnabled) {
      if (badgeFadeTimerRef.current) clearTimeout(badgeFadeTimerRef.current);
      if (badgeClearTimerRef.current) clearTimeout(badgeClearTimerRef.current);
      setNewPostBadge(null);
    }
  }, [isNewListingAlertEnabled]);

  useEffect(() => {
    screenRef.current = screen;
    if (screen !== 'home') {
      if (badgeFadeTimerRef.current) clearTimeout(badgeFadeTimerRef.current);
      if (badgeClearTimerRef.current) clearTimeout(badgeClearTimerRef.current);
      setNewPostBadge(null);
    }
  }, [screen]);

  useEffect(() => {
    return () => {
      if (badgeFadeTimerRef.current) clearTimeout(badgeFadeTimerRef.current);
      if (badgeClearTimerRef.current) clearTimeout(badgeClearTimerRef.current);
    };
  }, []);

  const showNewPostBadge = useCallback(
    (sellerName: string, kind: 'share' | 'wanted' = 'share') => {
      if (!isNewListingAlertEnabledRef.current) return;
      if (screenRef.current !== 'home') return;
      if (!sellerName || sellerName === nicknameRef.current) return;
      if (badgeFadeTimerRef.current) clearTimeout(badgeFadeTimerRef.current);
      if (badgeClearTimerRef.current) clearTimeout(badgeClearTimerRef.current);

      const suffix = kind === 'wanted' ? '의 새 구함글' : '의 새 나눔글';
      setNewPostBadge({ text: `${sellerName}${suffix}`, fading: false });
      badgeFadeTimerRef.current = setTimeout(() => {
        setNewPostBadge((prev) => (prev ? { ...prev, fading: true } : null));
        badgeClearTimerRef.current = setTimeout(() => {
          setNewPostBadge(null);
        }, 200);
      }, 1000);
    },
    [],
  );

  const toggleNewListingAlert = useCallback(() => {
    setIsNewListingAlertEnabled((prev) => {
      const next = !prev;
      isNewListingAlertEnabledRef.current = next;
      return next;
    });
  }, []);

  // Real-time SELECT from Supabase `listings` table ordered by created_at DESC
  const fetchListingsFromSupabase = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('id, title, price_krw, category, seller_name, campus_zone, urgency_badge, image_url, created_at')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        const incoming = (data as Listing[]).map((item) => {
          const normalizedCategory: ListingCategory =
            (item.category as string) === '나눔요청' ? '구함' : item.category;
          const rawUrl = item.image_url?.trim() || '';
          const needsRealPhoto =
            normalizedCategory !== '구함' &&
            (!rawUrl ||
              rawUrl.startsWith('data:image/svg+xml') ||
              rawUrl.includes('plus.unsplash.com'));
          return {
            ...item,
            category: normalizedCategory,
            image_url: needsRealPhoto
              ? resolveRealPhotoForListing(item.title, item.id)
              : item.image_url,
            isCompleted: false,
          };
        });
        if (hasFetchedInitialRef.current && isNewListingAlertEnabledRef.current) {
          const prevIds = new Set(listingsRef.current.map((l) => l.id));
          const newestNeighbor = incoming.find(
            (item) =>
              !prevIds.has(item.id) &&
              item.seller_name !== nicknameRef.current &&
              (item.category === '무료나눔' ||
                item.category === '알뜰판매' ||
                item.category === '구함'),
          );
          if (newestNeighbor) {
            showNewPostBadge(
              newestNeighbor.seller_name,
              newestNeighbor.category === '구함' ? 'wanted' : 'share',
            );
          }
        }
        hasFetchedInitialRef.current = true;
        setListings(incoming);
      }
    } catch {
      // Seamless fallback to local persisted listings
    }
  }, [showNewPostBadge]);

  useEffect(() => {
    fetchListingsFromSupabase();
  }, [fetchListingsFromSupabase]);

  // Refresh feed when entering Home or Town Market
  useEffect(() => {
    if (screen === 'home' || screen === 'market') {
      fetchListingsFromSupabase();
    }
  }, [screen, fetchListingsFromSupabase]);

  // Real-time 60s Live Community Feed Simulator (with duplicate-image prevention)

  useEffect(() => {
    const timer = setInterval(() => {
      const { template, resolvedImageUrl, cycleSuffix, cycleBadge } = preventDuplicateImages(
        LIVE_FEED_POOL,
        listingsRef.current,
        liveFeedCursorRef,
      );

      const safeSellerName =
        template.seller_name === nicknameRef.current ? '용현동주민' : template.seller_name;
      const newId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const nowIso = new Date().toISOString();

      const dbRow = {
        id: newId,
        title: `${template.title}${cycleSuffix}`,
        price_krw: template.price_krw,
        category: template.category,
        seller_name: safeSellerName,
        campus_zone: template.campus_zone,
        urgency_badge: cycleBadge ?? template.urgency_badge,
        image_url: resolvedImageUrl,
        created_at: nowIso,
      };

      const newListing: Listing = { ...dbRow, isCompleted: false };
      setListings((prev) => [newListing, ...prev]);

      if (isNewListingAlertEnabledRef.current) {
        if (newListing.category === '무료나눔' || newListing.category === '알뜰판매') {
          showNewPostBadge(newListing.seller_name, 'share');
        }

        setNotifications((prev) => [
          {
            id: `n-live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: '[새 동네 나눔] 이웃이 방금 새로운 순환 물품을 등록했어요!',
            body: `${safeSellerName}님이 '${dbRow.title}' (${
              dbRow.price_krw === 0 ? '무료나눔' : `${dbRow.price_krw.toLocaleString()}원`
            }) 글을 올렸어요.`,
            time: '방금 전',
            read: false,
            targetScreen: 'market',
          },
          ...prev,
        ]);
      }

      void (async () => {
        try {
          await supabase.from('listings').insert([dbRow]);
        } catch {
          // Local state already updated cleanly for seamless live feed
        }
      })();
    }, 60000);

    return () => clearInterval(timer);
  }, [showNewPostBadge]);

  // Real-time 120s (2-minute) Random Neighbor Wanted-Post Auto-Generator
  useEffect(() => {
    const timer = setInterval(() => {
      const existingTitles = new Set(listingsRef.current.map((l) => l.title));
      const latestTitle = listingsRef.current[0]?.title;
      const unpostedPool = WANTED_FEED_POOL.filter((item) => !existingTitles.has(item.title));
      const candidatePool =
        unpostedPool.length > 0
          ? unpostedPool
          : WANTED_FEED_POOL.filter((item) => item.title !== latestTitle);
      const chosenPool = candidatePool.length > 0 ? candidatePool : WANTED_FEED_POOL;
      const template = chosenPool[Math.floor(Math.random() * chosenPool.length)];

      const safeSellerName =
        template.seller_name === nicknameRef.current ? '용현동새내기' : template.seller_name;
      const newId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const nowIso = new Date().toISOString();

      const dbRow = {
        id: newId,
        title: template.title,
        price_krw: 0,
        category: '구함' as ListingCategory,
        seller_name: safeSellerName,
        campus_zone: template.campus_zone,
        urgency_badge: template.urgency_badge,
        image_url: null,
        created_at: nowIso,
      };

      const newListing: Listing = {
        ...dbRow,
        reward_condition: template.reward_condition,
        needed_by: template.needed_by,
        isCompleted: false,
      };

      setListings((prev) => [newListing, ...prev]);

      if (isNewListingAlertEnabledRef.current) {
        showNewPostBadge(newListing.seller_name, 'wanted');

        setNotifications((prev) => [
          {
            id: `n-wanted-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `[새 구함 요청] ${safeSellerName}님이 '${dbRow.title}' 글을 올렸어요.`,
            body: `${dbRow.campus_zone} · ${dbRow.urgency_badge}`,
            time: '방금 전',
            read: false,
            targetScreen: 'market',
          },
          ...prev,
        ]);
      }

      void (async () => {
        try {
          await supabase.from('listings').insert([dbRow]);
        } catch {
          // Local state already updated cleanly for seamless live feed
        }
      })();
    }, 120000);

    return () => clearInterval(timer);
  }, [showNewPostBadge]);

  const handleHomeRefresh = useCallback(async () => {
    await fetchListingsFromSupabase();
  }, [fetchListingsFromSupabase]);

  const handleMarketRefresh = useCallback(async () => {
    await fetchListingsFromSupabase();
    showToast('우리 동네 최신글을 불러왔어요!');
  }, [fetchListingsFromSupabase, showToast]);

  const handleQuizCorrect = useCallback(
    (quizId: string): boolean => {
      if (awardedQuizIds.includes(quizId)) return false;
      setAwardedQuizIds((prev) => [...prev, quizId]);
      setProfile((prev) => ({
        ...prev,
        points: prev.points + 10,
        circularTemp: Math.min(99.9, Number(((prev.circularTemp ?? 38.5) + 0.1).toFixed(1))),
      }));
      return true;
    },
    [awardedQuizIds],
  );

  // Real-time INSERT into Supabase `listings` table
  const handleCreateListing = async (payload: {
    title: string;
    price_krw: number;
    category: ListingCategory;
    campus_zone: string;
    urgency_badge: string;
    image_url: string | null;
    reward_condition?: string;
    needed_by?: string;
  }) => {
    const newId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const dbRow = {
      id: newId,
      title: payload.title,
      price_krw: payload.price_krw,
      category: payload.category,
      seller_name: profile.nickname,
      campus_zone: payload.campus_zone,
      urgency_badge: payload.urgency_badge,
      image_url: payload.image_url,
      created_at: new Date().toISOString(),
    };
    const row: Listing = {
      ...dbRow,
      reward_condition: payload.reward_condition,
      needed_by: payload.needed_by,
      isCompleted: false,
    };

    try {
      const { data, error } = await supabase
        .from('listings')
        .insert([dbRow])
        .select('id, title, price_krw, category, seller_name, campus_zone, urgency_badge, image_url, created_at')
        .single();

      if (!error && data) {
        setListings((prev) => [
          {
            ...(data as Listing),
            reward_condition: payload.reward_condition,
            needed_by: payload.needed_by,
            isCompleted: false,
          },
          ...prev,
        ]);
      } else {
        setListings((prev) => [row, ...prev]);
      }
    } catch {
      setListings((prev) => [row, ...prev]);
    }

    setWritePrefill({});
    showToast(
      payload.category === '구함'
        ? '동네 순환 마켓에 구함글이 등록되었어요!'
        : '동네 순환 마켓에 게시글이 등록되었어요!',
    );
    setScreen('market');
  };

  // Real-time UPDATE into Supabase `listings` table
  const handleUpdateListing = async (
    id: string,
    payload: {
      title: string;
      price_krw: number;
      category: ListingCategory;
      campus_zone: string;
      urgency_badge: string;
      image_url: string | null;
      reward_condition?: string;
      needed_by?: string;
    },
  ) => {
    let updatedRow: Listing | null = null;
    try {
      const { data, error } = await supabase
        .from('listings')
        .update({
          title: payload.title,
          price_krw: payload.price_krw,
          category: payload.category,
          campus_zone: payload.campus_zone,
          urgency_badge: payload.urgency_badge,
          image_url: payload.image_url,
        })
        .eq('id', id)
        .select('id, title, price_krw, category, seller_name, campus_zone, urgency_badge, image_url, created_at')
        .single();

      if (!error && data) {
        updatedRow = {
          ...(data as Listing),
          reward_condition: payload.reward_condition,
          needed_by: payload.needed_by,
        };
      }
    } catch {
      // Fallback to local update
    }

    setListings((prev) =>
      prev.map((item) =>
        item.id === id
          ? updatedRow ?? {
              ...item,
              title: payload.title,
              price_krw: payload.price_krw,
              category: payload.category,
              campus_zone: payload.campus_zone,
              urgency_badge: payload.urgency_badge,
              image_url: payload.image_url,
              reward_condition: payload.reward_condition,
              needed_by: payload.needed_by,
            }
          : item,
      ),
    );
    setChatThreads((prev) =>
      prev.map((t) =>
        t.listingId === id
          ? {
              ...t,
              listingTitle: payload.title,
              listingPriceKrw: payload.price_krw,
              listingImageUrl: payload.image_url,
              listingCategory: payload.category,
              listingUrgencyBadge: payload.urgency_badge,
            }
          : t,
      ),
    );
    setEditingListing(null);
    setSelectedListingId(id);
    showToast('게시글이 수정되었어요!');
    setScreen('item_detail');
  };

  // Real-time DELETE from Supabase `listings` table
  const handleDeleteListing = async (id: string) => {
    try {
      await supabase.from('listings').delete().eq('id', id);
    } catch {
      // Proceed with local removal on fallback
    }
    setListings((prev) => prev.filter((item) => item.id !== id));
    setFavoriteIds((prev) => prev.filter((fid) => fid !== id));
    showToast('게시글이 삭제되었습니다.');
  };

  const completeScanAndOpenDetail = useCallback((scan: ScanResult) => {
    const stampedScan: ScanResult = {
      ...scan,
      scannedAt: typeof scan.scannedAt === 'number' ? scan.scannedAt : Date.now(),
    };
    setActiveScanResult(stampedScan);
    setScanBackTarget('home');
    setScanHistory((prev) =>
      pruneExpiredScanHistory([stampedScan, ...prev]).slice(0, 50),
    );
    setProfile((prev) => ({
      ...prev,
      aiScans: prev.aiScans + 1,
      points: prev.points + 10,
      circularTemp: Math.min(99.9, Number(((prev.circularTemp ?? 38.5) + 0.2).toFixed(1))),
    }));
    setVisionError(null);
    setScreen('disposal_detail');
  }, []);

  const buildManualDisposalScan = useCallback(
    (itemName: string, previewUrl: string): ScanResult => {
      const cleanName = itemName.trim() || '생활 사물';
      const lower = cleanName.toLowerCase();

      type RulePreset = {
        category: ScanResult['materialCategory'];
        material: string;
        disposalLoc: string;
        isRecyclable: boolean;
        steps: string[];
        ecoTip: string;
        fineWarning: string;
        ecoWeightKg: number;
        sharable: boolean;
      };

      let rule: RulePreset = {
        category: '일반쓰레기(종량제봉투)',
        material: '복합·일반 생활 재질',
        disposalLoc: '일반 종량제 봉투 (재질 확인 후 분리)',
        isRecyclable: false,
        steps: [
          '분리할 수 있는 종이·비닐 포장재만 먼저 따로 빼기',
          '내용물이나 물기를 깨끗이 제거하기',
          '단일 재질이 확인되지 않으면 종량제 봉투에 배출하기',
        ],
        ecoTip: '단일 재질(플라스틱·종이·캔) 마크가 보이면 세척 후 해당 수거함에 배출할 수 있어요.',
        fineWarning: '재활용이 안 되는 복합재질을 분리배출함에 섞어 넣으면 과태료 대상이 됩니다.',
        ecoWeightKg: 0.3,
        sharable: false,
      };

      if (/페트|생수|음료병|pet/.test(lower)) {
        rule = {
          category: '플라스틱류',
          material: '투명 PET 단일 재질',
          disposalLoc: '투명 페트병 전용 수거함',
          isRecyclable: true,
          steps: [
            '내용물을 비우고 물로 깨끗이 헹구기',
            '겉면 비닐 라벨과 뚜껑 고리를 떼어내기',
            '찌그러뜨려 뚜껑을 닫은 뒤 투명 페트병 전용함에 배출하기',
          ],
          ecoTip: '투명 페트병은 일반 유색 플라스틱과 섞이지 않게 별도 배출해야 고품질로 재활용됩니다.',
          fineWarning: '라벨이 붙은 채 일반 플라스틱과 혼합 배출 시 과태료 부과 대상이 됩니다.',
          ecoWeightKg: 0.3,
          sharable: false,
        };
      } else if (/배터리|충전기|가전|케이블|이어폰|마우스|키보드|드라이기|선풍기|전자/.test(lower)) {
        rule = {
          category: '소형폐가전',
          material: '플라스틱 외장 + 내부 전자기판/배터리',
          disposalLoc: '소형폐가전·폐건전지 전용 수거함 / 주민센터',
          isRecyclable: true,
          steps: [
            '분리 가능한 배터리·건전지는 전용 수거함으로 따로 빼기',
            '물기가 닿지 않게 마른 상태로 정리하기',
            '아파트·주민센터 소형폐가전 수거함 또는 무상 수거 신청 이용하기',
          ],
          ecoTip: '배터리가 포함된 소형가전은 일반쓰레기에 버리면 파쇄 중 화재 위험이 매우 큽니다.',
          fineWarning: '폐배터리·소형가전을 종량제 봉투에 혼합 배출하면 과태료 10만 원 대상입니다.',
          ecoWeightKg: 0.8,
          sharable: true,
        };
      } else if (/박스|종이|택배|책|신문|우유팩|멸균팩/.test(lower)) {
        rule = {
          category: '종이류',
          material: '골판지 · 펄프 종이류',
          disposalLoc: '종이류 전용 수거함 (테이프 제거)',
          isRecyclable: true,
          steps: [
            '운송장 스티커와 비닐 테이프를 완전히 떼어내기',
            '기름이나 물에 젖어 오염된 부분만 잘라내기',
            '박스를 납작하게 접어 흩날리지 않게 묶어 배출하기',
          ],
          ecoTip: '종이팩(우유팩)은 일반 폐지와 공정이 다르므로 물로 헹궈 별도 종이팩함에 넣어주세요.',
          fineWarning: '영수증·코팅 종이·테이프가 붙은 채 배출하면 재활용 선별이 거부됩니다.',
          ecoWeightKg: 0.7,
          sharable: false,
        };
      } else if (/플라스틱|배달|용기|텀블러|뚜껑|통/.test(lower)) {
        rule = {
          category: '플라스틱류',
          material: 'PP · PE · PS 일반 플라스틱',
          disposalLoc: '일반 플라스틱류 수거함',
          isRecyclable: true,
          steps: [
            '주방세제로 기름때와 음식물 잔여물을 깨끗이 씻기',
            '부착된 스티커와 비닐 실링 덮개 제거하기',
            '물기를 말린 뒤 일반 플라스틱류 수거함에 배출하기',
          ],
          ecoTip: '붉은 양념이 지워지지 않거나 세척이 어려운 용기는 종량제 봉투에 버리는 것이 맞아요.',
          fineWarning: '이물질이 묻은 용기를 재활용함에 넣으면 전체 수거품이 오염됩니다.',
          ecoWeightKg: 0.4,
          sharable: false,
        };
      } else if (/캔|알루미늄|고철|통조림|부탄/.test(lower)) {
        rule = {
          category: '금속·캔·유리병류',
          material: '알루미늄 · 철 금속 캔류',
          disposalLoc: '금속 캔류 전용 수거함',
          isRecyclable: true,
          steps: [
            '내용물을 비우고 물로 가볍게 헹구기',
            '플라스틱 뚜껑 등 다른 재질 부속 분리하기',
            '찌그러뜨려 금속·캔 전용 수거함에 배출하기',
          ],
          ecoTip: '스프레이·부탄가스 캔은 환기가 잘 되는 야외에서 구멍을 뚫어 가스를 완전히 뺀 뒤 버리세요.',
          fineWarning: '잔여 가스가 남은 채 배출하면 수거 차량 화재 및 과태료 원인이 됩니다.',
          ecoWeightKg: 0.3,
          sharable: false,
        };
      } else if (/유리|와인|소주|맥주|병/.test(lower)) {
        rule = {
          category: '금속·캔·유리병류',
          material: '유리병 (소다석회 유리)',
          disposalLoc: '유리병 전용 수거함',
          isRecyclable: true,
          steps: [
            '음료·소스 내용물을 비우고 물로 헹구기',
            '금속·플라스틱 병뚜껑을 분리해 따로 배출하기',
            '깨지지 않게 조심해 유리병 전용 수거함에 넣기',
          ],
          ecoTip: '깨진 유리·도자기·거울은 재활용이 불가하므로 신문지에 싸서 불연성 마대에 버려야 합니다.',
          fineWarning: '도자기·내열유리를 유리병 함에 섞으면 재활용 공정 불량이 발생합니다.',
          ecoWeightKg: 0.6,
          sharable: false,
        };
      } else if (/비닐|봉지|에어캡|뽁뽁이|랩/.test(lower)) {
        rule = {
          category: '비닐류',
          material: '필름형 LDPE · PP 비닐',
          disposalLoc: '비닐류 전용 수거함',
          isRecyclable: true,
          steps: [
            '안에 남은 과자 부스러기와 물기 털어내기',
            '택배 비닐의 종이 송장과 테이프 떼어내기',
            '투명 봉투에 한데 묶어 비닐류 수거함에 배출하기',
          ],
          ecoTip: '식품 국물·기름이 심하게 묻어 씻기 어려운 비닐은 종량제 봉투에 버려주세요.',
          fineWarning: '오염된 비닐을 혼합 배출하면 재활용 선별장에서 전량 소각 처리됩니다.',
          ecoWeightKg: 0.15,
          sharable: false,
        };
      } else if (/옷|의류|수건|천|가방|에코백|신발/.test(lower)) {
        rule = {
          category: '의류·원단',
          material: '면 · 폴리에스터 섬유 원단',
          disposalLoc: '동네 의류수거함 / 깨끗한 나눔',
          isRecyclable: true,
          steps: [
            '입을 수 있는 깨끗한 상태인지 확인하고 세탁·건조하기',
            '찢어지거나 오염된 옷·솜이불·바퀴달린 가방은 제외하기',
            '젖지 않게 봉투에 담아 인근 의류수거함에 배출하기',
          ],
          ecoTip: '상태가 괜찮은 의류·가방은 동네 순환 마켓에서 이웃에게 무료나눔할 수 있어요.',
          fineWarning: '젖은 의류나 솜베개·이불을 의류수거함에 넣으면 수거 거부 대상입니다.',
          ecoWeightKg: 0.9,
          sharable: true,
        };
      } else if (/가구|의자|책상|선반|서랍|매트리스/.test(lower)) {
        rule = {
          category: '대형폐기물',
          material: '원목 · 합판 · 금속 대형 생활용품',
          disposalLoc: '지자체 대형폐기물 인터넷·앱 신고 배출',
          isRecyclable: true,
          steps: [
            '아직 쓸 수 있다면 동네 마켓 무료나눔·알뜰판매 먼저 고려하기',
            '폐기 시 관할 구청 홈페이지 또는 빼기 앱에서 수수료 결제하기',
            '배출 번호를 크게 적어 지정 일시·장소에 내놓기',
          ],
          ecoTip: '상태가 양호한 가구는 대형폐기물 스티커 비용 없이 이웃 나눔으로 처리할 수 있어요.',
          fineWarning: '대형폐기물 신고 필증 없이 무단 투기 시 10만~100만 원 과태료가 부과됩니다.',
          ecoWeightKg: 4.5,
          sharable: true,
        };
      }

      return {
        id: `manual-${Date.now()}`,
        imageUrl: previewUrl,
        item_name: cleanName,
        visualReason: `직접 입력하신 '${cleanName}' 기준으로 ${profile.district} 분리배출 수칙을 매칭했어요.`,
        step1_identifiedObject: cleanName,
        step2_materialComposition: rule.material,
        step3_disposalCategory: rule.category,
        material_type: rule.category,
        materialCategory: rule.category,
        subMaterialDetail: rule.material,
        isRecyclable: rule.isRecyclable,
        disposal_type: `${profile.district} · ${rule.disposalLoc}`,
        confidence: 95,
        fine_warning: rule.fineWarning,
        ecoTip: rule.ecoTip,
        steps: rule.steps,
        reusable_suggestion: rule.sharable,
        eco_weight_kg: rule.ecoWeightKg,
        estimated_value_krw: rule.sharable ? 3000 : 0,
        sharableSummary: rule.sharable
          ? '상태가 괜찮다면 버리기 전 동네 이웃에게 나눔·알뜰판매를 추천해요'
          : '올바른 분리배출로 우리 동네 자원 순환에 동참해요',
        created_at: new Date().toISOString(),
        scannedAt: Date.now(),
      };
    },
    [profile.district],
  );

  // Unified Gemini Vision Analysis Pipeline for Home Album, Camera Album, & Live Shutter
  const processAndAnalyzeImage = async (
    fileOrDataUrl: File | string | ImageAnalysisPayload,
  ): Promise<void> => {
    if (analysisAbortRef.current) return;
    setVisionError(null);
    setVisionFallbackData(null);
    analysisCancelledRef.current = false;

    const controller = new AbortController();
    analysisAbortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    let persistentPreviewUrl =
      fileOrDataUrl instanceof File
        ? ''
        : typeof fileOrDataUrl === 'string'
          ? fileOrDataUrl
          : fileOrDataUrl.dataUrl;

    // 0ms immediate overlay trigger with thumbnail
    if (fileOrDataUrl instanceof File) {
      const instantPreviewUrl = URL.createObjectURL(fileOrDataUrl);
      if (analysisObjectUrlRef.current) {
        URL.revokeObjectURL(analysisObjectUrlRef.current);
      }
      analysisObjectUrlRef.current = instantPreviewUrl;
      setAnalysisOverlay({ previewUrl: instantPreviewUrl, startedAt: Date.now() });
    } else {
      setAnalysisOverlay({ previewUrl: persistentPreviewUrl, startedAt: Date.now() });
    }

    const resolveFailureHint = (err: unknown): string => {
      if (err instanceof Error) {
        if (err.name === 'AbortError') {
          return '네트워크 응답 지연으로 인해 직접 검색으로 전환했어요';
        }
        const msg = err.message.toLowerCase();
        if (msg.includes('503') || msg.includes('api_key') || msg.includes('환경 변수')) {
          return 'API 키 미연결 상태로 인해 직접 검색으로 전환했어요';
        }
        if (msg.includes('404')) {
          return '배포 서버 연결 제한으로 인해 직접 검색으로 전환했어요';
        }
        if (msg.includes('디코딩') || msg.includes('형식') || msg.includes('추출')) {
          return '사진 형식 변환이 어려워 직접 검색으로 전환했어요';
        }
      }
      return '네트워크 연결 지연으로 인해 직접 검색으로 전환했어요';
    };

    try {
      let compressed: ImageAnalysisPayload;
      try {
        compressed = await normalizeImageInputToJpeg256(fileOrDataUrl);
      } catch (normErr) {
        if (fileOrDataUrl instanceof File) {
          compressed = await readFileAsDataUrlPayload(fileOrDataUrl);
        } else {
          throw normErr;
        }
      }

      if (analysisCancelledRef.current) return;
      persistentPreviewUrl = compressed.dataUrl;
      setAnalysisOverlay((prev) =>
        prev ? { ...prev, previewUrl: compressed.dataUrl } : prev,
      );

      const cleanBase64 = extractBase64Data(compressed.base64Data || compressed.dataUrl);
      if (!cleanBase64 || cleanBase64.length < 20) {
        if (analysisCancelledRef.current) return;
        setVisionFallbackData({
          previewUrl: persistentPreviewUrl,
          failureHint: '사진 데이터 추출이 어려워 직접 검색으로 전환했어요',
        });
        return;
      }

      const res = await fetch('/api/vision/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: cleanBase64,
          mimeType: 'image/jpeg',
          district: profile.district,
        }),
      });

      if (analysisCancelledRef.current) return;

      const data = (await res.json().catch(() => null)) as {
        isHumanSubject?: boolean;
        humanReason?: string;
        objectName?: string;
        visualReason?: string;
        material?: string;
        disposalCategory?: ScanResult['materialCategory'];
        disposalMethod?: string[];
        disposalLocation?: string;
        isRecyclable?: boolean;
        ecoTip?: string;
        confidenceScore?: number;
        sharableValue?: {
          isSharable?: boolean;
          estimatedValueKrw?: number;
          ecoWeightKg?: number;
          summary?: string;
        };
        error?: string;
      } | null;

      if (analysisCancelledRef.current) return;

      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }

      // Immediately block disposal navigation & scan history saving when human subject is detected
      if (data?.isHumanSubject === true) {
        setVisionError(null);
        setHumanSubjectBlocked({
          previewUrl: compressed.dataUrl,
          reason: data.humanReason?.trim() || undefined,
        });
        return;
      }

      if (
        !data ||
        !data.objectName ||
        !data.material ||
        !data.disposalCategory ||
        !Array.isArray(data.disposalMethod) ||
        data.disposalMethod.length === 0
      ) {
        throw new Error('AI 응답 형식이 올바르지 않습니다.');
      }

      const objectName = data.objectName.trim();
      const visualReason = data.visualReason?.trim() || undefined;
      const material = data.material.trim();
      const category = data.disposalCategory;
      const isRecyclable =
        typeof data.isRecyclable === 'boolean'
          ? data.isRecyclable
          : !category.includes('일반쓰레기');
      const disposalLoc = data.disposalLocation?.trim() || material;
      const confidenceScore =
        typeof data.confidenceScore === 'number' && Number.isFinite(data.confidenceScore)
          ? Math.min(99.9, Math.max(50, data.confidenceScore))
          : 90.0;

      const geminiScan: ScanResult = {
        id: `scan-${Date.now()}`,
        imageUrl: compressed.dataUrl,
        item_name: objectName,
        visualReason,
        step1_identifiedObject: objectName,
        step2_materialComposition: material,
        step3_disposalCategory: category,
        material_type: category,
        materialCategory: category,
        subMaterialDetail: material,
        isRecyclable,
        disposal_type: `${profile.district} · ${disposalLoc}`,
        confidence: confidenceScore,
        fine_warning:
          data.ecoTip ||
          '내용물을 비우지 않거나 다른 재질과 혼합 배출 시 과태료가 부과될 수 있어요.',
        ecoTip: data.ecoTip || undefined,
        steps: data.disposalMethod.slice(0, 3),
        reusable_suggestion: Boolean(data.sharableValue?.isSharable),
        eco_weight_kg:
          typeof data.sharableValue?.ecoWeightKg === 'number'
            ? data.sharableValue.ecoWeightKg
            : 0.4,
        estimated_value_krw:
          typeof data.sharableValue?.estimatedValueKrw === 'number'
            ? data.sharableValue.estimatedValueKrw
            : 0,
        sharableSummary: data.sharableValue?.summary || undefined,
        created_at: new Date().toISOString(),
        scannedAt: Date.now(),
      };

      completeScanAndOpenDetail(geminiScan);
    } catch (err: unknown) {
      if (analysisCancelledRef.current) {
        return;
      }
      // Seamless fallback recovery modal with concise cause hint (no red HTTP error banner)
      setVisionError(null);
      setVisionFallbackData({
        previewUrl: persistentPreviewUrl,
        failureHint: resolveFailureHint(err),
      });
    } finally {
      clearTimeout(timeoutId);
      if (analysisAbortRef.current === controller) {
        analysisAbortRef.current = null;
      }
      cleanupAnalysisOverlay();
    }
  };

  const handleHomeAlbumUpload = async (file: File) => {
    if (analysisAbortRef.current) return;
    setIsAnalyzingAlbum(true);
    try {
      await processAndAnalyzeImage(file);
    } finally {
      setIsAnalyzingAlbum(false);
    }
  };

  const handleOpenChatForListing = (listing: Listing, openDoor = false) => {
    if (listing.seller_name === profile.nickname) {
      showToast('내가 작성한 게시글에는 1:1 채팅을 열 수 없어요.');
      return;
    }
    if (completedListingIds.includes(listing.id)) {
      showToast('이미 거래가 완료된 게시글이에요.');
      return;
    }

    const targetRoomKey = buildChatRoomKey(listing.id, listing.seller_name);
    let existing = chatThreadsRef.current.find((t) => {
      if (isSelfChatThread(t, profile.nickname)) return false;
      const key = t.roomKey || buildChatRoomKey(t.listingId, t.partnerName);
      return key === targetRoomKey;
    });

    if (!existing) {
      const storedThreads = loadStored<ChatThread[]>(STORAGE_KEYS.chats, []);
      const storedMatch = Array.isArray(storedThreads)
        ? storedThreads.find((t) => {
            if (!t || LEGACY_SEED_CHAT_IDS.has(t.id) || isSelfChatThread(t, profile.nickname)) {
              return false;
            }
            const key = t.roomKey || buildChatRoomKey(t.listingId, t.partnerName);
            return key === targetRoomKey;
          })
        : undefined;
      if (storedMatch) {
        const hydratedMatch: ChatThread = {
          ...storedMatch,
          roomKey: targetRoomKey,
          partnerAvatar: getUserAvatar(storedMatch.partnerName),
        };
        existing = hydratedMatch;
        const nextList = deduplicateChatThreads([hydratedMatch, ...chatThreadsRef.current]);
        chatThreadsRef.current = nextList;
        setChatThreads(nextList);
      }
    }

    if (existing) {
      draftChatThreadRef.current = null;
      setDraftChatThread(null);
      setActiveChatThreadId(existing.id);
    } else {
      const draftThread: ChatThread = {
        id: `chat-${Date.now()}`,
        roomKey: targetRoomKey,
        listingId: listing.id,
        listingTitle: listing.title,
        listingPriceKrw: listing.price_krw,
        listingMinPriceKrw: listing.min_price_krw,
        listingMaxPriceKrw: listing.max_price_krw,
        listingImageUrl: listing.image_url,
        sellerName: listing.seller_name,
        listingCategory: listing.category,
        listingCampusZone: listing.campus_zone,
        listingUrgencyBadge: listing.urgency_badge,
        partnerName: listing.seller_name,
        partnerDistrict: profile.dong,
        partnerAvatar: getUserAvatar(listing.seller_name),
        status: 'active',
        unreadCount: 0,
        lastTimeText: '방금 전',
        messages: [], // Persisted only once user actually sends a message
      };
      draftChatThreadRef.current = draftThread;
      setDraftChatThread(draftThread);
      setActiveChatThreadId(draftThread.id);
    }
    setOpenDoorOnChatEnter(openDoor);
    setScreen('chat_room');
  };

  const handleSendMessage = (threadId: string, message: ChatMessage) => {
    const draft = draftChatThreadRef.current;
    const isPromotingDraft = Boolean(draft && draft.id === threadId);

    if (isPromotingDraft && draft) {
      const targetRoomKey = draft.roomKey || buildChatRoomKey(draft.listingId, draft.partnerName);
      const existingBeforeUpdate = chatThreadsRef.current.find(
        (t) => (t.roomKey || buildChatRoomKey(t.listingId, t.partnerName)) === targetRoomKey,
      );
      const nextThreadId = existingBeforeUpdate ? existingBeforeUpdate.id : draft.id;

      draftChatThreadRef.current = null;
      setDraftChatThread(null);
      if (nextThreadId !== threadId) {
        setActiveChatThreadId(nextThreadId);
      }

      const applyAppend = (list: ChatThread[]): ChatThread[] => {
        const existing = list.find(
          (t) =>
            t.id === threadId ||
            (t.roomKey || buildChatRoomKey(t.listingId, t.partnerName)) === targetRoomKey,
        );
        if (existing) {
          return list.map((t) =>
            t.id === existing.id
              ? {
                  ...t,
                  roomKey: targetRoomKey,
                  unreadCount: 0,
                  lastTimeText: '방금 전',
                  messages: [...t.messages, message],
                }
              : t,
          );
        }
        return [
          {
            ...draft,
            roomKey: targetRoomKey,
            unreadCount: 0,
            lastTimeText: '방금 전',
            messages: [message],
          },
          ...list,
        ];
      };

      const nextList = applyAppend(chatThreadsRef.current);
      chatThreadsRef.current = nextList;
      try {
        localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
      setChatThreads((prev) => applyAppend(prev));
    } else {
      const applyExistingAppend = (list: ChatThread[]): ChatThread[] =>
        list.map((t) =>
          t.id === threadId
            ? {
                ...t,
                unreadCount: 0,
                lastTimeText: '방금 전',
                messages: [...t.messages, message],
              }
            : t,
        );
      const nextList = applyExistingAppend(chatThreadsRef.current);
      chatThreadsRef.current = nextList;
      try {
        localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
      setChatThreads((prev) => applyExistingAppend(prev));
    }

    if (typeof message.ecoPayAmount === 'number') {
      const paid = Math.max(0, message.ecoPayAmount);
      if (paid > 0) {
        setProfile((prev) => ({
          ...prev,
          ecoPayBalance: Math.max(0, (prev.ecoPayBalance ?? 50000) - paid),
        }));
      }
      showToast(`가상 에코페이 ${paid.toLocaleString()}원 송금이 완료되었어요!`);
    }
  };

  const handlePartnerReply = (threadId: string, ctx: PartnerReplyContext) => {
    const target = chatThreadsRef.current.find((t) => t.id === threadId);
    if (
      !target ||
      isSelfChatThread(target, profile.nickname) ||
      target.status === 'completed' ||
      completedListingIds.includes(target.listingId)
    ) {
      return;
    }
    const partnerName = target.partnerName || '이웃';
    const linkedListing = listings.find((l) => l.id === target.listingId);
    const priceKrw = Math.max(0, linkedListing?.price_krw ?? target.listingPriceKrw ?? 0);
    const resolvedCategory = linkedListing?.category ?? target.listingCategory ?? '무료나눔';
    const resolvedSellerName =
      linkedListing?.seller_name ?? target.sellerName ?? target.partnerName;
    const isGiver =
      resolvedCategory === '구함'
        ? resolvedSellerName !== profile.nickname
        : resolvedSellerName === profile.nickname;
    const isPaidSale = priceKrw > 0 || resolvedCategory === '알뜰판매';
    const isFirstPartnerReply = !target.messages.some((m) => m.sender === 'partner');

    // 1. Preserve 100% of deterministic trade / chip / door-promise / EcoPay / image / paid-vs-free guard replies
    if (isDeterministicTradeContext(ctx, isPaidSale && !isGiver)) {
      const replyDelayMs = ctx.ecoPayAmount !== undefined ? 1000 : 550;
      setTimeout(() => {
        const d = new Date();
        const h = d.getHours();
        const m = String(d.getMinutes()).padStart(2, '0');
        const timeText = `${h >= 12 ? '오후' : '오전'} ${h % 12 === 0 ? 12 : h % 12}:${m}`;
        const replyMsg: ChatMessage = {
          id: `m-reply-${Date.now()}`,
          sender: 'partner',
          text: generatePartnerReply(ctx, partnerName, priceKrw, {
            isGiver,
            isFirstPartnerReply,
            isPaidSale,
          }),
          timeText,
        };
        setChatThreads((prev) =>
          prev.map((t) =>
            t.id === threadId && t.status !== 'completed'
              ? {
                  ...t,
                  lastTimeText: '방금 전',
                  messages: [...t.messages, replyMsg],
                }
              : t,
          ),
        );
      }, replyDelayMs);
      return;
    }

    // 2. Real-time Gemini AI Free-Talk Neighbor Persona Reply (with recent 10-message context & typing indicator)
    const userText = (ctx.text || '').trim();
    const locationLabel =
      linkedListing?.campus_zone || target.listingCampusZone || profile.district || '우리 동네';
    const recentHistory = target.messages
      .filter((m) => m.sender === 'me' || m.sender === 'partner')
      .slice(-10)
      .map((m) => ({
        sender: m.sender === 'partner' ? 'partner' : 'me',
        text: m.doorPromise
          ? `문고리 비대면 약속 (${m.doorPromise.dayLabel} ${m.doorPromise.timeText}, ${m.doorPromise.locationText})`
          : m.ecoPayAmount !== undefined
            ? `에코페이 ${m.ecoPayAmount.toLocaleString()}원 송금 완료`
            : m.imageUrl
              ? '(사진 첨부)'
              : m.text || '',
      }))
      .filter((item) => item.text.trim().length > 0);

    setTypingThreadIds((prev) => ({ ...prev, [threadId]: true }));

    void (async () => {
      const startedAt = Date.now();
      let replyText = '';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);

      try {
        const res = await fetch('/api/chat/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            userMessage: userText,
            partnerName,
            location: locationLabel,
            listing: {
              title: target.listingTitle,
              category: resolvedCategory,
              priceKrw,
              location: locationLabel,
              sellerName: resolvedSellerName,
            },
            isGiver,
            history: recentHistory,
          }),
        });
        if (res.ok) {
          const data = (await res.json().catch(() => null)) as { reply?: string } | null;
          if (data?.reply && data.reply.trim()) {
            replyText = data.reply.trim();
          }
        }
      } catch {
        // Fallback smoothly to contextual free-talk reply below
      } finally {
        clearTimeout(timer);
      }

      if (!replyText) {
        replyText = generateFreeTalkFallback(
          userText,
          partnerName,
          target.listingTitle,
          locationLabel,
          isGiver,
          priceKrw,
          isPaidSale,
        );
      }

      // Keep natural typing bubble visible for ~0.85s minimum
      const elapsed = Date.now() - startedAt;
      if (elapsed < 850) {
        await new Promise<void>((resolve) => setTimeout(resolve, 850 - elapsed));
      }

      const d = new Date();
      const h = d.getHours();
      const m = String(d.getMinutes()).padStart(2, '0');
      const timeText = `${h >= 12 ? '오후' : '오전'} ${h % 12 === 0 ? 12 : h % 12}:${m}`;
      const replyMsg: ChatMessage = {
        id: `m-reply-${Date.now()}`,
        sender: 'partner',
        text: replyText,
        timeText,
      };

      setTypingThreadIds((prev) => {
        if (!prev[threadId]) return prev;
        const next = { ...prev };
        delete next[threadId];
        return next;
      });

      setChatThreads((prev) =>
        prev.map((t) =>
          t.id === threadId && t.status !== 'completed'
            ? {
                ...t,
                lastTimeText: '방금 전',
                messages: [...t.messages, replyMsg],
              }
            : t,
        ),
      );
    })();
  };

  const handleDeleteChatThread = (threadId: string) => {
    const targetThread =
      chatThreadsRef.current.find((t) => t.id === threadId) ??
      (draftChatThreadRef.current?.id === threadId ? draftChatThreadRef.current : undefined);
    const targetRoomKey = targetThread
      ? targetThread.roomKey || buildChatRoomKey(targetThread.listingId, targetThread.partnerName)
      : '';

    const draft = draftChatThreadRef.current;
    if (draft) {
      const draftRoomKey = draft.roomKey || buildChatRoomKey(draft.listingId, draft.partnerName);
      if (draft.id === threadId || (targetRoomKey && draftRoomKey === targetRoomKey)) {
        draftChatThreadRef.current = null;
        setDraftChatThread(null);
      }
    }

    if (activeChatThreadId === threadId) {
      setActiveChatThreadId('');
    }

    setTypingThreadIds((prev) => {
      if (!prev[threadId]) return prev;
      const next = { ...prev };
      delete next[threadId];
      return next;
    });

    const filterRemaining = (list: ChatThread[]) =>
      list.filter((t) => {
        if (t.id === threadId) return false;
        if (targetRoomKey) {
          const key = t.roomKey || buildChatRoomKey(t.listingId, t.partnerName);
          if (key === targetRoomKey) return false;
        }
        return true;
      });

    const nextImmediate = filterRemaining(chatThreadsRef.current);
    chatThreadsRef.current = nextImmediate;
    try {
      localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(nextImmediate));
    } catch {
      // Ignore
    }

    setChatThreads((prev) => {
      const next = filterRemaining(prev);
      chatThreadsRef.current = next;
      try {
        localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    showToast('채팅방에서 나갔습니다.');
  };

  const handleCompleteShare = (threadId: string) => {
    const target = chatThreadsRef.current.find((t) => t.id === threadId);
    if (!target || target.status === 'completed') return;

    const linkedListing = listings.find((l) => l.id === target.listingId);
    const resolvedCategory = linkedListing?.category ?? target.listingCategory;
    const resolvedSellerName =
      linkedListing?.seller_name ?? target.sellerName ?? target.partnerName;
    const isListingOwner = resolvedSellerName === profile.nickname;
    const isGiver =
      resolvedCategory === '구함'
        ? resolvedSellerName !== profile.nickname
        : isListingOwner;
    if (!isListingOwner && !isGiver) return;

    const actionLabel =
      resolvedCategory === '구함'
        ? isListingOwner
          ? '구함'
          : '나눔'
        : resolvedCategory === '알뜰판매'
          ? '판매'
          : '나눔';

    setCompletedListingIds((prev) =>
      prev.includes(target.listingId) ? prev : [...prev, target.listingId],
    );

    setChatThreads((prev) =>
      prev.map((t) =>
        t.id === threadId || t.listingId === target.listingId
          ? {
              ...t,
              status: 'completed',
              messages:
                t.id === threadId
                  ? [
                      ...t.messages,
                      {
                        id: `m-done-${Date.now()}`,
                        sender: 'system',
                        text: `✓ ${actionLabel}이 완료되어 양측에 +150 에코 순환 포인트가 적립되었습니다!`,
                        timeText: '방금 전',
                      },
                    ]
                  : t.messages,
            }
          : t,
      ),
    );

    if (isGiver && resolvedCategory === '구함') {
      setTimeout(() => {
        const d = new Date();
        const h = d.getHours();
        const m = String(d.getMinutes()).padStart(2, '0');
        const timeText = `${h >= 12 ? '오후' : '오전'} ${h % 12 === 0 ? 12 : h % 12}:${m}`;
        setChatThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  lastTimeText: '방금 전',
                  messages: [
                    ...t.messages,
                    {
                      id: `m-reply-done-${Date.now()}`,
                      sender: 'partner',
                      text: '감사합니다! 나눔해주신 물건 소중히 잘 쓰겠습니다 🌱',
                      timeText,
                    },
                  ],
                }
              : t,
          ),
        );
      }, 450);
    }

    setProfile((prev) => ({
      ...prev,
      points: prev.points + 150,
      shareCount: prev.shareCount + 1,
      savedKg: Number((prev.savedKg + 2.4).toFixed(1)),
      circularTemp: Math.min(99.9, Number(((prev.circularTemp ?? 38.5) + 0.5).toFixed(1))),
    }));
    showToast(`${actionLabel} 완료! +150 에코 포인트 · 순환온도 +0.5°C 상승!`);
  };

  const handleOpenListingFromChat = useCallback(
    (thread: ChatThread) => {
      const existing = listings.find((l) => l.id === thread.listingId);
      if (existing) {
        setSelectedListingId(existing.id);
        setDetailFallbackListing(null);
      } else {
        const fallbackListing: Listing = {
          id: thread.listingId,
          title: thread.listingTitle,
          price_krw: thread.listingPriceKrw,
          category:
            thread.listingCategory ??
            (thread.listingPriceKrw > 0 ? '알뜰판매' : '무료나눔'),
          seller_name: thread.sellerName || thread.partnerName || '이웃',
          campus_zone:
            thread.listingCampusZone || `${thread.partnerDistrict || profile.dong} 인근`,
          urgency_badge:
            thread.listingUrgencyBadge ||
            (thread.status === 'completed' ? '거래 완료' : '문고리 비대면 가능'),
          image_url: thread.listingImageUrl,
          created_at: new Date().toISOString(),
          isCompleted: thread.status === 'completed',
        };
        setSelectedListingId(fallbackListing.id);
        setDetailFallbackListing(fallbackListing);
      }
      setDetailBackTarget({ screen: 'chat_room', chatThreadId: thread.id });
      setScreen('item_detail');
    },
    [listings, profile.dong],
  );

  const selectedListing =
    listings.find((l) => l.id === selectedListingId) ??
    (detailFallbackListing?.id === selectedListingId ? detailFallbackListing : undefined) ??
    listings[0] ??
    FALLBACK_LISTINGS[0];
  const visibleChatThreads = deduplicateChatThreads(
    chatThreads.filter((t) => !isSelfChatThread(t, profile.nickname)),
  );
  const activeThread =
    visibleChatThreads.find((t) => t.id === activeChatThreadId) ??
    (draftChatThread &&
    draftChatThread.id === activeChatThreadId &&
    !isSelfChatThread(draftChatThread, profile.nickname)
      ? draftChatThread
      : undefined);
  const activeThreadListing = activeThread
    ? listings.find((l) => l.id === activeThread.listingId)
    : undefined;
  const unreadChatCount = visibleChatThreads.reduce((sum, t) => sum + t.unreadCount, 0);
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const showTopAppBar = screen !== 'login' && screen !== 'signup' && screen !== 'camera';

  const showBottomNav =
    screen === 'home' ||
    screen === 'market' ||
    screen === 'calendar' ||
    screen === 'map' ||
    screen === 'fines' ||
    screen === 'mypage' ||
    screen === 'favorites' ||
    screen === 'chat_list';

  return (
    <div className="w-full h-[100dvh] md:min-h-screen bg-white md:bg-[#F2F4F7] flex items-center justify-center p-0 md:p-4 overflow-hidden">
      {/* Responsive 9:19.5 Smartphone Frame on md+ / Native Fullscreen on Mobile */}
      <div className="w-full h-[100dvh] rounded-none border-0 md:h-[844px] md:max-h-[92vh] md:w-auto md:max-w-[390px] md:aspect-[9/19.5] md:rounded-[44px] md:border-[10px] md:border-[#111827] md:shadow-2xl bg-white overflow-hidden relative flex flex-col">
        {showTopAppBar && (
          <TopAppBar
            unreadCount={unreadNotifCount}
            isAlertEnabled={isNewListingAlertEnabled}
            onLogoClick={() => setScreen('home')}
            onBellClick={() => setShowNotifDrawer(true)}
          />
        )}

        {screen === 'home' && newPostBadge && (
          <div
            role="status"
            aria-live="polite"
            className={`absolute top-[56px] left-1/2 -translate-x-1/2 z-50 bg-gray-900/90 text-white text-xs font-medium px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-1.5 whitespace-nowrap pointer-events-none transition-opacity duration-200 ${
              newPostBadge.fading ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#40916C] shrink-0" />
            <span>{newPostBadge.text}</span>
          </div>
        )}

        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[9999] max-w-[340px] px-4 py-2.5 rounded-2xl bg-[#141A17]/95 text-white text-[12.5px] font-bold shadow-xl text-center">
            {toastMsg}
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative z-0">
        {screen === 'login' && (
          <LoginScreen
            onLogin={(email) => {
              setProfile((prev) => ({ ...prev, email }));
              localStorage.setItem(STORAGE_KEYS.loggedIn, 'true');
              setScreen('home');
            }}
            onDemoStart={() => {
              setProfile(DEFAULT_PROFILE);
              localStorage.setItem(STORAGE_KEYS.loggedIn, 'true');
              setScreen('home');
            }}
            onGoSignup={() => setScreen('signup')}
          />
        )}

        {screen === 'signup' && (
          <SignupScreen
            onBack={() => setScreen('login')}
            onCompleteSignup={(nickname, email) => {
              setProfile((prev) => ({ ...prev, nickname, email }));
              localStorage.setItem(STORAGE_KEYS.loggedIn, 'true');
              setLocationReturnScreen('home');
              setScreen('location');
            }}
          />
        )}

        {screen === 'location' && (
          <LocationSettingScreen
            key={`location-${profile.district}-${profile.housingType}`}
            profile={profile}
            onBack={() => setScreen(locationReturnScreen)}
            onToast={showToast}
            onConfirmLocation={(update) => {
              setProfile((prev) => {
                const nextProfile = { ...prev, ...update };
                try {
                  localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(nextProfile));
                } catch {
                  // Ignore storage quota errors
                }
                return nextProfile;
              });
              showToast(`${update.district} 기준으로 분리배출 정보가 설정되었어요!`);
              setScreen(locationReturnScreen);
            }}
          />
        )}

        {screen === 'home' && (
          <HomeScreen
            profile={profile}
            listings={listings}
            completedListingIds={completedListingIds}
            onNavigate={navigateToScreen}
            onSelectListing={(item) => {
              setSelectedListingId(item.id);
              setDetailFallbackListing(null);
              setDetailBackTarget(null);
              setScreen('item_detail');
            }}
            onUpdateRadius={(radiusKm) => setProfile((prev) => ({ ...prev, radiusKm }))}
            onAlbumUploadAnalyze={handleHomeAlbumUpload}
            onRefresh={handleHomeRefresh}
            onQuizCorrect={handleQuizCorrect}
            isAnalyzingAlbum={isAnalyzingAlbum}
          />
        )}

        {screen === 'camera' && (
          <LiveCameraScreen
            profile={profile}
            isAnalyzing={Boolean(analysisOverlay)}
            visionError={visionError}
            onClearVisionError={() => setVisionError(null)}
            onClose={() => {
              setVisionError(null);
              setScreen('home');
            }}
            onAnalyzeImage={processAndAnalyzeImage}
            onQuickClassifyResult={completeScanAndOpenDetail}
          />
        )}

        {screen === 'disposal_detail' && (
          <DisposalDetailScreen
            scanResult={activeScanResult}
            district={profile.district}
            onBack={() => setScreen(scanBackTarget)}
            onRetake={() => setScreen('camera')}
            onNavigate={setScreen}
            onShareToMarket={(scan) => {
              setEditingListing(null);
              setWritePrefill({ title: scan.item_name, imageUrl: scan.imageUrl });
              setScreen('write_listing');
            }}
          />
        )}

        {screen === 'market' && (
          <TownMarketScreen
            profile={profile}
            listings={listings}
            completedListingIds={completedListingIds}
            unreadChatCount={unreadChatCount}
            onSelectListing={(item) => {
              setSelectedListingId(item.id);
              setDetailFallbackListing(null);
              setDetailBackTarget(null);
              setScreen('item_detail');
            }}
            onNavigate={(target) => {
              if (target === 'write_listing') {
                setEditingListing(null);
                setWritePrefill({});
              }
              navigateToScreen(target);
            }}
            onStartWantedFromSearch={(searchQuery) => {
              setEditingListing(null);
              setWritePrefill({ title: searchQuery, category: '구함' });
              setScreen('write_listing');
            }}
            onRefresh={handleMarketRefresh}
          />
        )}

        {screen === 'item_detail' && (
          <ItemDetailScreen
            listing={selectedListing}
            profile={profile}
            isFavorite={favoriteIds.includes(selectedListing.id)}
            isCompleted={
              completedListingIds.includes(selectedListing.id) ||
              Boolean(selectedListing.isCompleted)
            }
            onToggleFavorite={(id) =>
              setFavoriteIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev],
              )
            }
            onBack={() => {
              if (detailBackTarget?.screen === 'chat_room') {
                if (detailBackTarget.chatThreadId) {
                  setActiveChatThreadId(detailBackTarget.chatThreadId);
                }
                setDetailBackTarget(null);
                setDetailFallbackListing(null);
                setScreen('chat_room');
              } else {
                setDetailFallbackListing(null);
                setDetailBackTarget(null);
                setScreen('market');
              }
            }}
            onOpenChat={handleOpenChatForListing}
            onEditListing={(l) => {
              setEditingListing(l);
              setScreen('write_listing');
            }}
            onDeleteListing={handleDeleteListing}
          />
        )}

        {screen === 'write_listing' && (
          <WriteListingScreen
            key={editingListing?.id || `${writePrefill.category || 'new'}-${writePrefill.title || ''}`}
            profile={profile}
            prefillTitle={writePrefill.title}
            prefillImageUrl={writePrefill.imageUrl}
            prefillCategory={writePrefill.category}
            editingListing={editingListing}
            onBack={() => {
              const wasEditing = Boolean(editingListing);
              setEditingListing(null);
              setWritePrefill({});
              setScreen(wasEditing ? 'item_detail' : 'market');
            }}
            onSubmitListing={handleCreateListing}
            onUpdateListing={handleUpdateListing}
          />
        )}

        {screen === 'chat_list' && (
          <ChatListScreen
            threads={visibleChatThreads}
            onBack={() => setScreen('market')}
            onSelectThread={(threadId) => {
              const chosen = visibleChatThreads.find((t) => t.id === threadId);
              if (!chosen || isSelfChatThread(chosen, profile.nickname)) {
                showToast('내가 작성한 게시글에는 1:1 채팅을 열 수 없어요.');
                return;
              }
              draftChatThreadRef.current = null;
              setDraftChatThread(null);
              setActiveChatThreadId(chosen.id);
              setChatThreads((prev) =>
                prev.map((t) => (t.id === chosen.id ? { ...t, unreadCount: 0 } : t)),
              );
              setScreen('chat_room');
            }}
            onDeleteThread={handleDeleteChatThread}
            onOpenNotifications={() => setShowNotifDrawer(true)}
          />
        )}

        {screen === 'chat_room' && activeThread && !isSelfChatThread(activeThread, profile.nickname) && (
          <ChatRoomScreen
            key={activeThread.id}
            thread={activeThread}
            listing={activeThreadListing}
            isListingCompleted={completedListingIds.includes(activeThread.listingId)}
            isPartnerTyping={Boolean(typingThreadIds[activeThread.id])}
            profile={profile}
            openDoorPromiseInitially={openDoorOnChatEnter}
            onClearInitialDoorPromise={() => setOpenDoorOnChatEnter(false)}
            onBack={() => {
              if (draftChatThreadRef.current?.id === activeThread.id) {
                draftChatThreadRef.current = null;
                setDraftChatThread(null);
              }
              setScreen('chat_list');
            }}
            onNavigate={setScreen}
            onOpenListingDetail={handleOpenListingFromChat}
            onSendMessage={handleSendMessage}
            onPartnerReply={handlePartnerReply}
            onCompleteShare={handleCompleteShare}
            onLeaveThread={(threadId) => {
              handleDeleteChatThread(threadId);
              setScreen('chat_list');
            }}
          />
        )}

        {screen === 'calendar' && (
          <CalendarScreen profile={profile} onNavigate={setScreen} />
        )}

        {screen === 'map' && (
          <MapScreen
            profile={profile}
            isOverlayOpen={showNotifDrawer}
            onNavigate={setScreen}
          />
        )}

        {screen === 'fines' && (
          <FinesScreen profile={profile} onNavigate={setScreen} />
        )}

        {screen === 'mypage' && (
          <MyPageScreen
            profile={profile}
            listings={listings}
            scanHistory={scanHistory}
            isNewListingAlertEnabled={isNewListingAlertEnabled}
            onToggleNewListingAlert={toggleNewListingAlert}
            onNavigate={navigateToScreen}
            onSelectScan={(scan) => {
              setActiveScanResult(scan);
              setScanBackTarget('mypage');
              setScreen('disposal_detail');
            }}
            onDeleteScan={handleDeleteScan}
            onPruneExpiredScans={handlePruneExpiredScans}
            onUpdateProfile={(patch) => {
              const prevNickname = profile.nickname;
              setProfile((prev) => ({ ...prev, ...patch }));
              if (patch.nickname && patch.nickname !== prevNickname) {
                setListings((prev) =>
                  prev.map((l) =>
                    l.seller_name === prevNickname ? { ...l, seller_name: patch.nickname! } : l,
                  ),
                );
              }
              showToast('프로필 정보가 수정되었어요.');
            }}
            onTogglePushReminder={() =>
              setProfile((prev) => ({ ...prev, pushReminder: !prev.pushReminder }))
            }
            onDeleteListing={handleDeleteListing}
            onLogout={() => {
              localStorage.removeItem(STORAGE_KEYS.loggedIn);
              setScreen('login');
            }}
          />
        )}

        {screen === 'favorites' && (
          <FavoritesScreen
            listings={listings}
            favoriteIds={favoriteIds}
            onToggleFavorite={(id) =>
              setFavoriteIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev],
              )
            }
            onSelectListing={(item) => {
              setSelectedListingId(item.id);
              setDetailFallbackListing(null);
              setDetailBackTarget(null);
              setScreen('item_detail');
            }}
            onBack={() => setScreen('mypage')}
          />
        )}
        </div>

        {showBottomNav && <BottomNav activeScreen={screen} onNavigate={setScreen} />}

        {/* Instant 0ms Anti-Churn AI Vision Analysis Overlay */}
        {analysisOverlay && (
          <AnalysisProgressOverlay
            previewUrl={analysisOverlay.previewUrl}
            startedAt={analysisOverlay.startedAt}
            onCancel={handleCancelAnalysis}
          />
        )}

        {/* Human Subject Detected & Blocked Modal */}
        {humanSubjectBlocked && (
          <HumanSubjectBlockedModal
            previewUrl={humanSubjectBlocked.previewUrl}
            humanReason={humanSubjectBlocked.reason}
            onClose={() => setHumanSubjectBlocked(null)}
            onRetake={() => {
              setHumanSubjectBlocked(null);
              setVisionError(null);
              setScreen('camera');
            }}
          />
        )}

        {/* Seamless Vision Fallback Search Modal (no red HTTP error banners) */}
        {visionFallbackData && (
          <VisionFallbackSearchModal
            previewUrl={visionFallbackData.previewUrl}
            district={profile.district}
            failureHint={visionFallbackData.failureHint}
            onSubmitManualItem={(itemName, previewUrl) => {
              const manualScan = buildManualDisposalScan(itemName, previewUrl);
              setVisionFallbackData(null);
              completeScanAndOpenDetail(manualScan);
            }}
            onClose={() => setVisionFallbackData(null)}
            onRetake={() => {
              setVisionFallbackData(null);
              setVisionError(null);
              setScreen('camera');
            }}
          />
        )}

        {/* Global Notification Center Drawer */}
        {showNotifDrawer && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowNotifDrawer(false);
            }}
            className="absolute inset-0 z-[9998] bg-black/45 backdrop-blur-[1px] flex items-end justify-center"
          >
            <div className="relative z-[9999] w-full bg-white rounded-t-3xl p-5 shadow-2xl max-h-[75%] flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-[16px] font-extrabold text-[#141A17]">알림 센터</h3>
                  {unreadNotifCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11px] font-bold">
                      {unreadNotifCount}개 새 알림
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                    }
                    className="text-[12px] font-semibold text-[#0A6E4E] cursor-pointer"
                  >
                    모두 읽음
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNotifDrawer(false)}
                    className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer text-[18px] font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="bg-gray-50 px-4 py-2.5 rounded-xl mb-3 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  {isNewListingAlertEnabled ? (
                    <Bell className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                  ) : (
                    <BellOff className="w-4 h-4 text-[#6B756F] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#141A17] leading-tight">
                      새 동네 나눔글 알림
                    </div>
                    {!isNewListingAlertEnabled && (
                      <div className="text-[11px] text-[#6B756F] mt-0.5 leading-snug">
                        새 글 등록 시 상단 배지 및 알림이 울리지 않아요
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isNewListingAlertEnabled}
                  aria-label="새 동네 나눔글 알림 토글"
                  onClick={toggleNewListingAlert}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 cursor-pointer focus:outline-none ${
                    isNewListingAlertEnabled ? 'bg-[#2D6A4F]' : 'bg-[#D1D5DB]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      isNewListingAlertEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="overflow-y-auto space-y-2.5 pr-1">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setShowNotifDrawer(false);
                      if (n.targetScreen) setScreen(n.targetScreen);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                      n.read ? 'bg-white border-[#E5EBE7]' : 'bg-[#F2FAF6] border-[#CFEADF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[13px] font-bold text-[#141A17]">{n.title}</span>
                      <span className="text-[11px] text-[#6B756F] shrink-0">{n.time}</span>
                    </div>
                    <p className="text-[12px] text-[#5C6660] leading-relaxed">{n.body}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
