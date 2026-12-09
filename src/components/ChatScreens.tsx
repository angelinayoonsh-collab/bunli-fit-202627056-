import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ArrowLeft,
  Bell,
  LogOut,
  Check,
  Plus,
  X,
  Send,
  Camera,
  Image as ImageIcon,
  DoorClosed,
  Wallet,
  MessageSquare,
  MapPin,
  Lock,
  Leaf,
  ChevronRight,
} from 'lucide-react';
import {
  ChatMessage,
  ChatThread,
  DoorPromiseData,
  Listing,
  PartnerReplyContext,
  ScreenId,
  UserProfile,
} from '../types';
import { ListingThumbnail } from './MarketScreens';
import { getUserAvatar } from '../utils/userAvatars';
import { UserAvatarImg } from './UserAvatarImg';

interface ChatListScreenProps {
  threads: ChatThread[];
  onBack: () => void;
  onSelectThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onOpenNotifications: () => void;
}

const SWIPE_DELETE_WIDTH = 96;
const SWIPE_SNAP_THRESHOLD = 40;

interface SwipeableChatRowProps {
  thread: ChatThread;
  isOpen: boolean;
  hasOtherOpen: boolean;
  onToggleOpen: (id: string | null) => void;
  onSelect: (id: string) => void;
  onRequestLeave: (thread: ChatThread) => void;
}

const SwipeableChatRow: React.FC<SwipeableChatRowProps> = ({
  thread,
  isOpen,
  hasOtherOpen,
  onToggleOpen,
  onSelect,
  onRequestLeave,
}) => {
  const [dragOffsetX, setDragOffsetX] = useState<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const baseOffsetRef = useRef(0);
  const axisLockRef = useRef<'x' | 'y' | null>(null);
  const isDraggingRef = useRef(false);
  const didSwipeRef = useRef(false);
  const closedOthersRef = useRef(false);
  const suppressClickRef = useRef(false);
  const dragOffsetRef = useRef<number | null>(null);
  const suppressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  const offsetX = dragOffsetX !== null ? dragOffsetX : isOpen ? -SWIPE_DELETE_WIDTH : 0;

  const scheduleClickSuppression = () => {
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 150);
  };

  const commitDrag = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    const finalOffset = dragOffsetRef.current;
    const baseOffset = baseOffsetRef.current;
    const swiped = didSwipeRef.current;

    if (swiped) {
      scheduleClickSuppression();
    }

    if (finalOffset !== null) {
      if (baseOffset === 0) {
        onToggleOpen(finalOffset <= -SWIPE_SNAP_THRESHOLD ? thread.id : null);
      } else {
        onToggleOpen(finalOffset > -(SWIPE_DELETE_WIDTH - 28) ? null : thread.id);
      }
    }

    dragOffsetRef.current = null;
    setDragOffsetX(null);
    startXRef.current = null;
    startYRef.current = null;
    axisLockRef.current = null;
    didSwipeRef.current = false;
    closedOthersRef.current = false;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
    baseOffsetRef.current = isOpen ? -SWIPE_DELETE_WIDTH : 0;
    axisLockRef.current = null;
    isDraggingRef.current = true;
    didSwipeRef.current = false;
    closedOthersRef.current = false;
    dragOffsetRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || startXRef.current === null || startYRef.current === null) return;
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;

    if (!axisLockRef.current && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      axisLockRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }
    if (axisLockRef.current !== 'x') return;

    didSwipeRef.current = true;
    if (hasOtherOpen && !closedOthersRef.current) {
      closedOthersRef.current = true;
      onToggleOpen(null);
    }
    const next = Math.max(-SWIPE_DELETE_WIDTH, Math.min(0, baseOffsetRef.current + dx));
    dragOffsetRef.current = next;
    setDragOffsetX(next);
  };

  const handleTouchEnd = () => {
    commitDrag();
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    startXRef.current = e.clientX;
    baseOffsetRef.current = isOpen ? -SWIPE_DELETE_WIDTH : 0;
    isDraggingRef.current = true;
    didSwipeRef.current = false;
    closedOthersRef.current = false;
    dragOffsetRef.current = null;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || startXRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    if (!didSwipeRef.current && Math.abs(dx) <= 6) return;

    didSwipeRef.current = true;
    if (hasOtherOpen && !closedOthersRef.current) {
      closedOthersRef.current = true;
      onToggleOpen(null);
    }
    const next = Math.max(-SWIPE_DELETE_WIDTH, Math.min(0, baseOffsetRef.current + dx));
    dragOffsetRef.current = next;
    setDragOffsetX(next);
  };

  const handleMouseUp = () => {
    commitDrag();
  };

  const handleMouseLeave = () => {
    commitDrag();
  };

  const lastMsg = thread.messages[thread.messages.length - 1];
  const previewText = lastMsg
    ? lastMsg.doorPromise
      ? '🚪 문고리 비대면 약속 카드가 확정되었어요'
      : lastMsg.ecoPayAmount !== undefined
        ? `💸 에코페이 ${lastMsg.ecoPayAmount.toLocaleString()}원 송금 완료`
        : lastMsg.imageUrl
          ? '📷 사진을 보냈습니다.'
          : lastMsg.text || ''
    : '의향 칩을 눌러 나눔 대화를 시작해 보세요.';

  return (
    <div className="relative overflow-hidden bg-white select-none">
      {/* Hidden Red Leave Action Layer (revealed on left swipe) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRequestLeave(thread);
        }}
        aria-label={`${thread.partnerName} 방 나가기`}
        className="absolute inset-y-0 right-0 w-24 bg-[#EF4444] hover:bg-[#DC2626] text-white flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
      >
        <LogOut className="w-4 h-4" />
        <span className="text-[12px] font-bold">방 나가기</span>
      </button>

      {/* Foreground Sliding Card Layer */}
      <div
        role="button"
        tabIndex={0}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={() => {
          if (suppressClickRef.current) return;
          if (isOpen) {
            onToggleOpen(null);
            return;
          }
          if (hasOtherOpen) {
            onToggleOpen(null);
          }
          onSelect(thread.id);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isOpen) {
              onToggleOpen(null);
              return;
            }
            onSelect(thread.id);
          }
        }}
        style={{ transform: `translateX(${offsetX}px)` }}
        className={`relative z-10 w-full bg-white px-4 py-3.5 flex items-center gap-3 text-left hover:bg-[#F7FAF8] cursor-pointer touch-pan-y ${
          dragOffsetX === null ? 'transition-transform duration-200 ease-out' : ''
        }`}
      >
        <UserAvatarImg
          nickname={thread.partnerName}
          src={getUserAvatar(thread.partnerName)}
          alt={thread.partnerName}
          className="w-12 h-12 rounded-full object-cover border border-[#E5EBE7] shrink-0"
        />

        <div className="flex-1 min-w-0">
          {thread.status === 'completed' && (
            <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[10.5px] font-bold mb-1">
              나눔 완료
            </span>
          )}
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[14.5px] font-extrabold text-[#141A17] truncate">
              {thread.partnerName}
            </span>
            <span className="text-[11.5px] text-[#6B756F] truncate">
              · {thread.partnerDistrict} · {thread.lastTimeText}
            </span>
          </div>
          <p className="text-[12.5px] text-[#5C6660] truncate">{previewText}</p>
        </div>

        {thread.unreadCount > 0 && (
          <span className="w-5 h-5 rounded-full bg-[#0A6E4E] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
            {thread.unreadCount}
          </span>
        )}

        <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#E5EBE7] shrink-0">
          <ListingThumbnail
            itemId={thread.listingId}
            imageUrl={thread.listingImageUrl}
            title={thread.listingTitle}
            category={thread.listingCategory ?? (thread.listingPriceKrw > 0 ? '알뜰판매' : '무료나눔')}
            variant="mini"
          />
        </div>
      </div>
    </div>
  );
};

export const ChatListScreen: React.FC<ChatListScreenProps> = ({
  threads,
  onBack,
  onSelectThread,
  onDeleteThread,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [openSwipeId, setOpenSwipeId] = useState<string | null>(null);
  const [pendingLeaveThread, setPendingLeaveThread] = useState<ChatThread | null>(null);

  const activeCount = threads.filter((t) => t.status === 'active').length;
  const completedCount = threads.filter((t) => t.status === 'completed').length;

  const filtered = threads.filter((t) => {
    if (filter === 'active') return t.status === 'active';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#F7F9F8] overflow-hidden relative">
      <header className="h-[54px] px-4 bg-white border-b border-[#EEF2EF] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로가기"
          className="w-9 h-9 -ml-1.5 flex items-center justify-center text-[#141A17] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-[16px] font-bold text-[#141A17]">나눔 채팅 목록</span>
        <span className="w-9" />
      </header>

      <div className="flex-1 overflow-y-auto overscroll-y-contain no-scrollbar p-4 space-y-3 pb-[84px]">
        {/* Filter Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setOpenSwipeId(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border cursor-pointer ${
              filter === 'all'
                ? 'bg-[#064E38] text-white border-[#064E38]'
                : 'bg-white text-[#5C6660] border-[#DCE3DF]'
            }`}
          >
            전체 {threads.length}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('active');
              setOpenSwipeId(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border cursor-pointer ${
              filter === 'active'
                ? 'bg-[#064E38] text-white border-[#064E38]'
                : 'bg-white text-[#5C6660] border-[#DCE3DF]'
            }`}
          >
            진행 중인 나눔 {activeCount}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('completed');
              setOpenSwipeId(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border cursor-pointer ${
              filter === 'completed'
                ? 'bg-[#064E38] text-white border-[#064E38]'
                : 'bg-white text-[#5C6660] border-[#DCE3DF]'
            }`}
          >
            나눔 완료 {completedCount}
          </button>
        </div>

        {/* Threads Card Container */}
        <div className="rounded-2xl bg-white border border-[#E5EBE7] divide-y divide-[#EEF2EF] overflow-hidden">
          {threads.length === 0 ? (
            <div className="py-14 px-6 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#EAF7F1] text-[#0A6E4E] flex items-center justify-center mb-3">
                <MessageSquare className="w-6 h-6" />
              </div>
              <p className="text-[13.5px] font-semibold text-[#4B5563] leading-relaxed break-keep">
                아직 진행 중인 나눔·거래 대화가 없어요. 동네 마켓에서 필요한 물건을 찾거나 내 물건을 나눠보세요!
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[#6B756F]">
              해당하는 나눔 채팅방이 없어요.
            </div>
          ) : (
            filtered.map((thread) => (
              <SwipeableChatRow
                key={thread.id}
                thread={thread}
                isOpen={openSwipeId === thread.id}
                hasOtherOpen={Boolean(openSwipeId && openSwipeId !== thread.id)}
                onToggleOpen={setOpenSwipeId}
                onSelect={onSelectThread}
                onRequestLeave={(target) => setPendingLeaveThread(target)}
              />
            ))
          )}
        </div>
      </div>

      {/* Leave Chat Room Confirmation Modal */}
      {pendingLeaveThread && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50 px-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-chat-modal-title"
            className="w-full max-w-[320px] rounded-3xl bg-white p-5 shadow-2xl space-y-4 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#EF4444] flex items-center justify-center mx-auto">
              <LogOut className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h4
                id="leave-chat-modal-title"
                className="text-[16.5px] font-extrabold text-[#141A17]"
              >
                채팅방 나가기
              </h4>
              <p className="text-[14px] font-bold text-[#1F2937] leading-snug">
                정말 방을 나가실건가요?
              </p>
              <p className="text-[12.5px] text-[#6B756F] leading-relaxed break-keep">
                나가기를 하면 대화 내용이 모두 삭제되고 목록에서 사라집니다.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPendingLeaveThread(null);
                  setOpenSwipeId(null);
                }}
                className="h-11 rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F7F9F8] text-[#4D5751] text-[14px] font-bold cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = pendingLeaveThread.id;
                  setPendingLeaveThread(null);
                  setOpenSwipeId(null);
                  onDeleteThread(targetId);
                }}
                className="h-11 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-[14px] font-bold cursor-pointer"
              >
                나가기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Embedded Leaflet mini-map for Door-Handle Promise Card
const PromiseMiniMap: React.FC<{ lat: number; lon: number }> = ({ lat, lon }) => {
  const mapElRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapElRef.current) return;
    const map = L.map(mapElRef.current, {
      center: [lat, lon],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
    L.circleMarker([lat, lon], {
      radius: 8,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#0A6E4E',
      fillOpacity: 1,
    }).addTo(map);
    return () => {
      map.remove();
    };
  }, [lat, lon]);

  return <div ref={mapElRef} className="w-full h-[108px] rounded-xl overflow-hidden border border-[#CFEADF]" />;
};

// Interactive Leaflet pin-picker modal for Door-Handle Promise
const MapPinPickerModal: React.FC<{
  initialLat: number;
  initialLon: number;
  initialLabel: string;
  onClose: () => void;
  onConfirm: (lat: number, lon: number, label: string) => void;
}> = ({ initialLat, initialLon, initialLabel, onClose, onConfirm }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ lat: initialLat, lon: initialLon });
  const [label, setLabel] = useState(initialLabel);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, {
      center: [initialLat, initialLon],
      zoom: 16,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(map);

    const marker = L.circleMarker([initialLat, initialLon], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: '#0A6E4E',
      fillOpacity: 1,
    }).addTo(map);

    map.on('click', async (ev: L.LeafletMouseEvent) => {
      const { lat, lng } = ev.latlng;
      marker.setLatLng([lat, lng]);
      setCoords({ lat, lon: lng });
      try {
        const res = await fetch(`/api/geocode/reverse?lat=${lat}&lon=${lng}`);
        if (res.ok) {
          const d = (await res.json()) as { fullAddress?: string };
          if (d.fullAddress) {
            setLabel(`${d.fullAddress} 문 앞`);
          }
        }
      } catch {
        // Keep existing label if reverse geocode fails
      }
    });

    return () => {
      map.remove();
    };
  }, [initialLat, initialLon]);

  return (
    <div className="absolute inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="w-full bg-white rounded-3xl overflow-hidden shadow-2xl">
        <div className="px-4 py-3 border-b border-[#EEF2EF] flex items-center justify-between">
          <span className="text-[15px] font-extrabold text-[#141A17]">지도에서 문고리 위치 찍기</span>
          <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center cursor-pointer">
            <X className="w-5 h-5 text-[#5C6660]" />
          </button>
        </div>
        <div ref={containerRef} className="w-full h-[250px]" />
        <div className="p-4 space-y-3">
          <div className="text-[12px] text-[#5C6660]">
            지도를 터치하여 정확한 비대면 수령 핀 위치를 지정하세요.
          </div>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-[#DCE3DF] text-[13px]"
          />
          <button
            type="button"
            onClick={() => onConfirm(coords.lat, coords.lon, label)}
            className="w-full h-11 rounded-xl bg-[#0A6E4E] text-white font-bold text-[14px] cursor-pointer"
          >
            이 위치로 설정하기
          </button>
        </div>
      </div>
    </div>
  );
};

interface ChatRoomScreenProps {
  thread: ChatThread;
  listing?: Listing;
  isListingCompleted?: boolean;
  isPartnerTyping?: boolean;
  profile: UserProfile;
  openDoorPromiseInitially?: boolean;
  onClearInitialDoorPromise: () => void;
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenListingDetail: (thread: ChatThread) => void;
  onSendMessage: (threadId: string, message: ChatMessage) => void;
  onPartnerReply: (threadId: string, ctx: PartnerReplyContext) => void;
  onCompleteShare: (threadId: string) => void;
  onLeaveThread?: (threadId: string) => void;
}

export const ChatRoomScreen: React.FC<ChatRoomScreenProps> = ({
  thread,
  listing,
  isListingCompleted = false,
  isPartnerTyping = false,
  profile,
  openDoorPromiseInitially = false,
  onClearInitialDoorPromise,
  onBack,
  onNavigate,
  onOpenListingDetail,
  onSendMessage,
  onPartnerReply,
  onCompleteShare,
  onLeaveThread,
}) => {
  const isThreadCompleted = thread.status === 'completed' || isListingCompleted;
  const resolvedCategory = listing?.category ?? thread.listingCategory;
  const resolvedSellerName =
    listing?.seller_name ?? thread.sellerName ?? thread.partnerName;
  const isListingOwner = resolvedSellerName === profile.nickname;
  const isGiver =
    resolvedCategory === '구함'
      ? resolvedSellerName !== profile.nickname
      : isListingOwner;
  const isReceiver = !isGiver;
  const baseListingPrice = Math.max(0, listing?.price_krw ?? thread.listingPriceKrw ?? 0);
  const isPaidSale =
    baseListingPrice > 0 ||
    resolvedCategory === '알뜰판매';
  const canUseEcoPay =
    isPaidSale &&
    !isListingOwner &&
    !isGiver &&
    !isThreadCompleted;
  const minPrice = Math.max(
    0,
    listing?.min_price_krw ?? thread.listingMinPriceKrw ?? baseListingPrice,
  );
  const maxPrice = Math.max(
    minPrice,
    listing?.max_price_krw ?? thread.listingMaxPriceKrw ?? baseListingPrice,
  );
  const isSingleFixedPrice = minPrice === maxPrice;
  const virtualEcoPayBalance = profile.ecoPayBalance ?? 50000;

  const [inputText, setInputText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showDoorModal, setShowDoorModal] = useState(openDoorPromiseInitially);
  const [showPinPicker, setShowPinPicker] = useState(false);
  const [showEcoPayModal, setShowEcoPayModal] = useState(false);
  const [ecoPayAmount, setEcoPayAmount] = useState(
    String(minPrice > 0 ? minPrice : baseListingPrice),
  );

  // Door promise form
  const [dayLabel, setDayLabel] = useState('오늘(목)');
  const [timeText, setTimeText] = useState('07:30 PM');
  const [locationText, setLocationText] = useState(`${profile.dong} 142-12 해피빌 302호 문 앞`);
  const [passcode, setPasscode] = useState('종 모양 + 3020');
  const [pinCoords, setPinCoords] = useState({ lat: profile.lat, lon: profile.lon });

  const albumInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openDoorPromiseInitially && !isThreadCompleted) {
      setShowDoorModal(true);
      onClearInitialDoorPromise();
    } else if (openDoorPromiseInitially && isThreadCompleted) {
      onClearInitialDoorPromise();
    }
  }, [openDoorPromiseInitially, isThreadCompleted, onClearInitialDoorPromise]);

  useEffect(() => {
    if (isThreadCompleted) {
      setDrawerOpen(false);
      setShowDoorModal(false);
      setShowEcoPayModal(false);
    }
  }, [isThreadCompleted]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread.messages.length, drawerOpen, isPartnerTyping]);

  const nowTimeText = () => {
    const d = new Date();
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? '오후' : '오전';
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${ampm} ${hh}:${m}`;
  };

  const dispatchText = (text: string, isQuickChip = false) => {
    if (isThreadCompleted) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    const msg: ChatMessage = {
      id: `m-${Date.now()}`,
      sender: 'me',
      text: trimmed,
      timeText: nowTimeText(),
    };
    onSendMessage(thread.id, msg);
    if (!isQuickChip) {
      setInputText('');
    }
    onPartnerReply(thread.id, { text: trimmed, isQuickChip });
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isThreadCompleted) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSendMessage(thread.id, {
          id: `m-img-${Date.now()}`,
          sender: 'me',
          imageUrl: reader.result,
          timeText: nowTimeText(),
        });
        setDrawerOpen(false);
        onPartnerReply(thread.id, { hasImage: true });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSendDoorPromise = () => {
    if (isThreadCompleted) return;
    const promise: DoorPromiseData = {
      dayLabel,
      timeText,
      locationText: locationText.trim() || `${profile.dong} 문 앞`,
      passcode: passcode.trim(),
      lat: pinCoords.lat,
      lon: pinCoords.lon,
    };
    onSendMessage(thread.id, {
      id: `m-door-${Date.now()}`,
      sender: 'me',
      doorPromise: promise,
      timeText: nowTimeText(),
    });
    setShowDoorModal(false);
    setDrawerOpen(false);
    onPartnerReply(thread.id, { doorPromise: promise });
  };

  const trimmedEcoPayInput = ecoPayAmount.trim();
  const parsedEcoPayAmount = /^\d+$/.test(trimmedEcoPayInput)
    ? Number(trimmedEcoPayInput)
    : Number.NaN;
  const isOutOfPriceRange =
    !Number.isFinite(parsedEcoPayAmount) ||
    parsedEcoPayAmount < minPrice ||
    parsedEcoPayAmount > maxPrice;
  const isInsufficientBalance =
    Number.isFinite(parsedEcoPayAmount) && parsedEcoPayAmount > virtualEcoPayBalance;
  const isEcoPaySubmitDisabled = !canUseEcoPay || isOutOfPriceRange || isInsufficientBalance;

  const handleOpenEcoPayModal = () => {
    if (!canUseEcoPay) return;
    setEcoPayAmount(String(minPrice > 0 ? minPrice : baseListingPrice));
    setShowEcoPayModal(true);
  };

  const handleSendEcoPay = () => {
    if (isEcoPaySubmitDisabled) return;
    const amt = isSingleFixedPrice ? minPrice : parsedEcoPayAmount;
    onSendMessage(thread.id, {
      id: `m-pay-${Date.now()}`,
      sender: 'me',
      ecoPayAmount: amt,
      timeText: nowTimeText(),
    });
    setShowEcoPayModal(false);
    setDrawerOpen(false);
    onPartnerReply(thread.id, { ecoPayAmount: amt });
  };

  return (
    <div className="flex-1 h-full min-h-0 flex flex-col bg-[#F5F7F6] overflow-hidden relative">
      {/* Header */}
      <header className="h-[54px] px-4 bg-white border-b border-[#EEF2EF] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로가기"
          className="w-9 h-9 -ml-1.5 flex items-center justify-center text-[#141A17] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-[16px] font-bold text-[#141A17]">나눔 채팅방</span>
        <div className="flex items-center gap-1.5">
          {onLeaveThread && (
            <button
              type="button"
              onClick={() => onLeaveThread(thread.id)}
              aria-label="채팅방 나가기"
              className="px-2.5 py-1.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>채팅방 나가기</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('mypage')}
            aria-label="마이페이지"
            className="w-9 h-9 -mr-1.5 flex items-center justify-center cursor-pointer"
          >
            <img
              src={profile.avatarUrl}
              alt={profile.nickname}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover border border-[#DCE3DF]"
            />
          </button>
        </div>
      </header>

      {/* Item Context Strip */}
      <div className="bg-white border-b border-[#E5EBE7] px-4 py-2 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onOpenListingDetail(thread)}
          aria-label="원본 게시글 상세 보기"
          className="flex-1 min-w-0 flex items-center justify-between gap-2 rounded-xl -mx-2 px-2 py-1 text-left cursor-pointer hover:bg-gray-50 active:bg-gray-100 transition"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#E5EBE7] shrink-0">
              <ListingThumbnail
                itemId={thread.listingId}
                imageUrl={thread.listingImageUrl}
                title={thread.listingTitle}
                category={
                  listing?.category ??
                  thread.listingCategory ??
                  (thread.listingPriceKrw > 0 ? '알뜰판매' : '무료나눔')
                }
                variant="mini"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-extrabold text-[#141A17] truncate">
                {thread.listingTitle}
              </div>
              <div className="text-[12px] font-bold text-[#0A6E4E] tabular-nums">
                {(listing?.category ?? thread.listingCategory) === '구함' ? (
                  <span className="text-indigo-700">구함 · 요청중</span>
                ) : thread.listingPriceKrw === 0 ? (
                  '무료나눔 0원'
                ) : (
                  `${thread.listingPriceKrw.toLocaleString()}원`
                )}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#8B9590] shrink-0" />
        </button>

        {isListingOwner || isGiver ? (
          isThreadCompleted ? (
            <span className="px-3 py-1.5 rounded-full bg-[#F2F4F3] text-[#6B756F] border border-[#DCE3DF] text-[12px] font-bold whitespace-nowrap shrink-0">
              {isPaidSale
                ? '판매 완료됨'
                : resolvedCategory === '구함' && isListingOwner
                  ? '구함 완료됨'
                  : '나눔 완료됨'}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onCompleteShare(thread.id)}
              className="px-3.5 py-2 rounded-full text-[12px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors bg-[#0A6E4E] hover:bg-[#085C41] text-white"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {isPaidSale
                  ? '판매 완료'
                  : resolvedCategory === '구함' && isListingOwner
                    ? '구함 완료'
                    : '나눔 완료'}
              </span>
            </button>
          )
        ) : isThreadCompleted ? (
          <span className="px-3 py-1.5 rounded-full bg-[#F2F4F3] text-[#6B756F] border border-[#DCE3DF] text-[12px] font-bold whitespace-nowrap shrink-0">
            {resolvedCategory === '구함' ? '구함 완료됨' : '나눔 완료됨'}
          </span>
        ) : null}
      </div>

      {/* Messages Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3">
        {thread.messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF7F1] text-[#0A6E4E] flex items-center justify-center mb-3">
              <MessageSquare className="w-6 h-6" />
            </div>
            <p className="text-[13.5px] text-[#5C6660] leading-relaxed font-medium">
              아래 의향 칩을 누르거나 메시지를 보내
              <br />
              {isGiver
                ? '요청하신 이웃에게 나눔 대화를 시작해 보세요.'
                : '이웃과 나눔 대화를 시작해 보세요.'}
            </p>
          </div>
        ) : (
          <>
            <div className="flex justify-center">
              <span className="px-3 py-1 rounded-full bg-[#E8ECEA] text-[#5C6660] text-[11.5px] font-medium">
                오늘 · {thread.partnerName}님과의 대화
              </span>
            </div>

            {thread.messages.map((msg) => {
              if (msg.sender === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="px-3.5 py-1.5 rounded-full bg-[#EAF7F1] border border-[#CFEADF] text-[#0A6E4E] text-[11.5px] font-bold">
                      {msg.text}
                    </span>
                  </div>
                );
              }

              const isMe = msg.sender === 'me';

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && (
                    <UserAvatarImg
                      nickname={thread.partnerName}
                      src={getUserAvatar(thread.partnerName)}
                      alt={thread.partnerName}
                      className="w-8 h-8 rounded-full object-cover border border-[#E5EBE7] shrink-0"
                    />
                  )}
                  {isMe && (
                    <span className="text-[10.5px] text-[#747E78] tabular-nums shrink-0 mb-0.5">
                      {msg.timeText}
                    </span>
                  )}

                  {/* Message Bubble */}
                  {msg.doorPromise ? (
                    <div className="max-w-[265px] rounded-2xl bg-white border border-[#BFE5D3] p-3.5 shadow-sm space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[13.5px] font-extrabold text-[#141A17]">
                          🚪 문고리 비대면 약속 확정
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[10.5px] font-extrabold">
                          +150P 적립 예정
                        </span>
                      </div>
                      <PromiseMiniMap lat={msg.doorPromise.lat} lon={msg.doorPromise.lon} />
                      <div className="space-y-1 text-[12px]">
                        <div className="font-bold text-[#0A6E4E]">
                          📅 {msg.doorPromise.dayLabel} · {msg.doorPromise.timeText}
                        </div>
                        <div className="text-[#141A17] font-semibold flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#0A6E4E] shrink-0 mt-0.5" />
                          <span>{msg.doorPromise.locationText}</span>
                        </div>
                        {msg.doorPromise.passcode && (
                          <div className="text-[#5C6660] flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5 text-[#5C6660] shrink-0" />
                            <span>공동현관: {msg.doorPromise.passcode}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : msg.ecoPayAmount !== undefined ? (
                    <div className="max-w-[250px] rounded-2xl bg-[#0A6E4E] text-white p-3.5 shadow-sm space-y-2">
                      <div className="text-[12px] text-white/90 font-extrabold flex items-center gap-1">
                        <span>💸 에코페이 송금 완료</span>
                      </div>
                      <div className="text-[19px] font-extrabold tabular-nums tracking-tight">
                        {msg.ecoPayAmount.toLocaleString()}원
                      </div>
                      <div className="rounded-xl bg-white/12 px-2.5 py-2 space-y-1 text-[11px] text-white/95">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-white/75">거래 방식</span>
                          <span className="font-bold">비대면 에코페이 안전결제</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-white/75">상태</span>
                          <span className="font-extrabold text-[#A7F3D0]">입금 완료</span>
                        </div>
                      </div>
                      <div className="text-[10.5px] text-white/80">
                        거래 완료 시 +150 에코 포인트가 적립돼요.
                      </div>
                    </div>
                  ) : msg.imageUrl ? (
                    <div className="max-w-[210px] rounded-2xl overflow-hidden border border-[#DCE3DF] bg-white">
                      <img
                        src={msg.imageUrl}
                        alt="첨부 사진"
                        referrerPolicy="no-referrer"
                        className="w-full max-h-[200px] object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`max-w-[245px] px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                        isMe
                          ? 'bg-[#0A6E4E] text-white rounded-2xl rounded-br-sm font-medium'
                          : 'bg-[#E9EDEB] text-[#141A17] rounded-2xl rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  )}

                  {!isMe && (
                    <span className="text-[10.5px] text-[#747E78] tabular-nums shrink-0 mb-0.5">
                      {msg.timeText}
                    </span>
                  )}

                  {isMe && (
                    <UserAvatarImg
                      nickname={profile.nickname}
                      src={profile.avatarUrl}
                      alt={profile.nickname}
                      className="w-7 h-7 rounded-full object-cover border border-[#DCE3DF] shrink-0"
                    />
                  )}
                </div>
              );
            })}
            {isPartnerTyping && (
              <div className="flex items-end gap-2 justify-start">
                <UserAvatarImg
                  nickname={thread.partnerName}
                  src={getUserAvatar(thread.partnerName)}
                  alt={thread.partnerName}
                  className="w-8 h-8 rounded-full object-cover border border-[#E5EBE7] shrink-0"
                />
                <div className="px-3.5 py-2.5 bg-[#E9EDEB] text-[#4C5751] rounded-2xl rounded-bl-sm inline-flex items-center gap-2">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0A6E4E]/75 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0A6E4E]/75 animate-bounce delay-75" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0A6E4E]/75 animate-bounce delay-150" />
                  </span>
                  <span className="text-[12px] font-semibold">입력 중...</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </>
        )}
      </div>

      {/* Quick Intent Chips (strictly branched by giver vs paid buyer vs free receiver) */}
      {!drawerOpen && !isThreadCompleted && (
        <div
          data-role={isGiver ? 'giver' : isPaidSale ? 'paid-buyer' : 'free-receiver'}
          className="bg-white border-t border-[#EEF2EF] px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0"
        >
          {(isGiver && !isReceiver
            ? [
                '🤝 요청하신 물건 제가 가지고 있어요!',
                '🚪 우리 집 문고리에 걸어둘게요',
                '⏰ 오늘 저녁 비대면 전달 가능해요',
              ]
            : isPaidSale
              ? [
                  baseListingPrice > 0
                    ? `💰 ${baseListingPrice.toLocaleString()}원에 알뜰구매 원해요!`
                    : '💰 알뜰구매 원해요!',
                  '📦 물건 상태가 어떤지 궁금해요',
                  '🚪 문고리 비대면 거래 + 에코페이 송금 가능할까요?',
                ]
              : [
                  '👋 무료나눔 받고 싶어요',
                  '📦 물건 상태가 어떤지 궁금해요',
                  '🚪 문고리 비대면 거래 원해요',
                ]
          ).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => dispatchText(chip, true)}
              className="px-3 py-1.5 rounded-full border border-[#DCE3DF] bg-white hover:border-[#0A6E4E] hover:bg-[#F3FAF6] text-[12px] font-bold text-[#141A17] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Completed Trade Lock Notice */}
      {isThreadCompleted && (
        <div className="bg-[#F2F4F3] border-t border-[#E5EBE7] px-4 py-2 text-center text-[12px] font-bold text-[#6B756F] shrink-0">
          거래가 완료된 게시글이라 더 이상 채팅을 보낼 수 없어요.
        </div>
      )}

      {/* Input Bar */}
      <div className="bg-white border-t border-[#E5EBE7] px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={isThreadCompleted}
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label="플러그인 서랍 열기"
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            isThreadCompleted
              ? 'bg-[#EEF2EF] text-[#A0AAA4] cursor-not-allowed'
              : 'bg-[#F2F5F3] hover:bg-[#E6ECE8] text-[#141A17] cursor-pointer'
          }`}
        >
          {drawerOpen ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
        </button>

        <input
          type="text"
          disabled={isThreadCompleted}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              dispatchText(inputText);
            }
          }}
          placeholder={
            isThreadCompleted
              ? '채팅이 종료되었습니다'
              : drawerOpen
                ? '메시지를 입력하세요'
                : '이웃에게 보낼 메시지를 입력하세요'
          }
          className={`flex-1 h-10 px-4 rounded-full border text-[13.5px] focus:outline-none ${
            isThreadCompleted
              ? 'bg-[#EEF2EF] border-[#DCE3DF] text-[#8B958F] cursor-not-allowed'
              : 'bg-[#F5F7F6] border-[#DCE3DF] focus:border-[#0A6E4E] focus:bg-white'
          }`}
        />

        <button
          type="button"
          disabled={isThreadCompleted}
          onClick={() => dispatchText(inputText)}
          aria-label="메시지 전송"
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            isThreadCompleted
              ? 'bg-[#C9D2CD] text-white cursor-not-allowed'
              : 'bg-[#0A6E4E] hover:bg-[#085C41] text-white cursor-pointer'
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

      {/* Screen 10-1: + Plugin Drawer (EcoPay shown ONLY to 알뜰판매 buyers) */}
      {drawerOpen && (
        <div
          className={`bg-white border-t border-[#EEF2EF] px-5 py-6 grid ${
            canUseEcoPay ? 'grid-cols-4' : 'grid-cols-3'
          } gap-3 shrink-0`}
        >
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageFile}
            className="hidden"
          />
          <input
            ref={albumInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="flex flex-col items-center gap-2 cursor-pointer"
          >
            <div className="w-14 h-14 rounded-full bg-[#EAF7F1] border border-[#CFEADF] text-[#0A6E4E] flex items-center justify-center">
              <Camera className="w-6 h-6" />
            </div>
            <span className="text-[12px] font-bold text-[#141A17] whitespace-nowrap">카메라 촬영</span>
          </button>

          <button
            type="button"
            onClick={() => albumInputRef.current?.click()}
            className="flex flex-col items-center gap-2 cursor-pointer"
          >
            <div className="w-14 h-14 rounded-full bg-[#EEF2FF] border border-[#D4DEFF] text-[#2563EB] flex items-center justify-center">
              <ImageIcon className="w-6 h-6" />
            </div>
            <span className="text-[12px] font-bold text-[#141A17] whitespace-nowrap">앨범 사진 첨부</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDoorModal(true)}
            className="flex flex-col items-center gap-2 cursor-pointer"
          >
            <div className="w-14 h-14 rounded-full bg-[#065C41] text-white ring-4 ring-[#DCF1E7] flex items-center justify-center">
              <DoorClosed className="w-6 h-6" />
            </div>
            <span className="text-[11.5px] font-extrabold text-[#0A6E4E] whitespace-nowrap">
              {isGiver ? '문고리 전달 약속' : '문고리 약속'}
            </span>
          </button>

          {canUseEcoPay && (
            <button
              type="button"
              onClick={handleOpenEcoPayModal}
              className="flex flex-col items-center gap-2 cursor-pointer"
            >
              <div className="w-14 h-14 rounded-full bg-[#FEF5E7] border border-[#F5DCB6] text-[#9A5B13] flex items-center justify-center">
                <Wallet className="w-6 h-6" />
              </div>
              <span className="text-[12px] font-bold text-[#141A17] whitespace-nowrap">에코페이 송금</span>
            </button>
          )}
        </div>
      )}

      {/* Screen 10-2: Door-Handle Non-Face-to-Face Promise Bottom Sheet */}
      {showDoorModal && (
        <div className="absolute inset-0 z-40 bg-black/50 backdrop-blur-[1px] flex items-end justify-center">
          <div className="w-full bg-white rounded-t-3xl p-5 shadow-2xl max-h-[90%] overflow-y-auto no-scrollbar">
            <div className="w-10 h-1 bg-[#DCE3DF] rounded-full mx-auto mb-3.5" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[18px] font-extrabold text-[#141A17]">
                {isGiver ? '🚪 문고리 전달 약속 보내기' : '🚪 문고리 비대면 나눔 약속'}
              </h3>
              <button
                type="button"
                onClick={() => setShowDoorModal(false)}
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p
              className={`text-[12.5px] rounded-xl px-3.5 py-2.5 mb-4 leading-relaxed ${
                isGiver
                  ? 'bg-[#EAF7F1] border border-[#CFEADF] text-[#0A6E4E] font-semibold'
                  : 'bg-[#F5F7F6] border border-[#E5EBE7] text-[#5C6660]'
              }`}
            >
              {isGiver
                ? '이웃이 찾아갈 수 있도록 내가 물건을 걸어둘 문고리 위치와 시간을 설정해 주세요'
                : '이웃과 비대면으로 수령할 날짜·시간과 문고리 위치를 설정해 주세요.'}
            </p>

            <div className="space-y-4">
              {/* Date & Time */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#141A17] mb-2">
                  약속 날짜 및 시간
                </label>
                <div className="flex items-center gap-2 mb-2.5">
                  {['오늘(목)', '내일(금)', '모레(토)'].map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setDayLabel(day)}
                      className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border cursor-pointer ${
                        dayLabel === day
                          ? 'bg-[#064E38] text-white border-[#064E38]'
                          : 'bg-white text-[#5C6660] border-[#DCE3DF]'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between h-11 px-3.5 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF]">
                  <span className="text-[13.5px] font-bold text-[#141A17]">{dayLabel} 저녁</span>
                  <input
                    type="text"
                    value={timeText}
                    onChange={(e) => setTimeText(e.target.value)}
                    className="w-24 text-right font-mono text-[13.5px] font-bold text-[#0A6E4E] bg-transparent focus:outline-none"
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
                  {isGiver ? '물건을 걸어둘 위치 (내 문고리)' : '약속 장소 (문고리 위치)'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    className="flex-1 h-11 px-3 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF] text-[13px] focus:outline-none focus:border-[#0A6E4E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPinPicker(true)}
                    className="px-3 h-11 rounded-xl bg-[#EAF7F1] border border-[#CFEADF] text-[#0A6E4E] text-[12.5px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    지도에서 위치 찍기
                  </button>
                </div>
              </div>

              {/* Passcode */}
              <div>
                <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
                  공동현관 비밀번호 <span className="text-[#747E78] font-normal">(선택)</span>
                </label>
                <div className="relative">
                  <Bell className="w-4 h-4 text-[#747E78] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="종 모양 + 3020"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF] text-[13.5px] focus:outline-none focus:border-[#0A6E4E]"
                  />
                </div>
                <p className="text-[11.5px] text-[#0A6E4E] font-semibold mt-1.5 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>약속 확정 상대에게만 안전하게 공개돼요</span>
                </p>
              </div>

              {/* Points notice */}
              <div className="rounded-xl bg-[#EAF7F1] border border-[#CFEADF] px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-bold text-[#0A6E4E]">
                <Leaf className="w-4 h-4 shrink-0" />
                <span>
                  {isGiver
                    ? '이웃이 수령 완료 시 양측에 +150 에코 순환 포인트가 자동 적립됩니다.'
                    : '수령 완료 시 양측에 +150 에코 순환 포인트가 자동 적립됩니다.'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSendDoorPromise}
                className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[14.5px] cursor-pointer"
              >
                {isGiver ? '문고리 전달 약속 카드 보내기' : '문고리 약속 카드 발송하기'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Map Pin Picker Modal */}
      {showPinPicker && (
        <MapPinPickerModal
          initialLat={pinCoords.lat}
          initialLon={pinCoords.lon}
          initialLabel={locationText}
          onClose={() => setShowPinPicker(false)}
          onConfirm={(lat, lon, newLabel) => {
            setPinCoords({ lat, lon });
            setLocationText(newLabel);
            setShowPinPicker(false);
          }}
        />
      )}

      {/* Simulated EcoPay Transfer Modal (strictly restricted to 알뜰판매 buyers & price range) */}
      {showEcoPayModal && canUseEcoPay && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end justify-center">
          <div className="w-full bg-white rounded-t-3xl p-5 shadow-2xl space-y-3.5">
            <div className="w-10 h-1 bg-[#DCE3DF] rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold text-[#141A17]">💸 에코페이 안심 송금</h3>
              <button
                type="button"
                onClick={() => setShowEcoPayModal(false)}
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#F5F8F6] border border-[#E2EAE5] px-3.5 py-2.5 flex items-center justify-between text-[12px]">
              <span className="text-[#5C6660] font-semibold">내 가상 에코페이 지갑 잔액</span>
              <span className="font-extrabold text-[#0A6E4E] tabular-nums">
                {virtualEcoPayBalance.toLocaleString()}원
              </span>
            </div>

            <div className="text-[12.5px] text-[#5C6660] leading-relaxed">
              <span className="font-bold text-[#141A17]">{thread.partnerName}</span>님께{' '}
              <span className="font-bold text-[#0A6E4E]">&lsquo;{thread.listingTitle}&rsquo;</span> 구매 금액을 가상 안전결제로 송금해요.
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[12px] font-bold text-[#141A17]">
                  {isSingleFixedPrice ? '판매 정가 (고정 금액)' : '송금 금액 입력'}
                </label>
                <span className="px-2 py-0.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11px] font-bold tabular-nums">
                  {isSingleFixedPrice
                    ? `정가 ${minPrice.toLocaleString()}원 고정`
                    : `${minPrice.toLocaleString()}원 ~ ${maxPrice.toLocaleString()}원`}
                </span>
              </div>
              <input
                type="number"
                min={minPrice}
                max={maxPrice}
                step={500}
                readOnly={isSingleFixedPrice}
                value={isSingleFixedPrice ? String(minPrice) : ecoPayAmount}
                onChange={(e) => {
                  if (isSingleFixedPrice) return;
                  setEcoPayAmount(e.target.value);
                }}
                className={`w-full h-11 px-3.5 rounded-xl border text-[15px] font-bold tabular-nums focus:outline-none ${
                  isSingleFixedPrice
                    ? 'bg-[#EEF2EF] border-[#DCE3DF] text-[#141A17] cursor-not-allowed'
                    : isOutOfPriceRange
                      ? 'bg-[#FEF2F2] border-[#F87171] text-[#B91C1C]'
                      : 'bg-[#F5F7F6] border-[#DCE3DF] focus:border-[#0A6E4E] focus:bg-white'
                }`}
              />

              {isSingleFixedPrice && (
                <p className="text-[11.5px] text-[#5C6660] mt-1.5 font-medium">
                  단일 정가 상품이므로 지정된 판매 가격({minPrice.toLocaleString()}원)으로만 송금할 수 있어요.
                </p>
              )}

              {isOutOfPriceRange && (
                <p className="text-[12px] text-[#DC2626] font-bold mt-1.5 leading-snug">
                  제시된 거래 금액 범위({minPrice.toLocaleString()}원 ~ {maxPrice.toLocaleString()}원) 내에서만 송금할 수 있어요.
                </p>
              )}

              {!isOutOfPriceRange && isInsufficientBalance && (
                <p className="text-[12px] text-[#DC2626] font-bold mt-1.5 leading-snug">
                  가상 에코페이 지갑 잔액({virtualEcoPayBalance.toLocaleString()}원)이 부족해요.
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={isEcoPaySubmitDisabled}
              onClick={handleSendEcoPay}
              className={`w-full h-11 rounded-xl font-bold text-[14px] transition-colors ${
                isEcoPaySubmitDisabled
                  ? 'bg-[#CBD5D0] text-white cursor-not-allowed'
                  : 'bg-[#0A6E4E] hover:bg-[#085C41] text-white cursor-pointer'
              }`}
            >
              {Number.isFinite(parsedEcoPayAmount)
                ? `${parsedEcoPayAmount.toLocaleString()}원 에코페이 송금하기`
                : '금액을 확인해 주세요'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
