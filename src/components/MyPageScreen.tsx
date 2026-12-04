import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Check,
  LogOut,
  Pencil,
  Trash2,
  X,
  Loader2,
  Camera,
  Thermometer,
  Search,
} from 'lucide-react';
import { HousingType, Listing, ScanResult, ScreenId, UserProfile } from '../types';
import { PROFILE_AVATAR_PRESETS, VISUAL_ASSETS } from '../data/mockVisuals';
import { formatRelativeTime } from '../data/seedData';
import { ListingThumbnail } from './MarketScreens';
import {
  BeopjeongdongEntry,
  getCachedBeopjeongdongEntries,
  loadBeopjeongdongEntries,
  resolveFallbackCoordsForEntry,
  searchBeopjeongdong,
} from '../utils/beopjeongdong';

interface MyPageScreenProps {
  profile: UserProfile;
  listings: Listing[];
  scanHistory: ScanResult[];
  isNewListingAlertEnabled: boolean;
  onToggleNewListingAlert: () => void;
  onNavigate: (screen: ScreenId) => void;
  onSelectScan: (scan: ScanResult) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onTogglePushReminder: () => void;
  onDeleteListing: (id: string) => Promise<void>;
  onLogout: () => void;
}

export const MyPageScreen: React.FC<MyPageScreenProps> = ({
  profile,
  listings,
  scanHistory,
  isNewListingAlertEnabled,
  onToggleNewListingAlert,
  onNavigate,
  onSelectScan,
  onUpdateProfile,
  onTogglePushReminder,
  onDeleteListing,
  onLogout,
}) => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMyPostsModal, setShowMyPostsModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Edit profile form state
  const [editNickname, setEditNickname] = useState(profile.nickname);
  const [editDistrict, setEditDistrict] = useState(profile.district);
  const [editGu, setEditGu] = useState(profile.gu);
  const [editDong, setEditDong] = useState(profile.dong);
  const [editLat, setEditLat] = useState(profile.lat);
  const [editLon, setEditLon] = useState(profile.lon);
  const [districtQuery, setDistrictQuery] = useState('');
  const [beopjeongdongList, setBeopjeongdongList] = useState<BeopjeongdongEntry[]>(() =>
    getCachedBeopjeongdongEntries(),
  );
  const [editHousing, setEditHousing] = useState<HousingType>(profile.housingType);
  const [editAvatarUrl, setEditAvatarUrl] = useState(profile.avatarUrl || VISUAL_ASSETS.avatar_tree);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showEditModal || beopjeongdongList.length > 0) return;
    let mounted = true;
    loadBeopjeongdongEntries().then((entries) => {
      if (mounted) setBeopjeongdongList(entries);
    });
    return () => {
      mounted = false;
    };
  }, [showEditModal, beopjeongdongList.length]);

  const myListings = listings.filter((l) => l.seller_name === profile.nickname);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (!rawDataUrl) return;
      // Downscale to max 320px so localStorage persistence never exceeds quota
      const img = new Image();
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        try {
          setEditAvatarUrl(canvas.toDataURL('image/jpeg', 0.85));
        } catch {
          setEditAvatarUrl(rawDataUrl);
        }
      };
      img.onerror = () => setEditAvatarUrl(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const tokens = editDistrict.trim().split(' ');
    onUpdateProfile({
      nickname: editNickname.trim() || profile.nickname,
      district: editDistrict.trim() || profile.district,
      gu: editGu || tokens[1] || profile.gu,
      dong: editDong || tokens[tokens.length - 1] || profile.dong,
      lat: editLat ?? profile.lat,
      lon: editLon ?? profile.lon,
      housingType: editHousing,
      avatarUrl: editAvatarUrl || VISUAL_ASSETS.avatar_tree,
    });
    setShowEditModal(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await onDeleteListing(id);
    setDeletingId(null);
  };

  const pineCount = (profile.savedKg / 3).toFixed(1);

  return (
    <div className="flex-1 flex flex-col bg-[#F7F9F8] overflow-hidden relative">
      {/* Header */}
      <header className="pt-4 pb-3 px-4 bg-white border-b border-[#EEF2EF] flex items-center shrink-0">
        <h1 className="text-[18px] font-extrabold text-[#141A17]">마이페이지</h1>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-y-contain no-scrollbar p-4 space-y-4 pb-[86px]">
        {/* Profile Card */}
        <section className="rounded-3xl bg-white border border-[#E5EBE7] p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={profile.avatarUrl || VISUAL_ASSETS.avatar_tree}
                alt={profile.nickname}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#DCE3DF] shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[18px] font-extrabold text-[#141A17] truncate">
                  {profile.nickname} 님
                </div>
                <div className="text-[12.5px] text-[#5C6660] truncate">
                  {profile.district} · {profile.housingType}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditNickname(profile.nickname);
                setEditDistrict(profile.district);
                setEditGu(profile.gu);
                setEditDong(profile.dong);
                setEditLat(profile.lat);
                setEditLon(profile.lon);
                setDistrictQuery('');
                setEditHousing(profile.housingType);
                setEditAvatarUrl(profile.avatarUrl || VISUAL_ASSETS.avatar_tree);
                setShowEditModal(true);
              }}
              className="px-3 py-1.5 rounded-full border border-[#DCE3DF] bg-white hover:bg-[#F7F9F8] text-[12px] font-bold text-[#141A17] flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Pencil className="w-3 h-3 text-[#C57C18]" />
              <span>수정</span>
            </button>
          </div>

          {/* Circular Temperature (순환온도) Gauge */}
          {(() => {
            const temp = typeof profile.circularTemp === 'number' ? profile.circularTemp : 38.5;
            const diffFromBase = Number((temp - 36.5).toFixed(1));
            const gaugePct = Math.min(100, Math.max(8, Number(((temp / 99.9) * 100).toFixed(1))));
            return (
              <div className="rounded-2xl bg-[#F6FAF8] border border-[#DCEAE3] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center shrink-0">
                      <Thermometer className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-extrabold text-[#141A17] leading-tight">
                        순환온도
                      </div>
                      <div className="text-[11px] font-semibold text-[#5C6660] truncate">
                        첫 나눔 기준 36.5°C
                        {diffFromBase >= 0 ? ` 대비 +${diffFromBase.toFixed(1)}°C` : ` (${diffFromBase.toFixed(1)}°C)`}
                      </div>
                    </div>
                  </div>
                  <div className="text-[20px] font-extrabold text-[#2D6A4F] tabular-nums shrink-0 leading-none">
                    {temp.toFixed(1)}°C <span className="text-[16px]">🌱</span>
                  </div>
                </div>

                <div className="relative h-2.5 rounded-full bg-[#DCE6E0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2D6A4F] transition-all duration-500"
                    style={{ width: `${gaugePct}%` }}
                  />
                  <div
                    title="기준 36.5°C"
                    className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                    style={{ left: '36.5%' }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10.5px] font-medium text-[#5C6660]">
                  <span>AI 판독(+0.2°C) · 퀴즈(+0.1°C) · 나눔완료(+0.5°C)</span>
                  <span className="tabular-nums font-bold text-[#2D6A4F]">최고 99.9°C</span>
                </div>
              </div>
            );
          })()}

          <div className="rounded-2xl bg-[#F4F8F6] border border-[#E3EDE8] p-3">
            <div className="flex items-center justify-between text-[12px] mb-2">
              <span className="font-bold text-[#0A6E4E]">이번 달 친환경 랭킹 상위 4% 달성 중!</span>
              <span className="font-extrabold text-[#141A17] tabular-nums">LV.4 숲지기</span>
            </div>
            <div className="h-2 rounded-full bg-[#DCE6E0] overflow-hidden">
              <div className="h-full w-[82%] rounded-full bg-[#0A6E4E]" />
            </div>
          </div>
        </section>

        {/* Dark Emerald Eco Report Card */}
        <section className="rounded-3xl bg-[#054E37] text-white p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-extrabold">나의 에코 순환 리포트</h2>
            <span className="px-3 py-1 rounded-full bg-white/15 text-[12.5px] font-extrabold tabular-nums">
              {profile.points.toLocaleString()}P
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-white/10 py-3 px-2 text-center">
              <div className="text-[19px] font-extrabold tabular-nums leading-tight whitespace-nowrap">
                {profile.aiScans}회
              </div>
              <div className="text-[11px] text-white/80 mt-0.5 whitespace-nowrap">AI 판독</div>
            </div>
            <div className="rounded-2xl bg-white/10 py-3 px-1.5 text-center">
              <div className="text-[15.5px] font-extrabold tabular-nums leading-tight whitespace-nowrap">
                {profile.shareCount}건 - {profile.savedKg.toFixed(1)}kg
              </div>
              <div className="text-[11px] text-white/80 mt-0.5 whitespace-nowrap">나눔·순환</div>
            </div>
            <div className="rounded-2xl bg-white/10 py-3 px-2 text-center">
              <div className="text-[19px] font-extrabold tabular-nums leading-tight whitespace-nowrap">
                {profile.fineSavedManwon}만 원
              </div>
              <div className="text-[11px] text-white/80 mt-0.5 whitespace-nowrap">과태료 방어</div>
            </div>
          </div>

          <div className="rounded-xl bg-white/10 py-2.5 px-3 text-center text-[12.5px] font-bold">
            🌲 소나무 {pineCount}그루를 심은 효과를 만들었어요!
          </div>
        </section>

        {/* Recent AI Camera Scan History */}
        <section>
          <h3 className="text-[15.5px] font-extrabold text-[#141A17] mb-2.5">
            최근 AI 카메라 스캔 기록
          </h3>
          <div className="grid grid-cols-3 gap-2.5">
            {scanHistory.slice(0, 3).map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => onSelectScan(scan)}
                className="rounded-2xl bg-white border border-[#E5EBE7] overflow-hidden text-left hover:border-[#0A6E4E]/50 cursor-pointer"
              >
                <div className="h-[68px] bg-[#EEF2EF]">
                  <img
                    src={scan.imageUrl}
                    alt={scan.item_name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-2 py-2 text-[11.5px] font-bold text-[#141A17] truncate">
                  {scan.item_name}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Menu List */}
        <section className="rounded-3xl bg-white border border-[#E5EBE7] divide-y divide-[#EEF2EF] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMyPostsModal(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F7FAF8] cursor-pointer"
          >
            <span className="text-[14px] font-semibold text-[#141A17]">
              내 동네 나눔·판매 게시글 관리
            </span>
            <ChevronRight className="w-4 h-4 text-[#747E78]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('favorites')}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F7FAF8] cursor-pointer"
          >
            <span className="text-[14px] font-semibold text-[#141A17]">관심(찜) 목록 모아보기</span>
            <ChevronRight className="w-4 h-4 text-[#747E78]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('chat_list')}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F7FAF8] cursor-pointer"
          >
            <span className="text-[14px] font-semibold text-[#141A17]">1:1 이웃 나눔 채팅 내역</span>
            <ChevronRight className="w-4 h-4 text-[#747E78]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('location')}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F7FAF8] cursor-pointer"
          >
            <span className="text-[14px] font-semibold text-[#141A17]">거주 지자체 변경</span>
            <ChevronRight className="w-4 h-4 text-[#747E78]" />
          </button>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[#141A17]">새 동네 나눔글 알림</div>
              {!isNewListingAlertEnabled && (
                <div className="text-[11px] text-[#6B756F] mt-0.5">
                  새 글 등록 시 상단 배지 및 알림이 울리지 않아요
                </div>
              )}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isNewListingAlertEnabled}
              aria-label="새 동네 나눔글 알림 토글"
              onClick={onToggleNewListingAlert}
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

          <div className="px-4 py-3.5 flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#141A17]">수거일 리마인드 푸시 알림</span>
            <button
              type="button"
              onClick={onTogglePushReminder}
              aria-label="수거일 리마인드 푸시 알림 토글"
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                profile.pushReminder
                  ? 'bg-[#0A6E4E] text-white'
                  : 'bg-[#E5EBE7] text-transparent'
              }`}
            >
              <Check className="w-4 h-4" strokeWidth={2.8} />
            </button>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#FEF2F2] cursor-pointer"
          >
            <span className="text-[14px] font-bold text-[#C83E3B]">로그아웃</span>
            <LogOut className="w-4 h-4 text-[#C83E3B]" />
          </button>
        </section>
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center">
          <form
            onSubmit={handleSaveProfile}
            className="w-full bg-white rounded-t-3xl p-5 shadow-2xl space-y-4 max-h-[90%] overflow-y-auto no-scrollbar"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-extrabold text-[#141A17]">프로필 정보 수정</h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Avatar Editor: 76px circular preview + #2D6A4F camera badge + 4 eco presets */}
            <div className="flex flex-col items-center pt-1 pb-1">
              <input
                ref={avatarFileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => avatarFileRef.current?.click()}
                aria-label="프로필 사진 업로드"
                className="relative w-[76px] h-[76px] rounded-full cursor-pointer group focus:outline-none"
              >
                <img
                  src={editAvatarUrl}
                  alt="프로필 미리보기"
                  referrerPolicy="no-referrer"
                  className="w-[76px] h-[76px] rounded-full object-cover border-2 border-[#DCE3DF] group-hover:opacity-90 transition-opacity"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#2D6A4F] border-2 border-white text-white flex items-center justify-center shadow-sm">
                  <Camera className="w-3.5 h-3.5" />
                </span>
              </button>

              <div className="text-[11.5px] font-bold text-[#5C6660] mt-3 mb-2">
                기본 에코 프로필 프리셋
              </div>
              <div className="flex items-center justify-center gap-3">
                {PROFILE_AVATAR_PRESETS.map((preset) => {
                  const isSelected = editAvatarUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setEditAvatarUrl(preset.url)}
                      className="flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                    >
                      <div
                        className={`w-11 h-11 rounded-full overflow-hidden border-2 transition-all ${
                          isSelected
                            ? 'border-[#2D6A4F] ring-2 ring-[#2D6A4F]/25 scale-105'
                            : 'border-[#DCE3DF] opacity-85 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span
                        className={`text-[10.5px] whitespace-nowrap ${
                          isSelected ? 'font-extrabold text-[#2D6A4F]' : 'font-medium text-[#6B756F]'
                        }`}
                      >
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#141A17] mb-1">닉네임</label>
              <input
                type="text"
                value={editNickname}
                onChange={(e) => setEditNickname(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF] text-[14px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#141A17] mb-1">
                동네 이름 직접 검색
              </label>
              <div className="relative mb-1.5">
                <Search className="w-4 h-4 text-[#6B756F] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={districtQuery}
                  onChange={(e) => setDistrictQuery(e.target.value)}
                  placeholder="동·읍·면·리 검색 (예: 논현동, 역삼동, 매탄동)"
                  className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#F5F7F6] border border-[#DCE3DF] text-[13px] focus:outline-none focus:border-[#2D6A4F] focus:bg-white"
                />
                {districtQuery && (
                  <button
                    type="button"
                    onClick={() => setDistrictQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B756F] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {districtQuery.trim().length > 0 && (
                <div className="mb-2 max-h-40 overflow-y-auto rounded-xl border border-[#DCE3DF] bg-white divide-y divide-[#EEF2EF] shadow-sm">
                  {(() => {
                    const results = searchBeopjeongdong(beopjeongdongList, districtQuery, 15);
                    if (results.length === 0) {
                      return (
                        <div className="px-3 py-2.5 text-[12px] text-[#6B756F]">
                          일치하는 법정동이 없습니다.
                        </div>
                      );
                    }
                    const trimmed = districtQuery.trim();
                    const tokens = Array.from(
                      new Set(
                        (results[0].fullAddress.toLowerCase().includes(trimmed.toLowerCase())
                          ? [trimmed]
                          : trimmed.split(/\s+/).filter(Boolean)
                        ).sort((a, b) => b.length - a.length),
                      ),
                    );
                    const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
                    const regex = escaped.length > 0 ? new RegExp(`(${escaped.join('|')})`, 'gi') : null;

                    return results.map((entry) => {
                      const coords = resolveFallbackCoordsForEntry(entry);
                      return (
                        <button
                          key={entry.code || entry.fullAddress}
                          type="button"
                          onClick={() => {
                            setEditDistrict(entry.fullAddress);
                            setEditGu(entry.sigungu);
                            setEditDong(entry.dong);
                            setEditLat(coords.lat);
                            setEditLon(coords.lon);
                            setDistrictQuery('');
                          }}
                          className="w-full px-3 py-2 text-left text-[12.5px] text-[#141A17] hover:bg-[#F4F8F6] cursor-pointer flex items-center justify-between"
                        >
                          <span className="truncate pr-2">
                            {regex
                              ? entry.fullAddress.split(regex).map((part, idx) =>
                                  tokens.some((t) => part.toLowerCase() === t.toLowerCase()) ? (
                                    <span key={idx} className="font-bold text-[#2D6A4F]">
                                      {part}
                                    </span>
                                  ) : (
                                    <React.Fragment key={idx}>{part}</React.Fragment>
                                  ),
                                )
                              : entry.fullAddress}
                          </span>
                          <span className="text-[11px] font-semibold text-[#2D6A4F] shrink-0">선택</span>
                        </button>
                      );
                    });
                  })()}
                </div>
              )}
              <div className="px-3 py-2 rounded-xl bg-[#EAF7F1] border border-[#CFEADF] text-[12.5px] font-bold text-[#0A6E4E] truncate">
                선택된 동네: {editDistrict}
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">주거 형태</label>
              <div className="grid grid-cols-2 gap-2">
                {(['아파트 · 오피스텔', '빌라 · 단독 · 원룸'] as HousingType[]).map((ht) => (
                  <button
                    key={ht}
                    type="button"
                    onClick={() => setEditHousing(ht)}
                    className={`h-11 rounded-xl border text-[12.5px] font-bold cursor-pointer ${
                      editHousing === ht
                        ? 'bg-[#EAF7F1] border-[#0A6E4E] text-[#0A6E4E]'
                        : 'bg-white border-[#DCE3DF] text-[#5C6660]'
                    }`}
                  >
                    {ht}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[14.5px] cursor-pointer"
            >
              변경 사항 저장하기
            </button>
          </form>
        </div>
      )}

      {/* Manage My Listings Modal (Real Supabase DELETE) */}
      {showMyPostsModal && (
        <div className="absolute inset-0 z-50 bg-black/45 flex items-end justify-center">
          <div className="w-full bg-white rounded-t-3xl p-5 shadow-2xl max-h-[80%] flex flex-col">
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h3 className="text-[16.5px] font-extrabold text-[#141A17]">
                내 동네 나눔·판매 게시글 관리
              </h3>
              <button
                type="button"
                onClick={() => setShowMyPostsModal(false)}
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 pr-0.5">
              {myListings.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[#6B756F]">
                  등록한 게시글이 없습니다.
                </div>
              ) : (
                myListings.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#E5EBE7] p-3 flex items-center gap-3"
                  >
                    <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-[#EEF2EF]">
                      <ListingThumbnail
                        imageUrl={item.image_url}
                        title={item.title}
                        category={item.category}
                        variant="small"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-extrabold tabular-nums">
                        {item.category === '구함' ? (
                          <span className="text-indigo-700">구함 · 요청중</span>
                        ) : (
                          <span className="text-[#0A6E4E]">
                            {item.price_krw === 0 ? '무료나눔 0원' : `${item.price_krw.toLocaleString()}원`}
                          </span>
                        )}
                      </div>
                      <div className="text-[13.5px] font-bold text-[#141A17] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#6B756F] truncate">
                        {item.campus_zone} · {formatRelativeTime(item.created_at)}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#FEF2F2] border border-[#FADBD9] text-[#C83E3B] text-[12px] font-bold flex items-center gap-1 shrink-0 cursor-pointer hover:bg-[#FDE4E2]"
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>삭제</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
