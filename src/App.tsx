import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { AlertCircle, Bell, BellOff, Camera, Search, X } from 'lucide-react';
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
  INITIAL_CHAT_THREADS,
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
} from './components/CameraAndDetailScreens';
import {
  MANUAL_DISPOSAL_CATALOG,
  ManualDisposalEntry,
  buildManualScanResult,
  compressImageFileToJpeg640,
  extractBase64Data,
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

function generatePartnerReply(
  ctx: PartnerReplyContext,
  partnerName: string,
  priceKrw: number,
  options?: { isGiver?: boolean; isFirstPartnerReply?: boolean },
): string {
  const isGiver = Boolean(options?.isGiver);
  const isFirstPartnerReply = Boolean(options?.isFirstPartnerReply);
  const userText = ctx.text || '';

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
    return `${ctx.ecoPayAmount > 0 ? `${ctx.ecoPayAmount.toLocaleString()}원 ` : ''}송금 확인했습니다! 약속된 시간에 맞춰 준비해 둘게요 🌱`;
  }
  if (ctx.hasImage) {
    return '사진 확인했습니다! 깔끔하네요. 편하신 거래 시간 알려주세요 😊';
  }
  if (userText.includes('무료나눔')) {
    return '네! 안녕하세요 😊 오늘 저녁 7시 이후로 편하신 시간에 가능해요. 문고리 비대면 약속 잡아드릴까요?';
  }
  if (userText.includes('알뜰구매')) {
    return `안녕하세요! 상태 아주 깨끗하고 정상 작동합니다. ${priceKrw > 0 ? `${priceKrw.toLocaleString()}원에` : ''} 바로 거래 가능해요!`;
  }
  if (userText.includes('문고리')) {
    return '좋아요! 하단 + 버튼에서 [문고리 약속] 카드를 보내주시면 공동현관 정보랑 시간 맞춰둘게요 🚪';
  }
  return `${partnerName}입니다! 메시지 확인했어요. 원하시는 수령 시간이나 문고리 위치를 알려주시면 바로 맞춰드릴게요 😊`;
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
    const stored = loadStored<ChatThread[]>(STORAGE_KEYS.chats, INITIAL_CHAT_THREADS);
    // Decouple legacy chat-3 teddy bear thread from listing 1107 and normalize deterministic partner avatars
    return stored.map((t) => {
      const normalizedCategory: ListingCategory | undefined =
        (t.listingCategory as string) === '나눔요청' ? '구함' : t.listingCategory;
      const base = normalizedCategory !== t.listingCategory ? { ...t, listingCategory: normalizedCategory } : t;
      const fixedListing =
        base.id === 'chat-3' && base.listingId === '11111111-1111-4111-8111-111111111107'
          ? { ...base, listingId: '11111111-1111-4111-8111-111111111199' }
          : base;
      const rawThreadImg = fixedListing.listingImageUrl?.trim() || '';
      const fixedThreadImg =
        fixedListing.listingCategory !== '구함' &&
        (rawThreadImg.startsWith('data:image/svg+xml') ||
          rawThreadImg.includes('plus.unsplash.com'))
          ? resolveRealPhotoForListing(fixedListing.listingTitle, fixedListing.listingId)
          : fixedListing.listingImageUrl;
      return {
        ...fixedListing,
        listingImageUrl: fixedThreadImg,
        partnerAvatar: getUserAvatar(fixedListing.partnerName),
      };
    });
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
  const [activeChatThreadId, setActiveChatThreadId] = useState<string>(INITIAL_CHAT_THREADS[0].id);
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
  const [visionRecoveryState, setVisionRecoveryState] = useState<{
    open: boolean;
    message: string;
    imageDataUrl?: string;
  } | null>(null);
  const [manualSearchQuery, setManualSearchQuery] = useState('');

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
    try {
      localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(chatThreads));
    } catch {
      // Ignore
    }
  }, [chatThreads]);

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

  // Purge any previously created self-chat threads (e.g. '지구는내가지킨다님과의 대화')
  useEffect(() => {
    setChatThreads((prev) => {
      const filtered = prev.filter((t) => !isSelfChatThread(t, profile.nickname));
      return filtered.length === prev.length ? prev : filtered;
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
    setVisionRecoveryState(null);
    setScreen('disposal_detail');
  }, []);

  const handleSelectManualEntry = (entry: ManualDisposalEntry) => {
    const manualScan = buildManualScanResult(
      entry,
      profile.district,
      visionRecoveryState?.imageDataUrl,
    );
    completeScanAndOpenDetail(manualScan);
  };

  // Unified Real Gemini 3-Step Vision Analysis Pipeline (Zero fake PET bottle dummy fallback)
  const handleAnalyzeImage = async (
    input: File | ImageAnalysisPayload,
  ): Promise<void> => {
    let compressed: ImageAnalysisPayload;
    if (input instanceof File) {
      try {
        compressed = await compressImageFileToJpeg640(input);
      } catch {
        try {
          compressed = await readFileAsDataUrlPayload(input);
        } catch {
          setManualSearchQuery('');
          setVisionRecoveryState({
            open: true,
            message:
              '사진 파일을 읽지 못했습니다. 다른 사진으로 다시 촬영하거나 아래에서 품목을 직접 선택해 주세요.',
          });
          return;
        }
      }
    } else {
      compressed = {
        ...input,
        base64Data: input.base64Data || extractBase64Data(input.dataUrl),
      };
    }

    const cleanBase64 = extractBase64Data(compressed.base64Data || compressed.dataUrl);
    if (!cleanBase64 || cleanBase64.length < 20) {
      setManualSearchQuery('');
      setVisionRecoveryState({
        open: true,
        message:
          '사물을 명확히 인식하지 못했습니다. 사물이 잘 보이게 다시 촬영하거나 아래에서 품목을 직접 선택해 주세요.',
      });
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch('/api/vision/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: cleanBase64,
          mimeType: compressed.mimeType || 'image/jpeg',
          district: profile.district,
        }),
      });
      clearTimeout(timeoutId);

      const data = (await res.json().catch(() => null)) as {
        isObject?: boolean;
        nonObjectReason?: string;
        step1_identifiedObject?: string;
        step2_materialComposition?: string;
        step3_disposalCategory?: ScanResult['materialCategory'];
        disposalLocation?: string;
        isRecyclable?: boolean;
        howToDisposeSteps?: string[];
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

      if (
        res.ok &&
        data &&
        data.isObject !== false &&
        data.step1_identifiedObject &&
        data.step2_materialComposition &&
        data.step3_disposalCategory &&
        Array.isArray(data.howToDisposeSteps) &&
        data.howToDisposeSteps.length > 0
      ) {
        const step1Name = data.step1_identifiedObject.trim();
        const step2Material = data.step2_materialComposition.trim();
        const step3Category = data.step3_disposalCategory;
        const isRecyclable =
          typeof data.isRecyclable === 'boolean'
            ? data.isRecyclable
            : !step3Category.includes('일반쓰레기');
        const disposalLoc = data.disposalLocation?.trim() || step2Material;
        const confidenceScore =
          typeof data.confidenceScore === 'number' && Number.isFinite(data.confidenceScore)
            ? Math.min(99.9, Math.max(50, data.confidenceScore))
            : 88.5;

        const geminiScan: ScanResult = {
          id: `scan-${Date.now()}`,
          imageUrl: compressed.dataUrl,
          item_name: step1Name,
          step1_identifiedObject: step1Name,
          step2_materialComposition: step2Material,
          step3_disposalCategory: step3Category,
          material_type: step3Category,
          materialCategory: step3Category,
          subMaterialDetail: step2Material,
          isRecyclable,
          disposal_type: `${profile.district} · ${disposalLoc}`,
          confidence: confidenceScore,
          fine_warning:
            data.ecoTip ||
            '내용물을 비우지 않거나 다른 재질과 혼합 배출 시 과태료가 부과될 수 있어요.',
          ecoTip: data.ecoTip || undefined,
          steps: data.howToDisposeSteps.slice(0, 3),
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
        return;
      }

      setManualSearchQuery('');
      setVisionRecoveryState({
        open: true,
        message:
          data?.nonObjectReason && data.nonObjectReason.trim().length > 0
            ? `${data.nonObjectReason.trim()} 사물이 잘 보이게 다시 촬영하거나 아래에서 품목을 직접 선택해 주세요.`
            : data?.error ||
              '사물을 명확히 인식하지 못했습니다. 사물이 잘 보이게 다시 촬영하거나 아래에서 품목을 직접 선택해 주세요.',
        imageDataUrl: compressed.dataUrl,
      });
    } catch {
      clearTimeout(timeoutId);
      setManualSearchQuery('');
      setVisionRecoveryState({
        open: true,
        message:
          '사물을 명확히 인식하지 못했습니다. 사물이 잘 보이게 다시 촬영하거나 아래에서 품목을 직접 선택해 주세요.',
        imageDataUrl: compressed.dataUrl,
      });
    }
  };

  const handleHomeAlbumUpload = async (file: File) => {
    setIsAnalyzingAlbum(true);
    try {
      await Promise.all([
        new Promise<void>((resolve) => setTimeout(resolve, 800)),
        handleAnalyzeImage(file),
      ]);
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

    const existing = chatThreads.find(
      (t) => t.listingId === listing.id && !isSelfChatThread(t, profile.nickname),
    );
    if (existing) {
      setActiveChatThreadId(existing.id);
    } else {
      const newThread: ChatThread = {
        id: `chat-${Date.now()}`,
        listingId: listing.id,
        listingTitle: listing.title,
        listingPriceKrw: listing.price_krw,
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
        messages: [], // Partner never speaks first!
      };
      setChatThreads((prev) => [newThread, ...prev]);
      setActiveChatThreadId(newThread.id);
    }
    setOpenDoorOnChatEnter(openDoor);
    setScreen('chat_room');
  };

  const handleSendMessage = (threadId: string, message: ChatMessage) => {
    setChatThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              unreadCount: 0,
              lastTimeText: '방금 전',
              messages: [...t.messages, message],
            }
          : t,
      ),
    );
  };

  const handlePartnerReply = (threadId: string, ctx: PartnerReplyContext) => {
    const target = chatThreads.find((t) => t.id === threadId);
    if (
      !target ||
      isSelfChatThread(target, profile.nickname) ||
      target.status === 'completed' ||
      completedListingIds.includes(target.listingId)
    ) {
      return;
    }
    const partnerName = target.partnerName || '이웃';
    const priceKrw = target.listingPriceKrw ?? 0;
    const linkedListing = listings.find((l) => l.id === target.listingId);
    const resolvedCategory = linkedListing?.category ?? target.listingCategory;
    const resolvedSellerName =
      linkedListing?.seller_name ?? target.sellerName ?? target.partnerName;
    const isGiver =
      resolvedCategory === '구함'
        ? resolvedSellerName !== profile.nickname
        : resolvedSellerName === profile.nickname;
    const isFirstPartnerReply = !target.messages.some((m) => m.sender === 'partner');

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
        }),
        timeText,
      };
      setChatThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                lastTimeText: '방금 전',
                messages: [...t.messages, replyMsg],
              }
            : t,
        ),
      );
    }, 550);
  };

  const handleDeleteChatThread = (threadId: string) => {
    setChatThreads((prev) => {
      const next = prev.filter((t) => t.id !== threadId);
      try {
        localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    showToast('채팅방이 삭제되었습니다.');
  };

  const handleCompleteShare = (threadId: string) => {
    const target = chatThreads.find((t) => t.id === threadId);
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
  const visibleChatThreads = chatThreads.filter((t) => !isSelfChatThread(t, profile.nickname));
  const activeThread =
    visibleChatThreads.find((t) => t.id === activeChatThreadId) ?? visibleChatThreads[0];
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
    <div className="min-h-screen w-full bg-[#E5E7EB] flex items-center justify-center p-2 sm:p-4">
      {/* Strict 390x844px Smartphone Mobile Frame */}
      <div className="w-[390px] h-[844px] max-h-[95vh] rounded-[36px] shadow-2xl border-[6px] border-gray-900 bg-white overflow-hidden relative flex flex-col">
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
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[60] max-w-[340px] px-4 py-2.5 rounded-2xl bg-[#141A17]/95 text-white text-[12.5px] font-bold shadow-xl text-center">
            {toastMsg}
          </div>
        )}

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
            onClose={() => setScreen('home')}
            onAnalyzeImage={handleAnalyzeImage}
            onQuickClassifyResult={completeScanAndOpenDetail}
            onOpenManualPicker={(notice) => {
              setManualSearchQuery('');
              setVisionRecoveryState({
                open: true,
                message:
                  notice ||
                  '사물을 직접 선택하면 우리 동네 기준 분리배출 방법을 바로 안내해 드릴게요.',
              });
            }}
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
              setActiveChatThreadId(threadId);
              setChatThreads((prev) =>
                prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t)),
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
            profile={profile}
            openDoorPromiseInitially={openDoorOnChatEnter}
            onClearInitialDoorPromise={() => setOpenDoorOnChatEnter(false)}
            onBack={() => setScreen('chat_list')}
            onNavigate={setScreen}
            onOpenListingDetail={handleOpenListingFromChat}
            onSendMessage={handleSendMessage}
            onPartnerReply={handlePartnerReply}
            onCompleteShare={handleCompleteShare}
          />
        )}

        {screen === 'calendar' && (
          <CalendarScreen profile={profile} onNavigate={setScreen} />
        )}

        {screen === 'map' && (
          <MapScreen profile={profile} onNavigate={setScreen} />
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

        {showBottomNav && <BottomNav activeScreen={screen} onNavigate={setScreen} />}

        {/* Global Notification Center Drawer */}
        {showNotifDrawer && (
          <div className="absolute inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-end justify-center">
            <div className="w-full bg-white rounded-t-3xl p-5 shadow-2xl max-h-[75%] flex flex-col">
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
        {/* Vision Recognition Recovery / Manual Item Picker Modal */}
        {visionRecoveryState?.open && (
          <div className="absolute inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-end justify-center">
            <div className="w-full bg-white rounded-t-3xl p-5 shadow-2xl max-h-[85%] flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-3 shrink-0">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0 mt-0.5">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-extrabold text-[#141A17] leading-snug">
                      품목 직접 선택 또는 다시 촬영
                    </h3>
                    <p className="text-[12.5px] text-[#5C6660] leading-relaxed mt-0.5">
                      {visionRecoveryState.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setVisionRecoveryState(null)}
                  aria-label="닫기"
                  className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {visionRecoveryState.imageDataUrl && (
                <div className="mb-3 rounded-2xl border border-[#E5EBE7] bg-[#F7F9F8] p-2 flex items-center gap-3 shrink-0">
                  <img
                    src={visionRecoveryState.imageDataUrl}
                    alt="촬영한 이미지"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#E8ECEA]"
                  />
                  <div className="text-[12px] text-[#5C6660] leading-snug">
                    방금 촬영한 사진과 함께 아래에서 품목을 고르면 바로 분리배출 방법을 확인할 수 있어요.
                  </div>
                </div>
              )}

              <div className="relative mb-3 shrink-0">
                <Search className="w-4 h-4 text-[#8C9690] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={manualSearchQuery}
                  onChange={(e) => setManualSearchQuery(e.target.value)}
                  placeholder="품목명 검색 (예: 마우스, 충전기, 페트병, 종이박스)"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#DCE3DF] bg-[#F7F9F8] text-[13px] font-medium text-[#141A17] placeholder:text-[#8C9690] focus:outline-none focus:border-[#0A6E4E]"
                />
              </div>

              <div className="overflow-y-auto space-y-2 pr-1 flex-1">
                {MANUAL_DISPOSAL_CATALOG.filter((entry) => {
                  const q = manualSearchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    entry.objectName.toLowerCase().includes(q) ||
                    entry.keywords.toLowerCase().includes(q) ||
                    entry.disposalCategory.toLowerCase().includes(q) ||
                    entry.materialComposition.toLowerCase().includes(q)
                  );
                }).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelectManualEntry(entry)}
                    className="w-full text-left p-3 rounded-2xl border border-[#E5EBE7] bg-white hover:border-[#0A6E4E] hover:bg-[#F2FAF6] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[13.5px] font-extrabold text-[#141A17]">
                        {entry.objectName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11px] font-bold shrink-0">
                        {entry.disposalCategory}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#5C6660] truncate">
                      소재: {entry.materialComposition}
                    </p>
                  </button>
                ))}
              </div>

              <div className="pt-3 mt-3 border-t border-[#E5EBE7] grid grid-cols-2 gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setVisionRecoveryState(null)}
                  className="h-11 rounded-xl border border-[#DCE3DF] bg-white text-[#141A17] font-bold text-[13.5px] cursor-pointer"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisionRecoveryState(null);
                    setScreen('camera');
                  }}
                  className="h-11 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>다시 촬영하기</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
