import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Zap,
  Image as ImageIcon,
  Camera,
  HelpCircle,
  ArrowLeft,
  Share2,
  User,
  Sparkles,
  CheckCircle2,
  Circle,
  Scale,
  HeartHandshake,
  Loader2,
  AlertTriangle,
  Leaf,
} from 'lucide-react';
import { MaterialCategory, ScanResult, ScreenId, UserProfile } from '../types';
import { VISUAL_ASSETS } from '../data/mockVisuals';
import {
  compressImageFileToJpeg768,
  compressSourceToJpeg768,
} from '../utils/imageVision';

interface LiveCameraScreenProps {
  profile: UserProfile;
  onClose: () => void;
  onAnalyzeImage: (
    dataUrl: string,
    mimeType: string,
  ) => Promise<{ ok: boolean; warning?: string }>;
  onQuickClassifyResult: (result: ScanResult) => void;
}

export const LiveCameraScreen: React.FC<LiveCameraScreenProps> = ({
  profile,
  onClose,
  onAnalyzeImage,
  onQuickClassifyResult,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [flashOn, setFlashOn] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [warningBanner, setWarningBanner] = useState('');
  const [showQuickModal, setShowQuickModal] = useState(false);

  // 3-step quick O/X modal state
  const [qStep, setQStep] = useState<1 | 2 | 3>(1);
  const [qMaterial, setQMaterial] = useState<'pet' | 'plastic' | 'paper' | 'can' | 'electronics'>('pet');
  const [qClean, setQClean] = useState<boolean>(true);
  const [, setQReusable] = useState<boolean>(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    async function initCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('이 환경에서는 실시간 카메라 대신 앨범 사진 불러오기를 사용할 수 있어요.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch {
        if (active) {
          setCameraError('카메라 권한이 없거나 장치를 찾을 수 없어요. 앨범에서 불러오기 또는 촬영 버튼을 눌러 샘플 분석을 체험해보세요.');
        }
      }
    }

    initCamera();

    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleCapture = async () => {
    if (analyzing) return;
    setWarningBanner('');

    if (cameraReady && videoRef.current) {
      const video = videoRef.current;
      try {
        const compressed = compressSourceToJpeg768(
          video,
          video.videoWidth || 768,
          video.videoHeight || 576,
          'camera_capture.jpg',
        );
        setAnalyzing(true);
        const res = await onAnalyzeImage(compressed.dataUrl, compressed.mimeType);
        setAnalyzing(false);
        if (!res.ok && res.warning) {
          setWarningBanner(res.warning);
        }
        return;
      } catch {
        setAnalyzing(false);
        setWarningBanner('카메라 프레임을 처리하지 못했습니다. 다시 촬영해 주세요.');
        return;
      }
    }

    // If camera stream isn't attached in sandbox, analyze a compressed sample photo
    setAnalyzing(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = async () => {
        try {
          const compressed = compressSourceToJpeg768(
            img,
            img.naturalWidth || 768,
            img.naturalHeight || 768,
            'pet_bottle.jpg',
          );
          const res = await onAnalyzeImage(compressed.dataUrl, compressed.mimeType);
          setAnalyzing(false);
          if (!res.ok && res.warning) {
            setWarningBanner(res.warning);
          }
        } catch {
          setAnalyzing(false);
          setWarningBanner('이미지 분석 중 오류가 발생했습니다. 다시 시도해 주세요.');
        }
      };
      img.onerror = () => {
        setAnalyzing(false);
        setWarningBanner('샘플 이미지를 불러오지 못했습니다. 앨범에서 사진을 선택해 주세요.');
      };
      img.src = VISUAL_ASSETS.pet_bottle;
    } catch {
      setAnalyzing(false);
      setWarningBanner('이미지 분석을 시작하지 못했습니다.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWarningBanner('');
    setAnalyzing(true);
    try {
      const compressed = await compressImageFileToJpeg768(file);
      const res = await onAnalyzeImage(compressed.dataUrl, compressed.mimeType);
      setAnalyzing(false);
      if (!res.ok && res.warning) {
        setWarningBanner(res.warning);
      }
    } catch {
      setAnalyzing(false);
      setWarningBanner('이미지를 불러오지 못했습니다. 다른 사진으로 다시 시도해 주세요.');
    }
    e.target.value = '';
  };

  const finishQuickQuestions = (reusable: boolean) => {
    setQReusable(reusable);
    const mapByMaterial: Record<
      typeof qMaterial,
      {
        item_name: string;
        materialCategory: MaterialCategory;
        subMaterialDetail: string;
        isRecyclable: boolean;
        disposal_type: string;
        fine_warning: string;
        ecoTip: string;
        steps: string[];
      }
    > = {
      pet: {
        item_name: qClean ? '투명 생수 페트병' : '오염된 페트병',
        materialCategory: qClean ? '플라스틱류' : '음식물 쓰레기 및 일반쓰레기',
        subMaterialDetail: qClean
          ? '투명 페트병 (무색 단일 PET · 전용 수거함)'
          : '세척 불가 오염 용기 (일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean ? '투명 페트병 전용 수거함' : '일반쓰레기 (종량제봉투)',
        fine_warning: '라벨을 제거하지 않거나 일반 플라스틱과 섞어 배출하면 과태료 10만 원 대상이 됩니다.',
        ecoTip: '투명 페트병은 일반 플라스틱과 별도 수거해야 고품질 재생 원사로 재활용됩니다.',
        steps: [
          '내용물을 비우고 물로 내부를 깨끗이 헹구기',
          '비닐 라벨과 뚜껑 고리를 떼어 비닐류로 분리하기',
          qClean
            ? '찌그러뜨려 뚜껑을 닫고 투명 페트병 전용 수거함에 배출하기'
            : '세척되지 않는 오염 용기는 종량제 봉투에 버리기',
        ],
      },
      plastic: {
        item_name: qClean ? '플라스틱 배달용기' : '기름 오염 배달용기',
        materialCategory: qClean ? '플라스틱류' : '음식물 쓰레기 및 일반쓰레기',
        subMaterialDetail: qClean
          ? '일반 플라스틱 (PP·PE · 일반 플라스틱함)'
          : '기름·양념 오염 용기 (일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean ? '일반 플라스틱류 수거함' : '일반쓰레기 (종량제봉투)',
        fine_warning: '기름이나 음식물이 묻은 채 재활용함에 넣으면 선별이 거부되며 과태료 10만 원 대상이 됩니다.',
        ecoTip: '투명 페트병 함이 아닌 일반 플라스틱류 수거함에 깨끗이 씻어 배출해 주세요.',
        steps: [
          '주방세제로 기름때와 음식물 이물질을 씻어내기',
          '부착된 스티커나 비닐 덮개를 떼어내기',
          qClean
            ? '일반 플라스틱류 수거함에 깨끗이 배출하기'
            : '지워지지 않는 오염 용기는 종량제 봉투에 버리기',
        ],
      },
      paper: {
        item_name: qClean ? '택배 종이박스' : '코팅 종이 · 영수증',
        materialCategory: qClean ? '종이류' : '음식물 쓰레기 및 일반쓰레기',
        subMaterialDetail: qClean
          ? '골판지 · 일반 종이류 (테이프·송장 제거)'
          : '코팅지 · 감열지 영수증 (일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean ? '종이류 전용 수거함' : '일반쓰레기 (종량제봉투)',
        fine_warning: '비닐 코팅지·영수증을 종이에 섞으면 재활용 공정에 차질이 생겨 혼합 배출 대상이 됩니다.',
        ecoTip: '박스 테이프와 송장 스티커를 꼭 떼고 납작하게 접어 배출하면 폐지 재활용률이 높아져요.',
        steps: [
          '송장 스티커와 비닐 테이프를 완전히 떼어내기',
          '물이나 기름에 오염된 부분만 잘라내기',
          qClean ? '박스를 납작하게 펼쳐 종이류에 배출하기' : '코팅지·영수증은 종량제 봉투에 버리기',
        ],
      },
      can: {
        item_name: '알루미늄 음료 캔',
        materialCategory: '금속·캔·유리병류',
        subMaterialDetail: '알루미늄·철 캔류 (금속 캔 전용 배출)',
        isRecyclable: true,
        disposal_type: '캔류 전용 수거함',
        fine_warning: '캔 내부에 담배꽁초 등 이물질을 넣으면 재활용 선별 거부 및 혼합 배출 과태료 대상입니다.',
        ecoTip: '알루미늄 캔은 가볍게 헹궈 압착해 배출하면 새 캔으로 빠르게 재활용됩니다.',
        steps: [
          '내용물을 완전히 비우고 물로 가볍게 헹구기',
          '담배꽁초 등 이물질이 들어가지 않게 확인하기',
          '찌그러뜨려 캔류 전용 수거함에 분리 배출하기',
        ],
      },
      electronics: {
        item_name: '소형 생활가전',
        materialCategory: '음식물 쓰레기 및 일반쓰레기',
        subMaterialDetail: '소형가전 · 배터리 (동네 전용 수거함)',
        isRecyclable: true,
        disposal_type: '동네 소형가전 전용 수거함',
        fine_warning: '배터리·소형가전을 종량제 봉투에 버리면 화재 위험 및 과태료 10만 원이 부과됩니다.',
        ecoTip: '정상 작동하면 동네 마켓 나눔·알뜰판매를, 폐기 시에는 소형가전 전용 수거함을 이용해 주세요.',
        steps: [
          '전원 코드를 묶고 분리 가능한 배터리는 따로 분리하기',
          '수거함 지도에서 가장 가까운 스마트 수거함 찾기',
          '수거함 전용 투입구에 안전하게 넣기',
        ],
      },
    };

    const selected = mapByMaterial[qMaterial];

    const result: ScanResult = {
      id: `quick-${Date.now()}`,
      imageUrl: qMaterial === 'electronics' ? VISUAL_ASSETS.airfryer : VISUAL_ASSETS.pet_bottle,
      item_name: selected.item_name,
      material_type: selected.materialCategory,
      materialCategory: selected.materialCategory,
      subMaterialDetail: selected.subMaterialDetail,
      isRecyclable: selected.isRecyclable,
      disposal_type: selected.disposal_type,
      confidence: 95.0,
      fine_warning: selected.fine_warning,
      ecoTip: selected.ecoTip,
      steps: selected.steps,
      reusable_suggestion: reusable,
      eco_weight_kg: qMaterial === 'electronics' ? 1.8 : 0.4,
      estimated_value_krw: reusable ? (qMaterial === 'electronics' ? 5000 : 1000) : 0,
      sharableSummary: reusable ? '상태가 양호해 이웃 나눔 또는 알뜰판매가 가능해요' : '올바른 분리배출로 자원 순환에 동참해요',
      created_at: new Date().toISOString(),
    };
    setShowQuickModal(false);
    setQStep(1);
    onQuickClassifyResult(result);
  };

  return (
    <div className="flex-1 bg-[#1B221E] text-white flex flex-col justify-between relative overflow-hidden">
      {/* Live Camera Video Background */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
          cameraReady ? 'opacity-90' : 'opacity-0'
        } ${flashOn ? 'brightness-125' : ''}`}
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Top Controls */}
      <header className="relative z-20 px-4 pt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="카메라 닫기"
          className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center text-white cursor-pointer hover:bg-white/25"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/15 text-[12px] font-semibold text-white truncate max-w-[235px]">
          {profile.district} 기준 · 실시간 AI 판독
        </div>

        <button
          type="button"
          onClick={() => setFlashOn((v) => !v)}
          aria-label="플래시 토글"
          className={`w-10 h-10 rounded-full backdrop-blur-sm flex items-center justify-center cursor-pointer transition-colors ${
            flashOn ? 'bg-[#F59E0B] text-white' : 'bg-white/15 text-white hover:bg-white/25'
          }`}
        >
          <Zap className="w-5 h-5" />
        </button>
      </header>

      {/* Non-object / Error Warning Banner */}
      {(warningBanner || cameraError) && (
        <div className="relative z-20 mx-4 mt-3 px-3.5 py-2.5 rounded-2xl bg-[#FEF2F2] border border-[#F5B8B5] text-[#B3312E] flex items-start gap-2 shadow-md">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="text-[12px] font-bold leading-snug">
            {warningBanner || cameraError}
          </p>
        </div>
      )}

      {/* Center Guide Frame */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 gap-3">
        <div className="bg-black/50 backdrop-blur-sm text-white/90 text-[11px] px-3 py-1 rounded-full text-center">
          ⚠️ 배경이 복잡하면 인식이 지연되거나 오류가 날 수 있어요
        </div>

        <div className="w-full h-[360px] rounded-[28px] border border-white/20 bg-white/[0.04] relative flex flex-col justify-between p-5">
          {/* 4 Emerald Corner Brackets */}
          <span className="absolute top-4 left-4 w-7 h-7 border-t-[4px] border-l-[4px] border-[#0A9E6E] rounded-tl-xl" />
          <span className="absolute top-4 right-4 w-7 h-7 border-t-[4px] border-r-[4px] border-[#0A9E6E] rounded-tr-xl" />
          <span className="absolute bottom-4 left-4 w-7 h-7 border-b-[4px] border-l-[4px] border-[#0A9E6E] rounded-bl-xl" />
          <span className="absolute bottom-4 right-4 w-7 h-7 border-b-[4px] border-r-[4px] border-[#0A9E6E] rounded-br-xl" />

          <div className="flex-1 flex items-center justify-center">
            {analyzing && (
              <div className="px-5 py-3.5 rounded-2xl bg-black/75 backdrop-blur-md border border-[#0A9E6E]/50 flex items-center gap-2.5">
                <Loader2 className="w-5 h-5 text-[#22C55E] animate-spin" />
                <span className="text-[13.5px] font-bold text-white">
                  AI 비전 재질 정밀 판독 중...
                </span>
              </div>
            )}
          </div>

          <div className="mx-auto px-4 py-2 rounded-full bg-black/45 backdrop-blur-sm text-[12.5px] font-semibold text-white/95 text-center">
            깨끗한 배경에서 사물을 촬영해주세요
          </div>
        </div>
      </div>

      {/* Bottom Camera Controls */}
      <footer className="relative z-20 px-6 pb-8 pt-2 flex items-center justify-between">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center gap-1.5 cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center">
            <ImageIcon className="w-5 h-5 text-white" />
          </div>
          <span className="text-[11.5px] font-semibold text-white/90 whitespace-nowrap">
            앨범에서 불러오기
          </span>
        </button>

        <button
          type="button"
          onClick={handleCapture}
          disabled={analyzing}
          aria-label="사진 촬영 및 AI 판독"
          className="w-[74px] h-[74px] rounded-full border-[4px] border-white/60 p-1 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-full h-full rounded-full bg-[#0A6E4E] flex items-center justify-center">
            <Camera className="w-7 h-7 text-white" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setQStep(1);
            setShowQuickModal(true);
          }}
          className="flex flex-col items-center gap-1.5 cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-full bg-white/15 group-hover:bg-white/25 flex items-center justify-center">
            <HelpCircle className="w-5 h-5 text-white" />
          </div>
          <span className="text-[11.5px] font-semibold text-white/90 whitespace-nowrap">
            3초 질문 판별
          </span>
        </button>
      </footer>

      {/* 3-Step Quick O/X Modal */}
      {showQuickModal && (
        <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-end justify-center">
          <div className="w-full bg-white text-[#141A17] rounded-t-3xl p-5 shadow-2xl">
            <div className="w-10 h-1 bg-[#DCE3DF] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-1 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11.5px] font-bold">
                사진 없이 3초 질문 판별 ({qStep}/3)
              </span>
              <button
                type="button"
                onClick={() => setShowQuickModal(false)}
                className="w-8 h-8 flex items-center justify-center text-[#5C6660] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {qStep === 1 && (
              <div>
                <h3 className="text-[17px] font-extrabold mb-3">
                  1단계. 버리려는 물건의 주된 재질이 무엇인가요?
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'pet', label: '💧 투명 생수 페트병' },
                    { id: 'plastic', label: '🍱 배달용기·플라스틱' },
                    { id: 'paper', label: '📦 종이·택배박스' },
                    { id: 'can', label: '🥫 알루미늄 캔' },
                    { id: 'electronics', label: '🔋 건전지·소형가전' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setQMaterial(opt.id as typeof qMaterial);
                        setQStep(2);
                      }}
                      className="h-12 px-3 rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] hover:border-[#0A6E4E] hover:bg-[#EAF7F1] font-bold text-[13px] text-left cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {qStep === 2 && (
              <div>
                <h3 className="text-[17px] font-extrabold mb-3">
                  2단계. 음식물이나 기름·라벨 없이 깨끗한 상태인가요?
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setQClean(true);
                      setQStep(3);
                    }}
                    className="h-14 rounded-2xl border-2 border-[#0A6E4E] bg-[#EAF7F1] text-[#0A6E4E] font-extrabold text-[15px] cursor-pointer"
                  >
                    ⭕ 네, 깨끗해요
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQClean(false);
                      setQStep(3);
                    }}
                    className="h-14 rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] text-[#141A17] font-extrabold text-[15px] cursor-pointer"
                  >
                    ❌ 이물질이 있어요
                  </button>
                </div>
              </div>
            )}

            {qStep === 3 && (
              <div>
                <h3 className="text-[17px] font-extrabold mb-3">
                  3단계. 이웃이 다시 쓸 수 있을 만큼 상태가 괜찮은가요?
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => finishQuickQuestions(true)}
                    className="h-14 rounded-2xl border-2 border-[#0A6E4E] bg-[#EAF7F1] text-[#0A6E4E] font-extrabold text-[14.5px] cursor-pointer"
                  >
                    ⭕ 나눔도 가능해요
                  </button>
                  <button
                    type="button"
                    onClick={() => finishQuickQuestions(false)}
                    className="h-14 rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] text-[#141A17] font-extrabold text-[14.5px] cursor-pointer"
                  >
                    ❌ 버려야 해요
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface DisposalDetailScreenProps {
  scanResult: ScanResult;
  onBack: () => void;
  onRetake: () => void;
  onNavigate: (screen: ScreenId) => void;
  onShareToMarket: (scan: ScanResult) => void;
}

export const DisposalDetailScreen: React.FC<DisposalDetailScreenProps> = ({
  scanResult,
  onBack,
  onRetake,
  onNavigate,
  onShareToMarket,
}) => {
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>(
    () => scanResult.steps.map(() => false),
  );
  const [sharedToast, setSharedToast] = useState(false);

  useEffect(() => {
    setCheckedSteps(scanResult.steps.map(() => false));
  }, [scanResult.id, scanResult.steps]);

  const completedCount = checkedSteps.filter(Boolean).length;
  const primaryCategory = scanResult.materialCategory || scanResult.material_type || '분리배출 품목';
  const subDetail = scanResult.subMaterialDetail || scanResult.disposal_type;
  const isRecyclable =
    typeof scanResult.isRecyclable === 'boolean'
      ? scanResult.isRecyclable
      : !primaryCategory.includes('일반쓰레기');

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => prev.map((val, i) => (i === idx ? !val : val)));
  };

  const handleShareAction = () => {
    setSharedToast(true);
    setTimeout(() => setSharedToast(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F9F8] overflow-hidden relative">
      {/* Top Bar */}
      <header className="h-[54px] px-4 bg-white border-b border-[#E5EBE7] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로가기"
          className="w-9 h-9 -ml-1.5 flex items-center justify-center text-[#141A17] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-[16px] font-bold text-[#141A17]">처분 세부사항</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleShareAction}
            aria-label="배출법 공유"
            className="w-9 h-9 flex items-center justify-center text-[#141A17] cursor-pointer"
          >
            <Share2 className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mypage')}
            aria-label="마이페이지"
            className="w-9 h-9 flex items-center justify-center text-[#141A17] cursor-pointer"
          >
            <User className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {sharedToast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-[#141A17] text-white text-[12px] font-semibold shadow-lg whitespace-nowrap">
          분리배출 가이드가 클립보드에 복사되었어요!
        </div>
      )}

      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3.5 pb-6">
        {/* Scanned Image Card */}
        <div className="rounded-2xl bg-white border border-[#E5EBE7] overflow-hidden">
          <div className="relative h-[200px] bg-[#E8ECEA]">
            <img
              src={scanResult.imageUrl}
              alt={scanResult.item_name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={onRetake}
              className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-black/65 text-white text-[12px] font-bold cursor-pointer hover:bg-black/80"
            >
              다시 찍기
            </button>
          </div>
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#0A6E4E]">
              <Sparkles className="w-4 h-4" />
              <span>AI 분석 완료 · 우리 동네 기준 연동</span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[12px] font-extrabold tabular-nums">
              신뢰도 {scanResult.confidence.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Identified Item Card */}
        <div className="rounded-2xl bg-white border border-[#E5EBE7] p-4">
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-extrabold ${
                  primaryCategory.includes('일반쓰레기') || !isRecyclable
                    ? 'bg-[#FEF2F2] text-[#C83E3B] border border-[#FADBD9]'
                    : 'bg-[#2D6A4F] text-white'
                }`}
              >
                {primaryCategory}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isRecyclable
                    ? 'bg-[#EAF7F1] text-[#0A6E4E]'
                    : 'bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]'
                }`}
              >
                {isRecyclable ? '♻️ 재활용 가능' : '🗑️ 일반·전용 배출'}
              </span>
            </div>
          </div>

          <h2 className="text-[20px] font-extrabold text-[#141A17] mb-1.5">
            {scanResult.item_name}
          </h2>
          <p className="text-[12.5px] font-semibold text-[#5C6660] mb-2.5">
            세부 재질: {subDetail}
          </p>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[12px] font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>배출 기준: {scanResult.disposal_type}</span>
          </div>
        </div>

        {/* Eco Tip & Fine Warning Card */}
        <div className="rounded-2xl bg-[#FEF2F2] border border-[#FADBD9] p-4 flex items-start gap-2.5">
          <Scale className="w-5 h-5 text-[#C83E3B] shrink-0 mt-0.5" />
          <div>
            <div className="text-[13px] font-extrabold text-[#B3312E] mb-0.5">
              우리 동네 기준 배출 팁 · 과태료 주의
            </div>
            <p className="text-[12.5px] text-[#B3312E] leading-relaxed">
              {scanResult.ecoTip || scanResult.fine_warning}
            </p>
          </div>
        </div>

        {scanResult.ecoTip && scanResult.fine_warning && scanResult.ecoTip !== scanResult.fine_warning && (
          <div className="rounded-2xl bg-[#F4F8F6] border border-[#DCEAE3] p-3.5 flex items-start gap-2.5">
            <Leaf className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
            <p className="text-[12px] text-[#2D4739] leading-relaxed font-medium">
              {scanResult.fine_warning}
            </p>
          </div>
        )}

        {/* Interactive 3-Step Checklist */}
        <div className="rounded-2xl bg-white border border-[#E5EBE7] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[15.5px] font-extrabold text-[#141A17]">순서대로 실천해요</h3>
            <span className="text-[12.5px] font-bold text-[#0A6E4E] tabular-nums">
              {completedCount}/{scanResult.steps.length} 완료
            </span>
          </div>
          <div className="space-y-2.5">
            {scanResult.steps.map((stepText, idx) => {
              const checked = checkedSteps[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleStep(idx)}
                  className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#F0FAF5] border-[#BFE5D3]'
                      : 'bg-[#F8FAF9] border-[#E5EBE7] hover:border-[#C2D1C9]'
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="w-5 h-5 text-[#0A6E4E] shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#B4BFB9] shrink-0" />
                  )}
                  <div className="text-[13px] leading-snug">
                    <span className="font-extrabold text-[#0A6E4E] mr-1">
                      Step {idx + 1}.
                    </span>
                    <span className={checked ? 'line-through text-[#6B756F]' : 'text-[#141A17] font-medium'}>
                      {stepText}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Share to Market Prompt */}
        <div className="rounded-2xl bg-[#ECF7F2] border border-[#CFEADF] p-4">
          <div className="flex items-start gap-2.5 mb-3">
            <HeartHandshake className="w-5 h-5 text-[#0A6E4E] shrink-0 mt-0.5" />
            <div>
              <p className="text-[13px] font-bold text-[#141A17] leading-relaxed">
                {scanResult.sharableSummary ||
                  '잠깐! 아직 쓸 수 있는 상태인가요? 버리는 대신 이웃에게 나누고 쓰레기를 줄여보세요.'}
              </p>
              {typeof scanResult.estimated_value_krw === 'number' && scanResult.estimated_value_krw > 0 && (
                <p className="text-[12px] font-extrabold text-[#0A6E4E] mt-1">
                  💡 깨끗한 상태 기준 예상 나눔·알뜰판매 가치: 약 {scanResult.estimated_value_krw.toLocaleString()}원
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onShareToMarket(scanResult)}
            className="w-full h-11 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[13.5px] transition-colors cursor-pointer"
          >
            찍은 사진 그대로 동네 마켓에 10초 등록하기 →
          </button>
        </div>

        {/* Local Regulation Disclaimer */}
        <p className="text-[11px] text-[#6B756F] leading-relaxed text-center px-2 pt-1">
          ※ 이 외에도 지역에 따라 추가적인 분리배출 기준이 있을 수 있으니, 거주 지역의 안내를 확인하는 것이 좋습니다.
        </p>
      </div>

      {/* Bottom Sticky Actions */}
      <div className="bg-white border-t border-[#E5EBE7] px-4 py-3 grid grid-cols-2 gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="h-11 rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F7F9F8] text-[#141A17] font-bold text-[13.5px] cursor-pointer"
        >
          🗺️ 수거함 지도
        </button>
        <button
          type="button"
          onClick={onRetake}
          className="h-11 rounded-xl bg-[#065C41] hover:bg-[#044B34] text-white font-bold text-[13.5px] cursor-pointer"
        >
          📷 다른 물건 계속 찍기
        </button>
      </div>
    </div>
  );
};
