import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Recycle,
  Camera,
  HeartHandshake,
  Scale,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  Circle,
  MapPin,
  Search,
  Building2,
  Home,
  Crosshair,
  Loader2,
  X,
} from 'lucide-react';
import { HousingType, UserProfile } from '../types';
import { KoreanDistrict } from '../data/districts';
import {
  BeopjeongdongEntry,
  getCachedBeopjeongdongEntries,
  loadBeopjeongdongEntries,
  matchBeopjeongdongFromGeo,
  normalizeSidoForCsv,
  resolveFallbackCoordsForEntry,
  searchBeopjeongdong,
} from '../utils/beopjeongdong';

interface LoginScreenProps {
  onLogin: (email: string) => void;
  onDemoStart: () => void;
  onGoSignup: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, onDemoStart, onGoSignup }) => {
  const [email, setEmail] = useState('eco@boonrifit.kr');
  const [password, setPassword] = useState('boonri2026!');
  const [showPw, setShowPw] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('올바른 이메일 주소를 입력해 주세요.');
      return;
    }
    if (password.trim().length < 4) {
      setErrorMsg('비밀번호를 4자 이상 입력해 주세요.');
      return;
    }
    setErrorMsg('');
    onLogin(email.trim());
  };

  return (
    <div className="flex-1 h-full min-h-0 overflow-y-auto no-scrollbar bg-white px-5 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-between">
      <div>
        {/* Brand Top Row */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#0A6E4E] flex items-center justify-center text-white shadow-sm">
              <Recycle className="w-5 h-5" />
            </div>
            <span className="text-[22px] font-extrabold tracking-tight text-[#0A6E4E]">
              분리핏Fit
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11px] font-semibold">
            v2.6 Eco
          </span>
        </div>

        {/* Social proof pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[12px] font-semibold mb-4">
          <span>🌱</span>
          <span>현재 148,920명의 이웃이 함께 지구를 지키고 있어요</span>
        </div>

        {/* Hero Copy */}
        <h1 className="text-[24px] font-extrabold leading-[1.32] tracking-tight text-[#141A17] mb-2">
          버리기 전엔 나눔으로,
          <br />
          버릴 땐 과태료 없이 정확하게
        </h1>
        <p className="text-[13.5px] text-[#5C6660] leading-relaxed mb-5">
          사진 한 장으로 우리 동네 분리배출 기준과 수거일을 바로 확인해요.
        </p>

        {/* Feature Summary Card */}
        <div className="bg-[#F6F8F7] border border-[#E6ECE8] rounded-2xl p-4 space-y-3.5 mb-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E1F3EB] text-[#0A6E4E] flex items-center justify-center shrink-0">
              <Camera className="w-[18px] h-[18px]" />
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-[#141A17]">AI 분리배출 판독</div>
              <div className="text-[12px] text-[#5C6660]">
                찍기만 하면 재질·세척법·배출 함 즉시 안내
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E1F3EB] text-[#0A6E4E] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-[18px] h-[18px]" />
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-[#141A17]">버리기 전 동네 나눔</div>
              <div className="text-[12px] text-[#5C6660]">
                쓸 만한 물건은 찍은 사진 그대로 10초 무료나눔
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FDF4E3] text-[#C57C18] flex items-center justify-center shrink-0">
              <Scale className="w-[18px] h-[18px]" />
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-[#141A17]">과태료 사전 예방</div>
              <div className="text-[12px] text-[#5C6660]">
                우리 동네 기준 과태료 미리 확인
              </div>
            </div>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#1E2521] mb-1">
              이메일 (아이디)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#6B756F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="eco@boonrifit.kr"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F7F9F8] border border-[#DCE3DF] text-[14px] text-[#141A17] focus:outline-none focus:border-[#0A6E4E] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#1E2521] mb-1">
              비밀번호
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6B756F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호 입력"
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#F7F9F8] border border-[#DCE3DF] text-[14px] text-[#141A17] focus:outline-none focus:border-[#0A6E4E] focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label="비밀번호 표시 토글"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#6B756F] cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-[12px] text-[#C83E3B] font-medium px-1">{errorMsg}</p>
          )}

          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[15px] transition-colors cursor-pointer mt-1"
          >
            분리핏 로그인
          </button>
        </form>
      </div>

      {/* Bottom links */}
      <div className="pt-6 text-center space-y-2.5">
        <div className="text-[13px] text-[#5C6660]">
          아직 계정이 없으신가요?{' '}
          <button
            type="button"
            onClick={onGoSignup}
            className="font-bold text-[#0A6E4E] hover:underline cursor-pointer"
          >
            회원가입 바로가기 &gt;
          </button>
        </div>
        <div>
          <button
            type="button"
            onClick={onDemoStart}
            className="text-[13.5px] font-bold text-[#0A6E4E] underline underline-offset-4 hover:text-[#085C41] cursor-pointer py-1"
          >
            1초 데모 체험으로 바로 둘러보기 →
          </button>
        </div>
      </div>
    </div>
  );
};

interface SignupScreenProps {
  onBack: () => void;
  onCompleteSignup: (nickname: string, email: string) => void;
}

export const SignupScreen: React.FC<SignupScreenProps> = ({ onBack, onCompleteSignup }) => {
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('eco@boonrifit.kr');
  const [emailCheckStatus, setEmailCheckStatus] = useState<'idle' | 'available' | 'duplicate' | 'invalid'>('idle');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [formError, setFormError] = useState('');

  const pwMatched = password.length >= 6 && password === confirmPw;

  const handleDuplicateCheck = () => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailCheckStatus('invalid');
      return;
    }
    const reserved = ['admin@boonrifit.kr', 'taken@boonrifit.kr', 'test@boonrifit.kr'];
    if (reserved.includes(trimmed.toLowerCase())) {
      setEmailCheckStatus('duplicate');
    } else {
      setEmailCheckStatus('available');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) {
      setFormError('이웃들에게 보여질 닉네임을 입력해 주세요.');
      return;
    }
    if (emailCheckStatus !== 'available') {
      setFormError('이메일 중복확인을 먼저 완료해 주세요.');
      return;
    }
    if (password.length < 6) {
      setFormError('비밀번호는 영문, 숫자 포함 6자 이상으로 입력해 주세요.');
      return;
    }
    if (password !== confirmPw) {
      setFormError('비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    setFormError('');
    onCompleteSignup(nickname.trim(), email.trim());
  };

  return (
    <div className="flex-1 h-full min-h-0 flex flex-col bg-white overflow-y-auto no-scrollbar pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* Header */}
      <header className="h-[54px] px-4 flex items-center justify-between border-b border-[#EEF2EF] shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-[14px] font-medium text-[#141A17] cursor-pointer py-1.5"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>뒤로가기</span>
        </button>
        <span className="text-[16px] font-bold text-[#141A17]">이메일 회원가입</span>
        <span className="text-[13px] font-bold text-[#0A6E4E]">1/2</span>
      </header>

      <form onSubmit={handleSubmit} className="flex-1 p-5 flex flex-col justify-between">
        <div>
          <h1 className="text-[22px] font-extrabold text-[#141A17] mb-1.5">
            반가워요! 이웃이 되어주세요
          </h1>
          <p className="text-[13.5px] text-[#5C6660] leading-relaxed mb-5">
            간단한 정보만 입력하면 우리 동네 분리배출 기준과 나눔 마켓을 바로 이용할 수 있어요.
          </p>

          <div className="bg-[#F6F8F7] border border-[#E5EBE7] rounded-2xl p-4 space-y-4">
            {/* Nickname */}
            <div>
              <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
                닉네임
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="예: 지구는내가지킨다"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#DCE3DF] text-[14px] focus:outline-none focus:border-[#0A6E4E]"
              />
            </div>

            {/* Email + duplicate check */}
            <div>
              <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
                이메일 (아이디)
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailCheckStatus('idle');
                  }}
                  placeholder="eco@boonrifit.kr"
                  className="flex-1 h-11 px-3.5 rounded-xl bg-white border border-[#DCE3DF] text-[14px] focus:outline-none focus:border-[#0A6E4E]"
                />
                <button
                  type="button"
                  onClick={handleDuplicateCheck}
                  className="px-3.5 h-11 rounded-xl bg-[#EAF7F1] border border-[#C6E6D7] text-[#0A6E4E] text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#DCF1E7] transition-colors"
                >
                  중복확인
                </button>
              </div>
              <p
                className={`text-[11.5px] mt-1.5 ${
                  emailCheckStatus === 'available'
                    ? 'text-[#0A6E4E] font-semibold'
                    : emailCheckStatus === 'duplicate' || emailCheckStatus === 'invalid'
                      ? 'text-[#C83E3B] font-semibold'
                      : 'text-[#6B756F]'
                }`}
              >
                {emailCheckStatus === 'available'
                  ? '✓ 사용 가능한 이메일이에요!'
                  : emailCheckStatus === 'duplicate'
                    ? '이미 가입된 이메일입니다. 다른 이메일을 입력해 주세요.'
                    : emailCheckStatus === 'invalid'
                      ? '올바른 이메일 형식을 입력해 주세요.'
                      : '사용 중인 이메일인지 먼저 확인해 주세요.'}
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
                비밀번호
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="영문, 숫자 포함 6자 이상"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#DCE3DF] text-[14px] focus:outline-none focus:border-[#0A6E4E]"
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
                비밀번호 확인
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="비밀번호를 한 번 더 입력하세요"
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-white border border-[#DCE3DF] text-[14px] focus:outline-none focus:border-[#0A6E4E]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {pwMatched ? (
                    <CheckCircle2 className="w-5 h-5 text-[#0A6E4E]" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#747E78]" />
                  )}
                </span>
              </div>
              <p className={`text-[11.5px] mt-1.5 ${pwMatched ? 'text-[#0A6E4E] font-semibold' : 'text-[#6B756F]'}`}>
                {pwMatched
                  ? '✓ 비밀번호가 일치합니다.'
                  : confirmPw.length > 0 && password !== confirmPw
                    ? '비밀번호가 일치하지 않아요.'
                    : '비밀번호 일치 여부를 실시간으로 확인합니다.'}
              </p>
            </div>
          </div>

          {formError && (
            <p className="text-[12.5px] text-[#C83E3B] font-semibold mt-3 px-1">{formError}</p>
          )}
        </div>

        <button
          type="submit"
          className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[15px] transition-colors cursor-pointer mt-6"
        >
          가입 완료하고 내 동네 설정하기 →
        </button>
      </form>
    </div>
  );
};

function renderHighlightedAddress(text: string, rawQuery: string): React.ReactNode {
  const query = rawQuery.trim();
  if (!query) return text;

  const lowerText = text.toLowerCase();
  const tokens = Array.from(
    new Set(
      (lowerText.includes(query.toLowerCase()) ? [query] : query.split(/\s+/).filter(Boolean))
        .sort((a, b) => b.length - a.length),
    ),
  );
  if (tokens.length === 0) return text;

  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isMatch = tokens.some((tok) => part.toLowerCase() === tok.toLowerCase());
    return isMatch ? (
      <span key={idx} className="font-bold text-[#2D6A4F]">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    );
  });
}

const LocationMiniMapPreview: React.FC<{
  lat: number;
  lon: number;
  label: string;
  isGpsLocation: boolean;
}> = ({ lat, lon, label, isGpsLocation }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const haloRef = useRef<L.CircleMarker | null>(null);
  const pinRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lon],
      zoom: 15,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    const halo = L.circleMarker([lat, lon], {
      radius: 18,
      color: '#0A6E4E',
      weight: 1.5,
      fillColor: '#10B981',
      fillOpacity: 0.22,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'boonri-gps-pin',
      html: `<div style="width:26px;height:26px;border-radius:9999px;background:#0A6E4E;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.32);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div></div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });

    const pin = L.marker([lat, lon], { icon: pinIcon }).addTo(map);

    mapRef.current = map;
    haloRef.current = halo;
    pinRef.current = pin;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      haloRef.current = null;
      pinRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const halo = haloRef.current;
    const pin = pinRef.current;
    if (!map || !halo || !pin) return;
    map.setView([lat, lon], 15, { animate: true });
    halo.setLatLng([lat, lon]);
    pin.setLatLng([lat, lon]);
  }, [lat, lon]);

  return (
    <div className="mb-4 rounded-2xl overflow-hidden border border-[#CBE6D8] bg-white shadow-xs">
      <div className="px-3.5 py-2.5 bg-[#EAF7F1] border-b border-[#D4ECDF] flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-extrabold text-[#0A6E4E] truncate">
          {isGpsLocation ? `📍 현재 GPS 위치: ${label}` : `📍 선택한 위치: ${label}`}
        </span>
        <span className="text-[10.5px] font-bold text-[#2D6A4F] tabular-nums shrink-0">
          {lat.toFixed(4)}, {lon.toFixed(4)}
        </span>
      </div>
      <div ref={containerRef} className="w-full h-[170px] bg-[#E8EFEA] relative z-0" />
    </div>
  );
};

interface LocationSettingScreenProps {
  profile: UserProfile;
  onBack: () => void;
  onToast?: (message: string) => void;
  onConfirmLocation: (update: {
    district: string;
    gu: string;
    dong: string;
    lat: number;
    lon: number;
    housingType: HousingType;
  }) => void;
}

export const LocationSettingScreen: React.FC<LocationSettingScreenProps> = ({
  profile,
  onBack,
  onToast,
  onConfirmLocation,
}) => {
  const currentLocation: KoreanDistrict = {
    fullName: profile.district || '인천 미추홀구 용현동',
    city: '인천광역시',
    gu: profile.gu || '미추홀구',
    dong: profile.dong || '용현동',
    lat: profile.lat || 37.4508,
    lon: profile.lon || 126.6572,
  };
  const currentHousingType: HousingType = profile.housingType || '아파트 · 오피스텔';

  const [query, setQuery] = useState('');
  const [beopjeongdongList, setBeopjeongdongList] = useState<BeopjeongdongEntry[]>(() =>
    getCachedBeopjeongdongEntries(),
  );
  const [loadingCsv, setLoadingCsv] = useState(() => getCachedBeopjeongdongEntries().length === 0);
  const [tempLocation, setTempLocation] = useState<KoreanDistrict>(currentLocation);
  const [tempHousingType, setTempHousingType] = useState<HousingType>(currentHousingType);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState('');
  const [geoNoticeTone, setGeoNoticeTone] = useState<'info' | 'warn'>('info');
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [isGpsResolved, setIsGpsResolved] = useState(false);
  const [permissionState, setPermissionState] = useState<'granted' | 'prompt' | 'denied' | 'unknown'>('unknown');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const beopjeongdongRef = useRef<BeopjeongdongEntry[]>(beopjeongdongList);
  const hasAutoQueriedGrantedRef = useRef(false);

  useEffect(() => {
    beopjeongdongRef.current = beopjeongdongList;
  }, [beopjeongdongList]);

  useEffect(() => {
    setTempLocation({
      fullName: profile.district || '인천 미추홀구 용현동',
      city: '인천광역시',
      gu: profile.gu || '미추홀구',
      dong: profile.dong || '용현동',
      lat: profile.lat || 37.4508,
      lon: profile.lon || 126.6572,
    });
    setTempHousingType(profile.housingType || '아파트 · 오피스텔');
  }, [profile.district, profile.gu, profile.dong, profile.lat, profile.lon, profile.housingType]);

  useEffect(() => {
    if (beopjeongdongList.length > 0) {
      setLoadingCsv(false);
      return;
    }
    let mounted = true;
    loadBeopjeongdongEntries().then((entries) => {
      if (mounted) {
        beopjeongdongRef.current = entries;
        setBeopjeongdongList(entries);
        setLoadingCsv(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [beopjeongdongList.length]);

  const matchedEntries = query.trim().length >= 1
    ? searchBeopjeongdong(beopjeongdongList, query, 15)
    : [];

  const handleCancel = () => {
    setTempLocation(currentLocation);
    setTempHousingType(currentHousingType);
    setQuery('');
    setGeoNotice('');
    setShowConsentModal(false);
    setShowMapPreview(false);
    setIsGpsResolved(false);
    onBack();
  };

  const handleSelectEntry = (entry: BeopjeongdongEntry) => {
    const fallbackCoords = resolveFallbackCoordsForEntry(entry);
    const nextDistrict: KoreanDistrict = {
      fullName: entry.fullAddress,
      city: entry.sido,
      gu: entry.sigungu,
      dong: entry.dong,
      lat: fallbackCoords.lat,
      lon: fallbackCoords.lon,
    };
    setTempLocation(nextDistrict);
    setIsGpsResolved(false);
    setQuery('');
    setGeoNoticeTone('info');
    setGeoNotice(`${entry.fullAddress} 선택됨 · 아래 [이 동네로 설정하기] 버튼을 눌러 확정해 주세요.`);

    // Refine coordinates in temporary draft state only if Nominatim geocoder responds
    void (async () => {
      try {
        const res = await fetch(`/api/geocode/search?q=${encodeURIComponent(entry.fullAddress)}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          results?: Array<{ lat: number; lon: number }>;
        };
        const first = data.results?.[0];
        if (first && Number.isFinite(first.lat) && Number.isFinite(first.lon)) {
          setTempLocation((prev) =>
            prev.fullName === entry.fullAddress
              ? { ...prev, lat: first.lat, lon: first.lon }
              : prev,
          );
        }
      } catch {
        // Fallback coordinates already applied to tempLocation
      }
    })();
  };

  const handleDisagreeConsent = () => {
    setShowConsentModal(false);
    setGeoNotice('');
    setTimeout(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const reverseGeocodeKoreanAdmin = useCallback(
    async (
      lat: number,
      lon: number,
    ): Promise<{
      sidoCandidates: string[];
      sigunguCandidates: string[];
      dongCandidates: string[];
    } | null> => {
      const sidoCandidates: string[] = [];
      const sigunguCandidates: string[] = [];
      const dongCandidates: string[] = [];

      const pushUnique = (target: string[], val?: string) => {
        const t = val?.trim();
        if (t && /[가-힣]/.test(t) && !target.includes(t)) {
          target.push(t);
        }
      };

      const fetchNominatimDirect = async () => {
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 5000);
          const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=ko&addressdetails=1`;
          const res = await fetch(url, {
            signal: controller.signal,
            headers: { 'Accept-Language': 'ko' },
          });
          clearTimeout(tid);
          if (!res.ok) return;
          const data = (await res.json()) as { address?: Record<string, string> };
          const addr = data.address ?? {};
          pushUnique(sidoCandidates, addr.province);
          pushUnique(sidoCandidates, addr.state);
          pushUnique(sidoCandidates, addr.city);

          pushUnique(sigunguCandidates, addr.borough);
          pushUnique(sigunguCandidates, addr.county);
          pushUnique(sigunguCandidates, addr.city_district);
          pushUnique(sigunguCandidates, addr.district);
          if (addr.city && !normalizeSidoForCsv(addr.city)) {
            pushUnique(sigunguCandidates, addr.city);
          }

          pushUnique(dongCandidates, addr.quarter);
          pushUnique(dongCandidates, addr.neighbourhood);
          pushUnique(dongCandidates, addr.suburb);
          pushUnique(dongCandidates, addr.village);
          pushUnique(dongCandidates, addr.town);
          pushUnique(dongCandidates, addr.hamlet);
        } catch {
          // Fall through to proxy / BigDataCloud
        }
      };

      const fetchServerReverseProxy = async () => {
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 5000);
          const res = await fetch(`/api/geocode/reverse?lat=${lat}&lon=${lon}`, {
            signal: controller.signal,
          });
          clearTimeout(tid);
          if (!res.ok) return;
          const data = (await res.json()) as {
            province?: string;
            city?: string;
            gu?: string;
            dong?: string;
            dongCandidates?: string[];
          };
          pushUnique(sidoCandidates, data.province);
          pushUnique(sidoCandidates, data.city);
          pushUnique(sigunguCandidates, data.gu);
          if (data.city && !normalizeSidoForCsv(data.city)) {
            pushUnique(sigunguCandidates, data.city);
          }
          if (Array.isArray(data.dongCandidates)) {
            data.dongCandidates.forEach((d) => pushUnique(dongCandidates, d));
          }
          pushUnique(dongCandidates, data.dong);
        } catch {
          // Handled alongside BigDataCloud
        }
      };

      const fetchBigDataCloud = async () => {
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 5000);
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=ko`,
            { signal: controller.signal },
          );
          clearTimeout(tid);
          if (!res.ok) return;
          const bdc = (await res.json()) as {
            principalSubdivision?: string;
            city?: string;
            locality?: string;
            localityInfo?: {
              administrative?: Array<{ name?: string; order?: number; adminLevel?: number }>;
            };
          };

          const sortedAdmins = [...(bdc.localityInfo?.administrative ?? [])]
            .sort((a, b) => (b.order ?? 0) - (a.order ?? 0))
            .map((item) => item.name?.trim() || '')
            .filter((name) => Boolean(name) && /[가-힣]/.test(name));

          pushUnique(sidoCandidates, bdc.principalSubdivision);
          sortedAdmins
            .filter((n) => Boolean(normalizeSidoForCsv(n)))
            .forEach((n) => pushUnique(sidoCandidates, n));

          if (bdc.city && !normalizeSidoForCsv(bdc.city)) {
            pushUnique(sigunguCandidates, bdc.city);
          }
          sortedAdmins
            .filter((n) => /[시군구]$/.test(n) && !normalizeSidoForCsv(n))
            .forEach((n) => pushUnique(sigunguCandidates, n));

          pushUnique(dongCandidates, bdc.locality);
          sortedAdmins
            .filter((n) => /[동읍면리가]$/.test(n) && !normalizeSidoForCsv(n))
            .forEach((n) => pushUnique(dongCandidates, n));
        } catch {
          // Non-fatal if Nominatim succeeded
        }
      };

      await Promise.all([fetchNominatimDirect(), fetchBigDataCloud()]);
      if (dongCandidates.length === 0) {
        await fetchServerReverseProxy();
      }

      if (
        sidoCandidates.length === 0 &&
        sigunguCandidates.length === 0 &&
        dongCandidates.length === 0
      ) {
        return null;
      }

      return { sidoCandidates, sigunguCandidates, dongCandidates };
    },
    [],
  );

  const handlePositionSuccess = useCallback(
    async (pos: GeolocationPosition) => {
      try {
        const { latitude, longitude } = pos.coords;
        const entries =
          beopjeongdongRef.current.length > 0
            ? beopjeongdongRef.current
            : await loadBeopjeongdongEntries();
        if (entries.length > 0 && beopjeongdongRef.current.length === 0) {
          beopjeongdongRef.current = entries;
          setBeopjeongdongList(entries);
        }

        const geo = await reverseGeocodeKoreanAdmin(latitude, longitude);
        if (!geo) {
          setGeoNoticeTone('warn');
          const msg =
            '현재 좌표의 행정구역을 불러오지 못했어요. 아래에서 동네 이름을 직접 검색해 주세요.';
          setGeoNotice(msg);
          setShowMapPreview(true);
          setTempLocation((prev) => ({ ...prev, lat: latitude, lon: longitude }));
          setIsGpsResolved(true);
          return;
        }

        const matched = matchBeopjeongdongFromGeo(entries, geo);

        const fallbackSido =
          normalizeSidoForCsv(geo.sidoCandidates[0] || '') || geo.sidoCandidates[0] || '';
        const fallbackGu = geo.sigunguCandidates[0] || '';
        const fallbackDong = geo.dongCandidates[0] || fallbackGu || fallbackSido;
        const fallbackFull = [fallbackSido, fallbackGu, fallbackDong]
          .filter(Boolean)
          .join(' ');

        const resolved: KoreanDistrict = matched
          ? {
              fullName: matched.fullAddress,
              city: matched.sido,
              gu: matched.sigungu,
              dong: matched.dong,
              lat: latitude,
              lon: longitude,
            }
          : {
              fullName: fallbackFull || currentLocation.fullName,
              city: fallbackSido || currentLocation.city,
              gu: fallbackGu || currentLocation.gu,
              dong: fallbackDong || currentLocation.dong,
              lat: latitude,
              lon: longitude,
            };

        setTempLocation(resolved);
        setShowMapPreview(true);
        setIsGpsResolved(true);
        setGeoNoticeTone('info');
        setGeoNotice(
          `현재 GPS 위치(${resolved.fullName})를 찾았어요. 아래 지도에서 위치를 확인한 뒤 [이 동네로 설정하기]를 눌러 주세요.`,
        );
      } catch {
        setGeoNoticeTone('warn');
        setGeoNotice('위치 주소 변환 중 오류가 발생했어요. 동네 이름을 직접 검색해 주세요.');
      } finally {
        setLocating(false);
      }
    },
    [
      currentLocation.city,
      currentLocation.dong,
      currentLocation.fullName,
      currentLocation.gu,
      reverseGeocodeKoreanAdmin,
    ],
  );

  const handleGeolocationError = useCallback(
    (err: GeolocationPositionError, isSilentAutoCheck: boolean) => {
      setLocating(false);
      setGeoNoticeTone('warn');

      if (err.code === 1) {
        const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
        const msg = isInIframe
          ? '미리보기 창에서는 보안 정책상 GPS가 제한될 수 있어요. 새 창 열기 또는 배포 링크에서 다시 시도해 주세요!'
          : '위치 권한이 거부되어 있어요. 브라우저 또는 기기 설정에서 위치 접근을 허용하거나 아래에서 동네를 직접 검색해 주세요.';
        setGeoNotice(msg);
        if (!isSilentAutoCheck) {
          onToast?.(msg);
        }
        return;
      }

      const msg =
        '현재 GPS 신호가 약하거나 응답 시간이 초과되었어요. 잠시 후 다시 시도하거나 동네 이름을 직접 검색해 주세요.';
      setGeoNotice(msg);
      if (!isSilentAutoCheck) {
        onToast?.(msg);
      }
    },
    [onToast],
  );

  const runGeolocation = useCallback(
    (options?: { silent?: boolean }) => {
      const isSilent = Boolean(options?.silent);
      setShowConsentModal(false);
      if (!navigator.geolocation) {
        setGeoNoticeTone('warn');
        const msg = '이 기기나 브라우저에서는 GPS 위치 조회를 지원하지 않아요. 동네를 직접 검색해 주세요.';
        setGeoNotice(msg);
        if (!isSilent) onToast?.(msg);
        return;
      }

      setLocating(true);
      setGeoNotice('');

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void handlePositionSuccess(pos);
        },
        (err) => {
          // Retry once with relaxed accuracy within 3s when signal is weak or timed out (code 2 or 3)
          if (err.code === 2 || err.code === 3) {
            navigator.geolocation.getCurrentPosition(
              (retryPos) => {
                void handlePositionSuccess(retryPos);
              },
              (retryErr) => {
                handleGeolocationError(retryErr, isSilent);
              },
              { enableHighAccuracy: false, timeout: 3000, maximumAge: 60000 },
            );
            return;
          }
          handleGeolocationError(err, isSilent);
        },
        { enableHighAccuracy: true, timeout: 3000, maximumAge: 60000 },
      );
    },
    [handleGeolocationError, handlePositionSuccess, onToast],
  );

  // Check browser geolocation permission state on entry and auto-trigger high-accuracy GPS when already granted
  useEffect(() => {
    let active = true;
    let statusRef: PermissionStatus | null = null;

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          if (!active) return;
          statusRef = status;
          setPermissionState(status.state);
          if (status.state === 'granted' && !hasAutoQueriedGrantedRef.current) {
            hasAutoQueriedGrantedRef.current = true;
            runGeolocation({ silent: true });
          }
          status.onchange = () => {
            if (!active) return;
            setPermissionState(status.state);
          };
        })
        .catch(() => {
          if (active) setPermissionState('unknown');
        });
    }

    return () => {
      active = false;
      if (statusRef) {
        statusRef.onchange = null;
      }
    };
  }, [runGeolocation]);

  return (
    <div className="flex-1 flex flex-col bg-white overflow-y-auto no-scrollbar relative">
      {/* Header */}
      <header className="h-[54px] px-4 flex items-center justify-between border-b border-[#EEF2EF] shrink-0">
        <button
          type="button"
          onClick={handleCancel}
          aria-label="뒤로가기"
          className="w-9 h-9 -ml-1.5 flex items-center justify-center text-[#141A17] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-[16px] font-bold text-[#141A17]">내 동네 설정</span>
        <button
          type="button"
          onClick={handleCancel}
          aria-label="닫기"
          className="w-9 h-9 -mr-1.5 flex items-center justify-center text-[#5C6660] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 p-5 flex flex-col justify-between">
        <div>
          <h1 className="text-[22px] font-extrabold text-[#141A17] mb-1.5">
            어느 동네 기준으로 안내할까요?
          </h1>
          <p className="text-[13.5px] text-[#5C6660] leading-relaxed mb-4">
            동네마다 분리배출 요일과 과태료 기준이 달라요. 정확한 동네를 설정해 주세요.
          </p>

          {/* Auto GPS Button */}
          <button
            type="button"
            onClick={() => {
              if (permissionState === 'granted') {
                runGeolocation({ silent: false });
              } else {
                setShowConsentModal(true);
              }
            }}
            disabled={locating}
            className="w-full h-12 rounded-2xl bg-[#EAF7F1] border border-[#BDE4D1] text-[#0A6E4E] font-bold text-[14.5px] flex items-center justify-center gap-2 hover:bg-[#DCF1E7] transition-colors cursor-pointer mb-4"
          >
            {locating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>정밀 GPS로 현재 위치 확인 중...</span>
              </>
            ) : (
              <>
                <Crosshair className="w-4 h-4" />
                <span>📍 현재 위치로 자동 설정하기</span>
              </>
            )}
          </button>

          {geoNotice && (
            <div
              className={`mb-3 px-3.5 py-2.5 rounded-xl border text-[12px] font-semibold leading-relaxed ${
                geoNoticeTone === 'warn'
                  ? 'bg-[#FFF8EC] border-[#F4DEB6] text-[#9A5B13]'
                  : 'bg-[#F4F8F6] border-[#D8E7DF] text-[#0A6E4E]'
              }`}
            >
              {geoNotice}
            </div>
          )}

          {/* Real-time Mini Map Preview for Visual GPS Verification */}
          {showMapPreview && (
            <LocationMiniMapPreview
              lat={tempLocation.lat}
              lon={tempLocation.lon}
              label={tempLocation.fullName}
              isGpsLocation={isGpsResolved}
            />
          )}

          {/* Nationwide Legal-Dong Direct Search */}
          <label className="block text-[12.5px] font-bold text-[#141A17] mb-1.5">
            동네 이름 직접 검색
          </label>
          <div className="relative mb-2">
            <Search className="w-4 h-4 text-[#6B756F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="동·읍·면·리 검색 (예: 논현동, 역삼동, 매탄동)"
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#F7F9F8] border border-[#DCE3DF] text-[13.5px] focus:outline-none focus:border-[#2D6A4F] focus:bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-[#6B756F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {query.trim().length > 0 && (
            <div className="mb-3 max-h-52 overflow-y-auto rounded-xl border border-[#DCE3DF] bg-white divide-y divide-[#EEF2EF] shadow-sm">
              {loadingCsv ? (
                <div className="px-3.5 py-3 text-[12.5px] text-[#6B756F] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2D6A4F]" />
                  <span>전국 법정동 데이터를 불러오는 중...</span>
                </div>
              ) : matchedEntries.length === 0 ? (
                <div className="px-3.5 py-3 text-[12.5px] text-[#6B756F]">
                  검색 결과가 없습니다. 시·구·동 또는 읍·면 이름을 입력해 보세요.
                </div>
              ) : (
                matchedEntries.map((item) => (
                  <button
                    key={item.code || item.fullAddress}
                    type="button"
                    onClick={() => handleSelectEntry(item)}
                    className="w-full px-3.5 py-2.5 text-left flex items-center justify-between hover:bg-[#F4F8F6] transition-colors cursor-pointer"
                  >
                    <span className="text-[13.5px] font-medium text-[#141A17] truncate pr-2">
                      {renderHighlightedAddress(item.fullAddress, query)}
                    </span>
                    <span className="text-[11px] font-semibold text-[#2D6A4F] shrink-0">선택</span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Selected District Card (Temp Draft) */}
          <div className="bg-[#F6F8F7] border border-[#E2E8E4] rounded-2xl px-4 py-3.5 flex items-center justify-between mb-5">
            <div className="flex items-center gap-3 min-w-0">
              <MapPin className="w-5 h-5 text-[#0A6E4E] shrink-0" />
              <div className="min-w-0">
                <div className="text-[11.5px] text-[#5C6660] font-medium">선택된 우리 동네</div>
                <div className="text-[15.5px] font-extrabold text-[#141A17] truncate">
                  {tempLocation.fullName}
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#DCF1E7] text-[#0A6E4E] text-[11.5px] font-bold shrink-0">
              {tempLocation.fullName !== currentLocation.fullName ? '변경 예정' : '우리 동네 기준 연동'}
            </span>
          </div>

          {/* Housing Type */}
          <div className="text-[13.5px] font-bold text-[#141A17] mb-2.5">
            주거 형태를 선택해 주세요
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTempHousingType('아파트 · 오피스텔')}
              className={`p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                tempHousingType === '아파트 · 오피스텔'
                  ? 'bg-[#F0FAF5] border-[#0A6E4E]'
                  : 'bg-[#F7F9F8] border-[#E5EBE7] hover:border-[#C5D1CA]'
              }`}
            >
              <Building2
                className={`w-6 h-6 mb-2.5 ${
                  tempHousingType === '아파트 · 오피스텔' ? 'text-[#0A6E4E]' : 'text-[#5C6660]'
                }`}
              />
              <div
                className={`text-[14px] font-bold mb-0.5 ${
                  tempHousingType === '아파트 · 오피스텔' ? 'text-[#0A6E4E]' : 'text-[#141A17]'
                }`}
              >
                아파트 · 오피스텔
              </div>
              <div className="text-[11.5px] text-[#5C6660]">단지 내 전용 수거함</div>
            </button>

            <button
              type="button"
              onClick={() => setTempHousingType('빌라 · 단독 · 원룸')}
              className={`p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                tempHousingType === '빌라 · 단독 · 원룸'
                  ? 'bg-[#F0FAF5] border-[#0A6E4E]'
                  : 'bg-[#F7F9F8] border-[#E5EBE7] hover:border-[#C5D1CA]'
              }`}
            >
              <Home
                className={`w-6 h-6 mb-2.5 ${
                  tempHousingType === '빌라 · 단독 · 원룸' ? 'text-[#0A6E4E]' : 'text-[#5C6660]'
                }`}
              />
              <div
                className={`text-[14px] font-bold mb-0.5 ${
                  tempHousingType === '빌라 · 단독 · 원룸' ? 'text-[#0A6E4E]' : 'text-[#141A17]'
                }`}
              >
                빌라 · 단독 · 원룸
              </div>
              <div className="text-[11.5px] text-[#5C6660]">내 집 앞·거점 배출</div>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onConfirmLocation({
              district: tempLocation.fullName,
              gu: tempLocation.gu,
              dong: tempLocation.dong,
              lat: tempLocation.lat,
              lon: tempLocation.lon,
              housingType: tempHousingType,
            })
          }
          className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[15px] transition-colors cursor-pointer mt-6"
        >
          이 동네로 설정하기
        </button>
      </div>

      {/* Location Permission Consent Modal */}
      {showConsentModal && (
        <div
          onClick={handleDisagreeConsent}
          className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-3xl p-5 shadow-xl"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#EAF7F1] text-[#0A6E4E] flex items-center justify-center mb-3">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="text-[17px] font-extrabold text-[#141A17] mb-1.5">
              위치 정보 수집 및 이용 동의
            </h3>
            <p className="text-[13px] text-[#5C6660] leading-relaxed mb-5">
              내 주변 나눔·판매 물품과 동네별 분리배출 기준을 안내하기 위해 현재 기기의 위치 정보를 사용합니다. 기기 설정에서 위치 서비스가 켜져 있어야 정확히 인식됩니다.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDisagreeConsent}
                className="h-11 px-2 rounded-xl border border-[#DCE3DF] text-[#5C6660] font-bold text-[12.5px] whitespace-nowrap cursor-pointer hover:bg-[#F6F8F7]"
              >
                비동의 (직접 검색)
              </button>
              <button
                type="button"
                onClick={() => runGeolocation({ silent: false })}
                className="h-11 px-2 rounded-xl bg-[#0A6E4E] text-white font-bold text-[12.5px] whitespace-nowrap cursor-pointer hover:bg-[#085C41]"
              >
                동의하고 내 위치 찾기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
