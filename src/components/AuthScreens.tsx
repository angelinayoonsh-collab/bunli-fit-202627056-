import React, { useEffect, useRef, useState } from 'react';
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
import { KOREAN_DISTRICTS, KoreanDistrict } from '../data/districts';
import {
  BeopjeongdongEntry,
  getCachedBeopjeongdongEntries,
  loadBeopjeongdongEntries,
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
    <div className="flex-1 overflow-y-auto no-scrollbar bg-white px-5 pt-6 pb-8 flex flex-col justify-between">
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
    <div className="flex-1 flex flex-col bg-white overflow-y-auto no-scrollbar">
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
  const searchInputRef = useRef<HTMLInputElement>(null);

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
    setQuery('');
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

  const applyGeoFallback = () => {
    const recommended = KOREAN_DISTRICTS[0] || currentLocation;
    setTempLocation(recommended);
    const fallbackMessage =
      '기기 위치 권한이 꺼져 있어 기본 추천 지역으로 연결합니다. 직접 검색도 가능해요!';
    setGeoNotice(fallbackMessage);
    onToast?.(fallbackMessage);
  };

  const matchBeopjeongdongFromReverse = (
    entries: BeopjeongdongEntry[],
    sido: string,
    gu: string,
    dong: string,
  ): BeopjeongdongEntry | null => {
    if (entries.length === 0) return null;
    const cleanDong = dong.replace(/[0-9·.]+(?=동$)/, '').trim();
    const candidates = [
      [gu, dong].filter(Boolean).join(' '),
      dong,
      cleanDong ? [gu, cleanDong].filter(Boolean).join(' ') : '',
      cleanDong,
      gu,
      sido,
    ].filter(Boolean);

    for (const q of candidates) {
      const hits = searchBeopjeongdong(entries, q, 5);
      if (hits.length > 0) {
        if (gu) {
          const guMatch = hits.find((h) => h.sigungu.includes(gu.replace(/구$|시$|군$/, '')));
          if (guMatch) return guMatch;
        }
        return hits[0];
      }
    }
    return null;
  };

  const reverseGeocodeCrossDevice = async (
    lat: number,
    lon: number,
  ): Promise<{ city: string; gu: string; dong: string; fullAddress: string } | null> => {
    // 1. Try BigDataCloud client-side reverse geocode (works on Vercel static & all mobile browsers without CORS/key issues)
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 4000);
      const bdcRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=ko`,
        { signal: controller.signal },
      );
      clearTimeout(tid);
      if (bdcRes.ok) {
        const bdc = (await bdcRes.json()) as {
          principalSubdivision?: string;
          city?: string;
          locality?: string;
          localityInfo?: {
            administrative?: Array<{ name?: string; order?: number }>;
          };
        };
        const adminNames = (bdc.localityInfo?.administrative ?? [])
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((item) => item.name?.trim() || '')
          .filter(Boolean);

        const city = bdc.principalSubdivision || adminNames[1] || '';
        const gu =
          adminNames.find((n) => /[시군구]$/.test(n) && n !== city) || bdc.city || '';
        const dong =
          adminNames.find((n) => /[동읍면리가]$/.test(n)) || bdc.locality || '';
        const fullAddress = [city, gu, dong].filter(Boolean).join(' ');
        if (fullAddress) {
          return { city, gu: gu || city, dong: dong || gu || city, fullAddress };
        }
      }
    } catch {
      // Fall through to /api/geocode/reverse
    }

    // 2. Fallback to backend Nominatim proxy
    try {
      const res = await fetch(`/api/geocode/reverse?lat=${lat}&lon=${lon}`);
      if (res.ok) {
        const data = (await res.json()) as {
          fullAddress: string;
          city: string;
          gu: string;
          dong: string;
        };
        if (data.fullAddress) {
          return {
            city: data.city || '',
            gu: data.gu || data.city || '',
            dong: data.dong || data.gu || '',
            fullAddress: data.fullAddress,
          };
        }
      }
    } catch {
      // Handled by caller
    }

    return null;
  };

  const runGeolocation = () => {
    setShowConsentModal(false);
    if (!navigator.geolocation) {
      applyGeoFallback();
      return;
    }
    setLocating(true);
    setGeoNotice('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const entries =
            beopjeongdongList.length > 0 ? beopjeongdongList : await loadBeopjeongdongEntries();
          if (entries.length > 0 && beopjeongdongList.length === 0) {
            setBeopjeongdongList(entries);
          }

          const geo = await reverseGeocodeCrossDevice(latitude, longitude);
          if (!geo) {
            applyGeoFallback();
            return;
          }

          const matched = matchBeopjeongdongFromReverse(
            entries,
            geo.city,
            geo.gu,
            geo.dong,
          );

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
                fullName: geo.fullAddress,
                city: geo.city || '대한민국',
                gu: geo.gu || geo.city || '현재 구',
                dong: geo.dong || '현재 동네',
                lat: latitude,
                lon: longitude,
              };

          setTempLocation(resolved);
          setGeoNotice(
            `현재 위치(${resolved.fullName})가 선택되었어요. 아래 [이 동네로 설정하기] 버튼을 눌러 완료해 주세요.`,
          );
        } catch {
          applyGeoFallback();
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        applyGeoFallback();
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 },
    );
  };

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
            onClick={() => setShowConsentModal(true)}
            disabled={locating}
            className="w-full h-12 rounded-2xl bg-[#EAF7F1] border border-[#BDE4D1] text-[#0A6E4E] font-bold text-[14.5px] flex items-center justify-center gap-2 hover:bg-[#DCF1E7] transition-colors cursor-pointer mb-4"
          >
            {locating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>현재 위치 주소 확인 중...</span>
              </>
            ) : (
              <>
                <Crosshair className="w-4 h-4" />
                <span>📍 현재 위치로 자동 설정하기</span>
              </>
            )}
          </button>

          {geoNotice && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-[#F4F8F6] border border-[#D8E7DF] text-[12px] text-[#0A6E4E] font-medium">
              {geoNotice}
            </div>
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
                onClick={runGeolocation}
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
