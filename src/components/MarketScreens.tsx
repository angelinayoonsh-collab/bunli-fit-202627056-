import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  Search,
  MessageCircle,
  Plus,
  Leaf,
  ArrowLeft,
  Heart,
  MapPin,
  Clock,
  Camera,
  X,
  Loader2,
  Trash2,
  Pencil,
} from 'lucide-react';
import { Listing, ListingCategory, ScreenId, UserProfile } from '../types';
import { formatRelativeTime } from '../data/seedData';
import { VISUAL_ASSETS } from '../data/mockVisuals';
import { PullToRefreshBanner, usePullToRefresh } from './PullToRefresh';

interface TownMarketScreenProps {
  profile: UserProfile;
  listings: Listing[];
  completedListingIds?: string[];
  unreadChatCount: number;
  onSelectListing: (listing: Listing) => void;
  onNavigate: (screen: ScreenId) => void;
  onRefresh: () => Promise<void>;
}

type MarketFilter = '전체' | '무료나눔 0원' | '알뜰판매' | '나눔요청' | '분리배출';

export const TownMarketScreen: React.FC<TownMarketScreenProps> = ({
  profile,
  listings,
  completedListingIds = [],
  unreadChatCount,
  onSelectListing,
  onNavigate,
  onRefresh,
}) => {
  const [filter, setFilter] = useState<MarketFilter>('전체');
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const { pullDistance, isRefreshing, isDragging, handlers } = usePullToRefresh({
    scrollRef,
    onRefresh,
  });

  const filtered = listings.filter((item) => {
    const matchesSearch =
      !searchTerm.trim() ||
      item.title.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      item.campus_zone.toLowerCase().includes(searchTerm.trim().toLowerCase()) ||
      item.urgency_badge.toLowerCase().includes(searchTerm.trim().toLowerCase());

    if (!matchesSearch) return false;
    if (filter === '전체') return true;
    if (filter === '무료나눔 0원') return item.price_krw === 0 && item.category !== '나눔요청';
    if (filter === '알뜰판매') return item.category === '알뜰판매';
    if (filter === '나눔요청') return item.category === '나눔요청';
    if (filter === '분리배출') return item.urgency_badge.includes('AI') || item.urgency_badge.includes('수거');
    return true;
  });

  const filterOptions: MarketFilter[] = ['전체', '무료나눔 0원', '알뜰판매', '나눔요청', '분리배출'];

  return (
    <div className="flex-1 flex flex-col bg-[#F7F9F8] overflow-hidden relative">
      <PullToRefreshBanner
        pullDistance={pullDistance}
        isRefreshing={isRefreshing}
        isDragging={isDragging}
      />
      {/* Header */}
      <header className="bg-white pt-4 pb-2.5 border-b border-[#EEF2EF] shrink-0">
        <div className="px-4 flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => onNavigate('location')}
            className="flex items-center gap-1 text-[19px] font-extrabold text-[#141A17] cursor-pointer"
          >
            <span>{profile.dong} 순환 마켓</span>
            <ChevronDown className="w-4 h-4 text-[#141A17]" />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSearch((v) => !v)}
              aria-label="검색"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#141A17] hover:bg-[#F5F8F6] cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chat_list')}
              aria-label="나눔 채팅 목록"
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#141A17] hover:bg-[#F5F8F6] cursor-pointer"
            >
              <MessageCircle className="w-5 h-5" />
              {unreadChatCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C83E3B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadChatCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Slide-down search bar */}
        {showSearch && (
          <div className="px-4 mb-2.5 relative">
            <Search className="w-4 h-4 text-[#6B756F] absolute left-7 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="물건 이름, 거래 구역 검색..."
              autoFocus
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#F5F8F6] border border-[#DCE3DF] text-[13px] focus:outline-none focus:border-[#0A6E4E]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-[#6B756F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Filter Chips */}
        <div className="px-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {filterOptions.map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#064E38] text-white border-[#064E38]'
                    : 'bg-white text-[#5C6660] border-[#DCE3DF] hover:border-[#0A6E4E]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </header>

      {/* Scrollable Feed */}
      <div
        ref={scrollRef}
        {...handlers}
        className={`flex-1 overflow-y-auto overscroll-y-contain no-scrollbar p-4 space-y-3 pb-[134px] ${
          isDragging ? 'select-none' : ''
        }`}
      >
        {/* CO2 Metric Strip */}
        <div className="rounded-xl bg-[#EAF7F1] border border-[#CFEADF] px-3.5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#141A17]">
            <span>🌿</span>
            <span>이번 주 우리 동네 순환 절감량</span>
          </div>
          <span className="text-[13px] font-extrabold text-[#0A6E4E] tabular-nums">
            128.4kg CO₂
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center text-[#6B756F] text-[13.5px]">
            조건에 맞는 동네 나눔 글이 없어요.
            <br />
            첫 번째 나눔 글을 직접 등록해보세요!
          </div>
        ) : (
          filtered.map((item) => {
            const isCompleted =
              Boolean(item.isCompleted) || completedListingIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectListing(item)}
                className="w-full rounded-2xl bg-white border border-[#E5EBE7] p-3 flex items-center gap-3.5 text-left hover:border-[#0A6E4E]/50 transition-colors cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              >
                <div className="w-[92px] h-[92px] rounded-xl bg-[#EEF2EF] overflow-hidden shrink-0">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between h-[88px]">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      {isCompleted && (
                        <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 text-[10.5px] font-bold whitespace-nowrap">
                          {item.category === '알뜰판매' ? '판매 완료' : '나눔 완료'}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                          item.price_krw === 0
                            ? 'bg-[#EAF7F1] text-[#0A6E4E]'
                            : 'bg-[#F0F4F2] text-[#141A17]'
                        }`}
                      >
                        {item.price_krw === 0 ? '무료나눔 0원' : `${item.price_krw.toLocaleString()}원`}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FDF4E3] text-[#A6681B] text-[10.5px] font-bold truncate max-w-[140px]">
                        {item.urgency_badge}
                      </span>
                    </div>
                    <h3 className="text-[14.5px] font-extrabold text-[#141A17] truncate">
                      {item.title}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#6B756F] w-full">
                    <span className="truncate flex-1">{item.campus_zone}</span>
                    <span className="shrink-0 tabular-nums font-medium text-[#747E78] text-right">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Floating Write Button positioned cleanly inside 390px frame above BottomNav */}
      <button
        type="button"
        onClick={() => onNavigate('write_listing')}
        className="absolute bottom-[78px] left-1/2 -translate-x-1/2 z-20 h-11 px-5 rounded-full bg-[#0A6E4E] hover:bg-[#085C41] text-white font-extrabold text-[13.5px] shadow-[0_6px_18px_rgba(10,110,78,0.34)] flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
      >
        <Plus className="w-4 h-4" />
        <span>AI로 10초 나눔·판매 글쓰기</span>
      </button>
    </div>
  );
};

interface ItemDetailScreenProps {
  listing: Listing;
  profile: UserProfile;
  isFavorite: boolean;
  isCompleted?: boolean;
  onToggleFavorite: (id: string) => void;
  onBack: () => void;
  onOpenChat: (listing: Listing, openDoorPromise?: boolean) => void;
  onEditListing: (listing: Listing) => void;
  onDeleteListing: (id: string) => Promise<void>;
}

export const ItemDetailScreen: React.FC<ItemDetailScreenProps> = ({
  listing,
  profile,
  isFavorite,
  isCompleted = false,
  onToggleFavorite,
  onBack,
  onOpenChat,
  onEditListing,
  onDeleteListing,
}) => {
  const [deleting, setDeleting] = useState(false);
  const isMyPost = listing.seller_name === profile.nickname;
  const sellerAvatar = isMyPost
    ? profile.avatarUrl || VISUAL_ASSETS.avatar_tree
    : VISUAL_ASSETS.avatar_neighbor;

  const handleDeleteClick = async () => {
    if (deleting) return;
    setDeleting(true);
    await onDeleteListing(listing.id);
    setDeleting(false);
    onBack();
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      {/* Header */}
      <header className="h-[54px] px-4 flex items-center justify-between border-b border-[#EEF2EF] shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로가기"
          className="w-9 h-9 -ml-1.5 flex items-center justify-center text-[#141A17] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-[16px] font-bold text-[#141A17]">나눔 물건 상세</span>
        {isMyPost ? (
          <span className="px-2.5 py-1 rounded-full bg-[#EEF2EF] text-[#5C6660] text-[11px] font-bold whitespace-nowrap">
            내 게시글
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onToggleFavorite(listing.id)}
            aria-label={isFavorite ? '찜 해제' : '찜하기'}
            className="w-9 h-9 -mr-1.5 flex items-center justify-center cursor-pointer"
          >
            <Heart
              className={`w-6 h-6 transition-colors ${
                isFavorite ? 'fill-[#C83E3B] text-[#C83E3B]' : 'text-[#5C6660]'
              }`}
            />
          </button>
        )}
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-6">
        <div className="relative h-[260px] bg-[#EEF2EF]">
          <img
            src={listing.image_url}
            alt={listing.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FDF4E3]/95 text-[#A6681B] text-[12px] font-bold shadow-sm">
            <Clock className="w-3.5 h-3.5" />
            <span>{listing.urgency_badge}</span>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Badges & Title */}
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[12px] font-extrabold tabular-nums">
                {listing.price_krw === 0 ? '무료나눔 0원' : `${listing.price_krw.toLocaleString()}원`}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F2F5F3] text-[#5C6660] text-[12px] font-semibold">
                {listing.category}
              </span>
              {isCompleted && (
                <span className="px-2.5 py-1 rounded-full bg-[#EEF1EF] text-[#6B756F] text-[12px] font-bold">
                  {listing.category === '알뜰판매' ? '판매 완료' : '나눔 완료'}
                </span>
              )}
            </div>
            <h1 className="text-[20px] font-extrabold text-[#141A17] mb-1">{listing.title}</h1>
            <p className="text-[12.5px] text-[#6B756F]">
              {listing.campus_zone} · {formatRelativeTime(listing.created_at)}
            </p>
          </div>

          {/* Circular Value Card */}
          <div className="rounded-2xl bg-[#EAF7F1] border border-[#CFEADF] px-4 py-3.5 flex items-center justify-between">
            <div>
              <div className="text-[12.5px] font-bold text-[#0A6E4E] mb-0.5">
                이 물건을 나누면 지키는 순환 가치
              </div>
              <div className="text-[13.5px] font-extrabold text-[#141A17] tabular-nums">
                폐기물 3.2kg 절감 · 탄소 4.8kg CO₂ 저감
              </div>
            </div>
            <Leaf className="w-6 h-6 text-[#0A6E4E] shrink-0" />
          </div>

          {/* Seller Info */}
          <div className="rounded-2xl border border-[#E5EBE7] bg-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={sellerAvatar}
                alt={listing.seller_name}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border border-[#E5EBE7]"
              />
              <div>
                <div className="text-[14.5px] font-extrabold text-[#141A17]">
                  {listing.seller_name}
                </div>
                <div className="text-[12px] text-[#5C6660]">용현동 인증 이웃</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[12.5px] font-extrabold text-[#0A6E4E] tabular-nums">
                매너온도 38.5°C
              </div>
              <div className="text-[11.5px] text-[#6B756F] tabular-nums">응답률 100%</div>
            </div>
          </div>

          {/* Transaction Location */}
          <div>
            <h3 className="text-[14.5px] font-extrabold text-[#141A17] mb-2">희망 거래 장소</h3>
            <div className="rounded-2xl bg-[#F7F9F8] border border-[#E5EBE7] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#0A6E4E] shrink-0" />
                <span className="text-[13.5px] font-semibold text-[#141A17] truncate">
                  {listing.campus_zone}
                </span>
              </div>
              <span className="text-[12.5px] font-bold text-[#0A6E4E] shrink-0 ml-2">도보 4분</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Sticky Actions */}
      {isCompleted ? (
        <div className="border-t border-[#E5EBE7] bg-white px-4 py-3 shrink-0">
          <button
            type="button"
            disabled
            className="w-full h-12 rounded-xl bg-[#EEF1EF] border border-[#DCE3DF] text-[#6B756F] font-bold text-[14px] flex items-center justify-center cursor-not-allowed"
          >
            {listing.category === '알뜰판매'
              ? '✓ 판매 완료된 게시글입니다'
              : '✓ 나눔 완료된 게시글입니다'}
          </button>
        </div>
      ) : isMyPost ? (
        <div className="border-t border-[#E5EBE7] bg-white px-4 py-3 grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            disabled={deleting}
            onClick={handleDeleteClick}
            className="h-12 rounded-xl border border-[#FADBD9] bg-[#FEF2F2] hover:bg-[#FDE4E2] text-[#C83E3B] font-bold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {deleting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            <span>게시글 삭제</span>
          </button>
          <button
            type="button"
            onClick={() => onEditListing(listing)}
            className="h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            <span>게시글 수정하기</span>
          </button>
        </div>
      ) : (
        <div className="border-t border-[#E5EBE7] bg-white px-4 py-3 grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenChat(listing, true)}
            className="h-12 rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F7F9F8] text-[#141A17] font-bold text-[13.5px] cursor-pointer"
          >
            🚪 문고리 비대면 약속
          </button>
          <button
            type="button"
            onClick={() => onOpenChat(listing, false)}
            className="h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[13.5px] cursor-pointer"
          >
            💬 1:1 채팅으로 바로 받기
          </button>
        </div>
      )}
    </div>
  );
};

interface WriteListingScreenProps {
  profile: UserProfile;
  prefillTitle?: string;
  prefillImageUrl?: string;
  editingListing?: Listing | null;
  onBack: () => void;
  onSubmitListing: (payload: {
    title: string;
    price_krw: number;
    category: ListingCategory;
    campus_zone: string;
    urgency_badge: string;
    image_url: string;
  }) => Promise<void>;
  onUpdateListing?: (
    id: string,
    payload: {
      title: string;
      price_krw: number;
      category: ListingCategory;
      campus_zone: string;
      urgency_badge: string;
      image_url: string;
    },
  ) => Promise<void>;
}

const URGENCY_OPTIONS = [
  '오늘 20:00 수거 전 급처',
  '정상 작동 · 세척 완료',
  '문고리 비대면 가능',
  'AI 판독 완료',
];

export const WriteListingScreen: React.FC<WriteListingScreenProps> = ({
  profile,
  prefillTitle = '',
  prefillImageUrl = '',
  editingListing = null,
  onBack,
  onSubmitListing,
  onUpdateListing,
}) => {
  const isEditMode = Boolean(editingListing);
  const [category, setCategory] = useState<ListingCategory>(editingListing?.category ?? '무료나눔');
  const [title, setTitle] = useState(editingListing?.title ?? prefillTitle);
  const [priceStr, setPriceStr] = useState(
    editingListing ? String(editingListing.price_krw) : '0',
  );
  const [campusZone, setCampusZone] = useState(
    editingListing?.campus_zone ?? `${profile.dong} 힐스테이트 301동 앞 분리수거장`,
  );
  const [urgencyBadge, setUrgencyBadge] = useState(
    editingListing?.urgency_badge ?? URGENCY_OPTIONS[0],
  );
  const [imageUrl, setImageUrl] = useState(
    editingListing?.image_url ?? (prefillImageUrl || VISUAL_ASSETS.tumbler),
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const urgencyChoices = URGENCY_OPTIONS.includes(urgencyBadge)
    ? URGENCY_OPTIONS
    : [urgencyBadge, ...URGENCY_OPTIONS];

  const handleCategoryChange = (cat: ListingCategory) => {
    setCategory(cat);
    if (cat === '무료나눔') {
      setPriceStr('0');
    } else if (cat === '알뜰판매' && priceStr === '0') {
      setPriceStr('3000');
    } else if (cat === '나눔요청') {
      setPriceStr('0');
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('물건 이름을 입력해 주세요.');
      return;
    }
    if (!campusZone.trim()) {
      setErrorMsg('희망 거래 구역을 입력해 주세요.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    const parsedPrice = category === '무료나눔' ? 0 : Math.max(0, parseInt(priceStr || '0', 10) || 0);
    const payload = {
      title: title.trim(),
      price_krw: parsedPrice,
      category,
      campus_zone: campusZone.trim(),
      urgency_badge: urgencyBadge,
      image_url: imageUrl,
    };
    if (editingListing && onUpdateListing) {
      await onUpdateListing(editingListing.id, payload);
    } else {
      await onSubmitListing(payload);
    }
    setSubmitting(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      <header className="h-[54px] px-4 flex items-center justify-between border-b border-[#EEF2EF] shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로가기"
          className="w-9 h-9 -ml-1.5 flex items-center justify-center text-[#141A17] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-[16px] font-bold text-[#141A17]">
          {isEditMode ? '내 나눔·판매 글 수정' : 'AI로 10초 나눔·판매 글쓰기'}
        </span>
        <span className="w-9" />
      </header>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto no-scrollbar p-5 flex flex-col justify-between">
        <div className="space-y-4">
          {/* Photo Row */}
          <div className="flex items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-[88px] h-[88px] rounded-2xl border-2 border-dashed border-[#B7D5C6] bg-[#F8FBF9] flex flex-col items-center justify-center gap-1 text-[#0A6E4E] cursor-pointer hover:bg-[#EAF7F1] transition-colors shrink-0"
            >
              <Camera className="w-6 h-6" />
              <span className="text-[11.5px] font-bold">사진 추가</span>
            </button>

            <div className="w-[88px] h-[88px] rounded-2xl overflow-hidden border border-[#E5EBE7] bg-[#EEF2EF] shrink-0">
              <img
                src={imageUrl}
                alt="상품 미리보기"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#141A17] mb-2">거래 유형</label>
            <div className="flex items-center gap-2">
              {(['무료나눔', '알뜰판매', '나눔요청'] as ListingCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-4 py-2 rounded-full text-[13px] font-bold border transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#064E38] text-white border-[#064E38]'
                      : 'bg-white text-[#5C6660] border-[#DCE3DF]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">물건 이름</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 깨끗한 스텐 텀블러"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF] text-[14px] focus:outline-none focus:border-[#0A6E4E] focus:bg-white"
            />
          </div>

          {/* Price */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
              나눔·판매 금액 (원)
            </label>
            <input
              type="number"
              min={0}
              step={100}
              disabled={category === '무료나눔'}
              value={category === '무료나눔' ? '0' : priceStr}
              onChange={(e) => setPriceStr(e.target.value)}
              className={`w-full h-11 px-3.5 rounded-xl border text-[14px] tabular-nums focus:outline-none ${
                category === '무료나눔'
                  ? 'bg-[#EEF2EF] border-[#DCE3DF] text-[#6B756F]'
                  : 'bg-[#F5F7F6] border-[#DCE3DF] text-[#141A17] focus:border-[#0A6E4E] focus:bg-white'
              }`}
            />
          </div>

          {/* Campus Zone */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
              희망 거래 구역
            </label>
            <input
              type="text"
              value={campusZone}
              onChange={(e) => setCampusZone(e.target.value)}
              placeholder="용현동 힐스테이트 301동 앞 분리수거장"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF] text-[14px] focus:outline-none focus:border-[#0A6E4E] focus:bg-white"
            />
          </div>

          {/* Urgency Badge */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
              상태 · 급처 배지
            </label>
            <select
              value={urgencyBadge}
              onChange={(e) => setUrgencyBadge(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF] text-[14px] text-[#141A17] focus:outline-none focus:border-[#0A6E4E]"
            >
              {urgencyChoices.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {errorMsg && <p className="text-[12.5px] text-[#C83E3B] font-semibold">{errorMsg}</p>}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[15px] flex items-center justify-center gap-2 transition-colors cursor-pointer mt-6"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{isEditMode ? '수정 중...' : '등록 중...'}</span>
            </>
          ) : (
            <span>{isEditMode ? '수정 완료하기' : '등록 완료하기'}</span>
          )}
        </button>
      </form>
    </div>
  );
};

interface FavoritesScreenProps {
  listings: Listing[];
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onSelectListing: (listing: Listing) => void;
  onBack: () => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  listings,
  favoriteIds,
  onToggleFavorite,
  onSelectListing,
  onBack,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'available' | 'done'>('all');
  const [editMode, setEditMode] = useState(false);
  const [showKeywordModal, setShowKeywordModal] = useState(false);
  const [keywords, setKeywords] = useState<string[]>(['원목 테이블', '텀블러']);
  const [newKeyword, setNewKeyword] = useState('');

  const favItems = listings.filter((l) => favoriteIds.includes(l.id));
  const completedSampleId = favItems[favItems.length - 1]?.id;

  const displayed = favItems.filter((item) => {
    const isDone = favItems.length > 3 && item.id === completedSampleId;
    if (filterTab === 'available') return !isDone;
    if (filterTab === 'done') return isDone;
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
        <span className="text-[16px] font-bold text-[#141A17]">관심(찜) 목록</span>
        <button
          type="button"
          onClick={() => setEditMode((v) => !v)}
          className="text-[13.5px] font-bold text-[#0A6E4E] cursor-pointer"
        >
          {editMode ? '완료' : '편집'}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3 pb-[84px]">
        {/* Banner */}
        <div className="rounded-xl bg-[#EAF7F1] border border-[#CFEADF] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-[12px] font-bold text-[#0A6E4E] truncate">
            💚 찜한 이웃 나눔 물건 총 {favItems.length}개 · 놓치기 전에 채가세요
          </span>
          <button
            type="button"
            onClick={() => setShowKeywordModal(true)}
            className="text-[11.5px] font-extrabold text-[#0A6E4E] whitespace-nowrap shrink-0 cursor-pointer hover:underline"
          >
            키워드 알림 설정 &gt;
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border cursor-pointer ${
              filterTab === 'all'
                ? 'bg-[#064E38] text-white border-[#064E38]'
                : 'bg-white text-[#5C6660] border-[#DCE3DF]'
            }`}
          >
            전체 {favItems.length}
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('available')}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border cursor-pointer ${
              filterTab === 'available'
                ? 'bg-[#064E38] text-white border-[#064E38]'
                : 'bg-white text-[#5C6660] border-[#DCE3DF]'
            }`}
          >
            나눔·거래 가능 {Math.max(0, favItems.length - (favItems.length > 3 ? 1 : 0))}
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('done')}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-bold border cursor-pointer ${
              filterTab === 'done'
                ? 'bg-[#064E38] text-white border-[#064E38]'
                : 'bg-white text-[#5C6660] border-[#DCE3DF]'
            }`}
          >
            나눔 완료 {favItems.length > 3 ? 1 : 0}
          </button>
        </div>

        {displayed.length === 0 ? (
          <div className="py-16 text-center text-[13.5px] text-[#6B756F]">
            찜한 물건이 아직 없어요.
            <br />
            마음에 드는 나눔 물건의 하트(♡)를 눌러보세요!
          </div>
        ) : (
          displayed.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white border border-[#E5EBE7] p-3 flex items-start gap-3"
            >
              <button
                type="button"
                onClick={() => onSelectListing(item)}
                className="w-[84px] h-[84px] rounded-xl bg-[#EEF2EF] overflow-hidden shrink-0 cursor-pointer"
              >
                <img
                  src={item.image_url}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11px] font-extrabold tabular-nums">
                      {item.price_krw === 0 ? '무료나눔 0원' : `${item.price_krw.toLocaleString()}원`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FDF4E3] text-[#A6681B] text-[10.5px] font-bold">
                      {item.urgency_badge}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label="찜 해제"
                    className="shrink-0 cursor-pointer p-0.5"
                  >
                    <Heart className="w-5 h-5 fill-[#C83E3B] text-[#C83E3B]" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectListing(item)}
                  className="text-left w-full cursor-pointer"
                >
                  <div className="text-[14px] font-extrabold text-[#141A17] leading-snug line-clamp-2 mb-1">
                    {item.title}
                  </div>
                  <div className="text-[11.5px] text-[#6B756F] mb-1">
                    {item.campus_zone} · {formatRelativeTime(item.created_at)}
                  </div>
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-[#0A6E4E] font-bold">🌱 쓰레기 1.1kg 절감</span>
                    {editMode && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(item.id);
                        }}
                        className="text-[#C83E3B] font-bold underline"
                      >
                        목록에서 제거
                      </span>
                    )}
                  </div>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Keyword Alert Modal */}
      {showKeywordModal && (
        <div className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center">
          <div className="w-full bg-white rounded-t-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-extrabold text-[#141A17]">나눔 키워드 알림 설정</h3>
              <button
                type="button"
                onClick={() => setShowKeywordModal(false)}
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                placeholder="예: 책상, 에어프라이어"
                className="flex-1 h-10 px-3 rounded-xl border border-[#DCE3DF] text-[13.5px]"
              />
              <button
                type="button"
                onClick={() => {
                  if (newKeyword.trim() && !keywords.includes(newKeyword.trim())) {
                    setKeywords((prev) => [...prev, newKeyword.trim()]);
                    setNewKeyword('');
                  }
                }}
                className="px-4 h-10 rounded-xl bg-[#0A6E4E] text-white font-bold text-[13px] cursor-pointer"
              >
                추가
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              {keywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[12.5px] font-bold"
                >
                  #{kw}
                  <button
                    type="button"
                    onClick={() => setKeywords((prev) => prev.filter((k) => k !== kw))}
                    className="cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowKeywordModal(false)}
              className="w-full h-11 rounded-xl bg-[#0A6E4E] text-white font-bold text-[14px] cursor-pointer"
            >
              저장하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
