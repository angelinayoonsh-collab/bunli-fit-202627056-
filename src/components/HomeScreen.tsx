import React, { useCallback, useRef, useState } from 'react';
import {
  MapPin,
  ChevronDown,
  CalendarCheck2,
  Camera,
  AlertTriangle,
  X,
  Check,
  Loader2,
} from 'lucide-react';
import { Listing, ScreenId, UserProfile } from '../types';
import { QUIZ_ITEMS } from '../data/districts';
import { PullToRefreshBanner, usePullToRefresh } from './PullToRefresh';
import { ListingThumbnail } from './MarketScreens';

interface HomeScreenProps {
  profile: UserProfile;
  listings: Listing[];
  completedListingIds?: string[];
  onNavigate: (screen: ScreenId) => void;
  onSelectListing: (listing: Listing) => void;
  onUpdateRadius: (radiusKm: number) => void;
  onAlbumUploadAnalyze: (file: File) => Promise<void>;
  onRefresh: () => Promise<void>;
  onQuizCorrect?: (quizId: string) => boolean;
  isAnalyzingAlbum: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  listings,
  completedListingIds = [],
  onNavigate,
  onSelectListing,
  onUpdateRadius,
  onAlbumUploadAnalyze,
  onRefresh,
  onQuizCorrect,
  isAnalyzingAlbum,
}) => {
  const [showRadiusModal, setShowRadiusModal] = useState(false);
  const [tempRadiusKm, setTempRadiusKm] = useState<number>(profile.radiusKm);
  const [visibleQuizIds, setVisibleQuizIds] = useState<string[]>(() =>
    QUIZ_ITEMS.slice(0, 3).map((q) => q.id),
  );
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<'O' | 'X' | null>(null);
  const [quizTempBoosted, setQuizTempBoosted] = useState(false);
  const albumInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const rotateQuizzes = useCallback(() => {
    setVisibleQuizIds((prevIds) => {
      const candidates = QUIZ_ITEMS.filter((q) => !prevIds.includes(q.id));
      const pool = candidates.length >= 3 ? [...candidates] : [...QUIZ_ITEMS];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, 3).map((q) => q.id);
    });
  }, []);

  const handleHomePullRefresh = useCallback(async () => {
    await onRefresh();
    rotateQuizzes();
  }, [onRefresh, rotateQuizzes]);

  const { pullDistance, isRefreshing, isDragging, handlers } = usePullToRefresh({
    scrollRef,
    onRefresh: handleHomePullRefresh,
  });

  const visibleQuizzes = visibleQuizIds
    .map((id) => QUIZ_ITEMS.find((q) => q.id === id))
    .filter((q): q is (typeof QUIZ_ITEMS)[number] => Boolean(q));
  const activeQuiz = QUIZ_ITEMS.find((q) => q.id === activeQuizId) ?? null;

  const handleAlbumChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isAnalyzingAlbum) return;
    await onAlbumUploadAnalyze(file);
  };

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden relative">
      <PullToRefreshBanner
        pullDistance={pullDistance}
        isRefreshing={isRefreshing}
        isDragging={isDragging}
        spinnerOnly
      />
      <div
        ref={scrollRef}
        {...handlers}
        className={`flex-1 overflow-y-auto overscroll-y-contain no-scrollbar pb-[86px] ${
          isDragging ? 'select-none' : ''
        }`}
      >
        {/* Neighborhood Selector Row below global TopAppBar */}
        <div className="px-4 pt-3 pb-2.5 flex items-center justify-between bg-white">
          <button
            type="button"
            onClick={() => {
              setTempRadiusKm(profile.radiusKm);
              setShowRadiusModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#DCE3DF] bg-white hover:bg-[#F7F9F8] text-[13px] font-bold text-[#141A17] cursor-pointer transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#0A6E4E]" />
            <span className="truncate max-w-[210px]">{profile.district}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#5C6660]" />
          </button>

          <span className="text-[11.5px] font-semibold text-[#5C6660] tabular-nums">
            반경 {profile.radiusKm}km
          </span>
        </div>

      <div className="px-4 pb-6 space-y-4">
        {/* Today's pickup banner */}
        <div className="rounded-2xl bg-[#EAF7F1] border border-[#CFEADF] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarCheck2 className="w-4 h-4 text-[#0A6E4E] shrink-0" />
            <span className="text-[12.5px] font-bold text-[#0A6E4E] truncate">
              오늘 밤은 재활용·투명페트병 내놓는 날 (20:00~)
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="text-[12px] font-bold text-[#0A6E4E] whitespace-nowrap shrink-0 cursor-pointer hover:underline"
          >
            달력 보기 &gt;
          </button>
        </div>

        {/* Hero AI Scan Card */}
        <section className="rounded-[24px] bg-[#065C41] text-white p-5 shadow-sm">
          <span className="inline-block px-2.5 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold mb-3">
            AI 비전 실시간 판독
          </span>
          <h2 className="text-[23px] font-extrabold leading-[1.3] mb-2">
            헷갈리는 쓰레기,
            <br />
            3초 만에 스캔하세요
          </h2>
          <p className="text-[13px] text-white/85 leading-relaxed mb-5">
            우리 동네 기준 배출법과 나눔 가치를 바로 알려드려요.
          </p>

          <button
            type="button"
            onClick={() => onNavigate('camera')}
            className="w-full h-12 rounded-2xl bg-white text-[#065C41] font-extrabold text-[14.5px] flex items-center justify-center gap-2 shadow-sm hover:bg-[#F3FAF6] active:scale-[0.99] transition-all cursor-pointer"
          >
            <Camera className="w-5 h-5" />
            <span>카메라로 쓰레기 · 물건 찍기</span>
          </button>

          <div className="text-center mt-3">
            <input
              ref={albumInputRef}
              type="file"
              accept="image/*"
              onChange={handleAlbumChange}
              className="sr-only"
            />
            <button
              type="button"
              disabled={isAnalyzingAlbum}
              onClick={() => albumInputRef.current?.click()}
              className="text-[12.5px] font-semibold text-white/90 underline underline-offset-4 hover:text-white cursor-pointer inline-flex items-center gap-1.5"
            >
              {isAnalyzingAlbum ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>AI 판독 중...</span>
                </>
              ) : (
                <span>앨범에서 사진 불러오기</span>
              )}
            </button>
          </div>
        </section>

        {/* Separation Quiz Section */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-[15.5px] font-extrabold text-[#141A17]">
              자주 헷갈리는 분리배출 퀴즈
            </h3>
            <span className="text-[12px] text-[#5C6660] font-medium">눌러서 O/X 확인</span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {visibleQuizzes.map((quiz) => (
              <button
                key={quiz.id}
                type="button"
                onClick={() => {
                  setActiveQuizId(quiz.id);
                  setSelectedQuizAnswer(null);
                  setQuizTempBoosted(false);
                }}
                className="px-3.5 py-2 rounded-full border border-[#DCE3DF] bg-white hover:border-[#0A6E4E] hover:bg-[#F5FBF8] text-[12.5px] font-semibold text-[#1E2521] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {quiz.chipLabel}
              </button>
            ))}
          </div>
        </section>

        {/* Fine Warning Banner */}
        <button
          type="button"
          onClick={() => onNavigate('fines')}
          className="w-full rounded-2xl bg-[#FEF2F2] border border-[#FADBD9] px-3.5 py-3 flex items-center gap-2.5 text-left hover:bg-[#FDE8E7] transition-colors cursor-pointer"
        >
          <AlertTriangle className="w-5 h-5 text-[#C83E3B] shrink-0" />
          <span className="min-w-0 text-[12.5px] font-bold text-[#B3312E] leading-snug break-keep">
            종량제 봉투에 음식물·재활용 혼합 배출 시 1차 과태료 10만 원! 기준 확인하기 &gt;
          </span>
        </button>

        {/* Live Listings Horizontal Section */}
        <section>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h3 className="text-[15.5px] font-extrabold text-[#141A17] min-w-0 truncate">
              버리기 아까운 우리 동네 무료나눔 · 알뜰순환
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="text-[12.5px] font-bold text-[#0A6E4E] whitespace-nowrap shrink-0 cursor-pointer hover:underline ml-1"
            >
              전체보기 &gt;
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full">
            {listings.slice(0, 4).map((item) => {
              const isCompleted =
                Boolean(item.isCompleted) || completedListingIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectListing(item)}
                  className="min-w-0 rounded-2xl border border-[#E5EBE7] bg-[#F8FAF9] overflow-hidden text-left hover:border-[#0A6E4E]/50 transition-colors cursor-pointer flex flex-col"
                >
                  <div className="h-[110px] w-full bg-[#EFF3F1] overflow-hidden">
                    <ListingThumbnail
                      itemId={item.id}
                      imageUrl={item.image_url}
                      title={item.title}
                      category={item.category}
                      variant="home"
                    />
                  </div>
                  <div className="p-2.5 min-w-0 w-full">
                    <div className="flex items-center gap-1 flex-wrap mb-0.5 min-w-0">
                      {isCompleted && (
                        <span className="px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold whitespace-nowrap">
                          {item.category === '알뜰판매'
                            ? '판매 완료'
                            : item.category === '구함'
                              ? '구함 완료'
                              : '나눔 완료'}
                        </span>
                      )}
                      {item.category === '구함' ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold whitespace-nowrap">
                          구함 · 요청중
                        </span>
                      ) : (
                        <span className="text-[12px] font-extrabold text-[#0A6E4E] tabular-nums truncate">
                          {item.price_krw === 0 ? '무료나눔 0원' : `${item.price_krw.toLocaleString()}원`}
                        </span>
                      )}
                    </div>
                    <div className="text-[13px] font-bold text-[#141A17] truncate mb-0.5">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#6B756F] truncate">{item.campus_zone}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
      </div>

      {/* Neighborhood & Radius Change Modal */}
      {showRadiusModal && (
        <div
          onClick={() => setShowRadiusModal(false)}
          className="absolute inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-3xl p-5 shadow-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-extrabold text-[#141A17]">동네 및 탐색 반경 설정</h3>
              <button
                type="button"
                onClick={() => setShowRadiusModal(false)}
                aria-label="닫기"
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F5F8F6] border border-[#E2E8E4] mb-4 flex items-center justify-between">
              <div>
                <div className="text-[11.5px] text-[#5C6660]">현재 설정 동네</div>
                <div className="text-[14.5px] font-bold text-[#141A17]">{profile.district}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowRadiusModal(false);
                  onNavigate('location');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#0A6E4E] text-white text-[12px] font-bold cursor-pointer"
              >
                동네 변경
              </button>
            </div>

            <div className="text-[13px] font-bold text-[#141A17] mb-2">
              나눔 마켓 탐색 반경 ({tempRadiusKm}km)
            </div>
            <div className="grid grid-cols-4 gap-2 mb-5">
              {[1, 2, 3, 5].map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => setTempRadiusKm(km)}
                  className={`h-10 rounded-xl text-[13px] font-bold border transition-colors cursor-pointer ${
                    tempRadiusKm === km
                      ? 'bg-[#0A6E4E] text-white border-[#0A6E4E]'
                      : 'bg-white text-[#5C6660] border-[#DCE3DF]'
                  }`}
                >
                  {km}km
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                onUpdateRadius(tempRadiusKm);
                setShowRadiusModal(false);
              }}
              className="w-full h-11 rounded-xl bg-[#0A6E4E] text-white font-bold text-[14px] cursor-pointer"
            >
              적용하기
            </button>
          </div>
        </div>
      )}

      {/* O/X Quiz Bottom Sheet Modal */}
      {activeQuiz && (
        <div className="absolute inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-end justify-center">
          <div className="w-full bg-white rounded-t-3xl p-5 shadow-xl">
            <div className="w-10 h-1 bg-[#DCE3DF] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-2">
              <span className="px-2.5 py-1 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11.5px] font-bold">
                분리배출 O/X 퀴즈 · {activeQuiz.chipLabel}
              </span>
              <button
                type="button"
                onClick={() => setActiveQuizId(null)}
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h3 className="text-[16.5px] font-extrabold text-[#141A17] leading-snug mb-4">
              {activeQuiz.question}
            </h3>

            <div className="grid grid-cols-2 gap-3 w-full mb-4">
              {(['O', 'X'] as const).map((ans) => {
                const chosen = selectedQuizAnswer === ans;
                const isCorrect = activeQuiz.correctAnswer === ans;
                return (
                  <button
                    key={ans}
                    type="button"
                    onClick={() => {
                      setSelectedQuizAnswer(ans);
                      if (ans === activeQuiz.correctAnswer && onQuizCorrect) {
                        const rewarded = onQuizCorrect(activeQuiz.id);
                        if (rewarded) setQuizTempBoosted(true);
                      }
                    }}
                    className={`min-w-0 h-14 px-2 rounded-2xl border-2 font-extrabold text-[13.5px] sm:text-[14.5px] break-keep transition-colors cursor-pointer ${
                      chosen
                        ? isCorrect
                          ? 'bg-[#EAF7F1] border-[#0A6E4E] text-[#0A6E4E]'
                          : 'bg-[#FEF2F2] border-[#C83E3B] text-[#C83E3B]'
                        : 'bg-[#F8FAF9] border-[#E2E8E4] text-[#141A17] hover:border-[#0A6E4E]'
                    }`}
                  >
                    {ans === 'O' ? '⭕ 재활용 가능 (O)' : '❌ 일반·전용함 (X)'}
                  </button>
                );
              })}
            </div>

            {selectedQuizAnswer && (
              <div className="p-4 rounded-2xl bg-[#F4F8F6] border border-[#CFEADF] mb-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[13.5px] font-extrabold text-[#0A6E4E]">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{activeQuiz.answerTitle}</span>
                  </div>
                </div>
                {quizTempBoosted && (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2D6A4F] text-white text-[11px] font-bold">
                    <span>🌱 정답! 순환온도 +0.1°C 상승</span>
                  </div>
                )}
                <p className="text-[12.5px] text-[#3B443F] leading-relaxed">
                  {activeQuiz.explanation}
                </p>
                <div className="text-[11.5px] font-bold text-[#C83E3B] pt-1">
                  ⚖️ {activeQuiz.ruleTag}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveQuizId(null)}
              className="w-full h-11 rounded-xl bg-[#0A6E4E] text-white font-bold text-[14px] cursor-pointer"
            >
              확인했어요
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
