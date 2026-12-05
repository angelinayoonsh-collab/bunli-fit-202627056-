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
  Leaf,
  Minus,
  Plus,
  ZoomIn,
  ExternalLink,
  Search,
} from 'lucide-react';
import { MaterialCategory, ScanResult, ScreenId, UserProfile } from '../types';
import { VISUAL_ASSETS } from '../data/mockVisuals';
import { compressSourceToJpeg256 } from '../utils/imageVision';

export interface ImageAnalysisPayload {
  dataUrl: string;
  base64Data: string;
  mimeType: string;
  fileName?: string;
}

interface AnalysisProgressOverlayProps {
  previewUrl: string;
  startedAt: number;
  onCancel: () => void;
}

export const AnalysisProgressOverlay: React.FC<AnalysisProgressOverlayProps> = ({
  previewUrl,
  startedAt,
  onCancel,
}) => {
  const [elapsedMs, setElapsedMs] = useState<number>(() => Math.max(0, Date.now() - startedAt));

  useEffect(() => {
    setElapsedMs(Math.max(0, Date.now() - startedAt));
    const timer = setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - startedAt));
    }, 60);
    return () => clearInterval(timer);
  }, [startedAt]);

  // Smoothly progress 0% -> 40% -> 80% -> 95%
  const progressPercent = (() => {
    if (elapsedMs <= 550) {
      return Math.round((elapsedMs / 550) * 40);
    }
    if (elapsedMs <= 1600) {
      return Math.round(40 + ((elapsedMs - 550) / 1050) * 40);
    }
    if (elapsedMs <= 4200) {
      return Math.round(80 + ((elapsedMs - 1600) / 2600) * 15);
    }
    return 95;
  })();

  const statusMessage =
    elapsedMs < 1500
      ? '🔍 AI가 사진 속 물건의 정체를 파악하고 있어요...'
      : elapsedMs < 3500
        ? '♻️ 사물의 재질과 우리 동네 분리배출 기준을 매칭 중이에요!'
        : '✨ 거의 다 됐어요! 정확한 버리는 방법을 정리하고 있으니 잠시만 기다려 주세요.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI 실시간 사물 판독 진행 중"
      className="absolute inset-0 z-[9995] bg-black/75 backdrop-blur-md flex flex-col items-center justify-center px-6 py-8 text-white pointer-events-auto select-none"
    >
      {/* Thumbnail with animated emerald laser scan line & spinner */}
      <div className="relative w-52 h-52 rounded-[26px] overflow-hidden border-2 border-[#40916C]/80 shadow-2xl bg-[#101814] mb-6">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="판독 중인 촬영 사진"
            className="w-full h-full object-cover opacity-90"
          />
        ) : (
          <div className="w-full h-full bg-[#192820]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/35 pointer-events-none" />

        {/* Sweeping Emerald Laser Scan Line */}
        <div className="animate-scan-laser absolute left-0 right-0 pointer-events-none">
          <div className="h-[3px] w-full bg-gradient-to-r from-transparent via-[#34D399] to-transparent shadow-[0_0_16px_4px_rgba(52,211,153,0.75)]" />
          <div className="h-6 -mt-3 w-full bg-gradient-to-b from-[#2D6A4F]/0 via-[#40916C]/35 to-[#2D6A4F]/0" />
        </div>

        {/* Center Spinner Badge */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm border border-[#40916C]/70 flex items-center justify-center shadow-lg">
            <Loader2 className="w-6 h-6 text-[#34D399] animate-spin" />
          </div>
        </div>

        {/* Corner Brackets */}
        <span className="absolute top-2.5 left-2.5 w-4 h-4 border-t-[3px] border-l-[3px] border-[#34D399] rounded-tl-md" />
        <span className="absolute top-2.5 right-2.5 w-4 h-4 border-t-[3px] border-r-[3px] border-[#34D399] rounded-tr-md" />
        <span className="absolute bottom-2.5 left-2.5 w-4 h-4 border-b-[3px] border-l-[3px] border-[#34D399] rounded-bl-md" />
        <span className="absolute bottom-2.5 right-2.5 w-4 h-4 border-b-[3px] border-r-[3px] border-[#34D399] rounded-br-md" />
      </div>

      {/* Live Progress Bar & Percentage */}
      <div className="w-full max-w-[290px] mb-4">
        <div className="flex items-center justify-between text-[12px] font-bold mb-1.5 px-0.5">
          <span className="text-[#A7F3D0] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
            실시간 AI 비전 분석
          </span>
          <span className="text-white tabular-nums font-extrabold">{progressPercent}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden p-[1px]">
          <svg
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            className="w-full h-full rounded-full block"
          >
            <defs>
              <linearGradient id="ecoProgressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2D6A4F" />
                <stop offset="60%" stopColor="#40916C" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
            </defs>
            <rect
              x="0"
              y="0"
              width={progressPercent}
              height="6"
              rx="3"
              fill="url(#ecoProgressGrad)"
            />
          </svg>
        </div>
      </div>

      {/* Elapsed-time Dynamic Reassurance Message */}
      <p className="text-[14.5px] font-extrabold text-white text-center leading-snug max-w-[300px] min-h-[44px] flex items-center justify-center mb-2">
        {statusMessage}
      </p>

      <p className="text-[12px] text-white/70 text-center mb-6">
        페이지를 벗어나지 마세요. 곧 판독 결과가 표시됩니다.
      </p>

      <button
        type="button"
        onClick={onCancel}
        className="px-5 py-2.5 rounded-full bg-white/12 hover:bg-white/22 active:scale-95 border border-white/25 text-white/95 text-[13px] font-bold transition-all cursor-pointer"
      >
        분석 취소하기
      </button>
    </div>
  );
};

interface HumanSubjectBlockedModalProps {
  previewUrl?: string;
  humanReason?: string;
  onRetake: () => void;
  onClose?: () => void;
}

const HUMAN_EXTERNAL_LINKS = [
  {
    label: '✨ Gemini(제미나이)에게 물어보기',
    url: 'https://gemini.google.com/app',
    className:
      'border-[#C7D2FE] bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#3730A3]',
  },
  {
    label: '🤖 ChatGPT에게 물어보기',
    url: 'https://chatgpt.com/',
    className:
      'border-[#DCE3DF] bg-[#F7F9F8] hover:bg-[#ECF1EE] text-[#141A17]',
  },
  {
    label: '🔍 Google 렌즈 · 이미지 검색으로 이동',
    url: 'https://lens.google.com/',
    className:
      'border-[#DBEAFE] bg-[#EFF6FF] hover:bg-[#E0EEFF] text-[#1D4ED8]',
  },
  {
    label: '🟢 네이버 스마트렌즈 · 검색으로 이동',
    url: 'https://m.search.naver.com/search.naver?query=%EB%84%A4%EC%9D%B4%EB%B2%84+%EC%8A%A4%EB%A7%88%ED%8A%B8%EB%A0%8C%EC%A6%88',
    className:
      'border-[#CBEBD8] bg-[#F1FBF5] hover:bg-[#E4F7EC] text-[#047857]',
  },
] as const;

export const HumanSubjectBlockedModal: React.FC<HumanSubjectBlockedModalProps> = ({
  previewUrl,
  humanReason,
  onRetake,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="human-blocked-title"
      className="absolute inset-0 z-[9995] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[344px] max-h-[92%] overflow-y-auto no-scrollbar rounded-3xl bg-white p-5 shadow-2xl border border-[#E5EBE7] space-y-3.5 relative">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="안내 닫기"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#F2F5F3] hover:bg-[#E5EBE7] text-[#5C6660] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex flex-col items-center text-center pt-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[12px] font-extrabold mb-2.5">
            🚫 인물 인식 제한
          </span>

          {previewUrl && (
            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#E5EBE7] mb-2.5 shadow-xs bg-[#F7F9F8]">
              <img
                src={previewUrl}
                alt="촬영된 이미지 미리보기"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <h3
            id="human-blocked-title"
            className="text-[18px] font-extrabold text-[#141A17] leading-snug mb-1.5"
          >
            실제 인물은 분석할 수 없어요
          </h3>
          <p className="text-[12.5px] text-[#4B5563] leading-relaxed break-keep">
            분리핏은 사물의 재질과 분리배출 방법만 안내하는 앱이라 실제 사람(얼굴) 사진은 분석할 수 없어요. 인물 정보나 다른 질문이 필요하시다면 아래 외부 AI 또는 이미지 검색 서비스를 이용해 직접 물어보세요!
          </p>
          {humanReason && (
            <p className="mt-1.5 text-[11px] font-semibold text-[#6B756F]">
              감지 사유: {humanReason}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-0.5">
          {HUMAN_EXTERNAL_LINKS.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl border font-bold text-[12.5px] flex items-center justify-between gap-2 transition-colors ${item.className}`}
            >
              <span className="truncate">{item.label}</span>
              <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
            </a>
          ))}
        </div>

        <button
          type="button"
          onClick={onRetake}
          className="w-full h-11 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-extrabold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Camera className="w-4 h-4" />
          <span>다른 사물 다시 촬영하기</span>
        </button>
      </div>
    </div>
  );
};

interface VisionFallbackSearchModalProps {
  previewUrl: string;
  district: string;
  failureHint?: string;
  onSubmitManualItem: (itemName: string, previewUrl: string) => void;
  onRetake: () => void;
  onClose: () => void;
}

const FALLBACK_QUICK_CHIPS = [
  '투명 생수 페트병',
  '플라스틱 배달용기',
  '택배 종이박스',
  '보조배터리·소형가전',
  '알루미늄 캔',
  '유리병',
] as const;

export const VisionFallbackSearchModal: React.FC<VisionFallbackSearchModalProps> = ({
  previewUrl,
  district,
  failureHint,
  onSubmitManualItem,
  onRetake,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const trimmedQuery = query.trim();

  const naverUrl = trimmedQuery
    ? `https://search.naver.com/search.naver?query=${encodeURIComponent(`${trimmedQuery} 분리배출 버리는 법`)}`
    : 'https://m.search.naver.com/search.naver?query=%EB%84%A4%EC%9D%B4%EB%B2%84+%EC%8A%A4%EB%A7%88%ED%8A%B8%EB%A0%8C%EC%A6%88';

  const googleLensUrl = trimmedQuery
    ? `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${trimmedQuery} 분리수거`)}`
    : 'https://lens.google.com/';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedQuery) return;
    onSubmitManualItem(trimmedQuery, previewUrl);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vision-fallback-title"
      className="absolute inset-0 z-[9995] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[348px] max-h-[92%] overflow-y-auto no-scrollbar rounded-3xl bg-white p-5 shadow-2xl border border-[#E5EBE7] space-y-3.5 relative text-[#141A17]">
        <button
          type="button"
          onClick={onClose}
          aria-label="검색 창 닫기"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#F2F5F3] hover:bg-[#E5EBE7] text-[#5C6660] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center pt-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF7F1] border border-[#CBEBD8] text-[#0A6E4E] text-[11.5px] font-extrabold mb-2.5">
            <Search className="w-3.5 h-3.5" />
            직접 입력 · 외부 렌즈 찾기
          </span>

          {previewUrl && (
            <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#DCE3DF] mb-2.5 shadow-xs bg-[#F7F9F8]">
              <img
                src={previewUrl}
                alt="촬영한 사물 미리보기"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <h3
            id="vision-fallback-title"
            className="text-[17.5px] font-extrabold text-[#141A17] leading-snug mb-1"
          >
            물건 이름을 직접 알려주세요
          </h3>
          <p className="text-[12px] text-[#5C6660] leading-relaxed break-keep">
            {failureHint
              ? `${failureHint} · `
              : '사진 자동 인식이 잠시 지연되고 있어요. '}
            이름을 입력하시면{' '}
            <strong className="text-[#0A6E4E]">{district}</strong> 기준 분리배출 방법을 바로 찾아드릴게요.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="예: 투명 페트병, 택배박스, 보조배터리"
              className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-[#DCE3DF] bg-[#F7F9F8] focus:bg-white focus:border-[#0A6E4E] focus:outline-none text-[13px] font-semibold text-[#141A17] placeholder:text-[#8E9892]"
            />
            <button
              type="submit"
              disabled={!trimmedQuery}
              className="h-11 px-4 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] disabled:bg-[#B4C4BC] text-white font-extrabold text-[13px] shrink-0 cursor-pointer transition-colors"
            >
              찾기
            </button>
          </div>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {FALLBACK_QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onSubmitManualItem(chip, previewUrl)}
              className="px-2.5 py-1.5 rounded-xl bg-[#F4F7F5] hover:bg-[#EAF7F1] border border-[#DCE3DF] hover:border-[#0A6E4E] text-[11.5px] font-bold text-[#2D3832] hover:text-[#0A6E4E] cursor-pointer transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="pt-1 border-t border-[#EDF1EE] space-y-2">
          <p className="text-[11px] font-bold text-[#6B756F]">
            외부 이미지·포털 검색으로 바로 확인하기
          </p>
          <a
            href={naverUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#CBEBD8] bg-[#F1FBF5] hover:bg-[#E4F7EC] text-[#047857] font-bold text-[12.5px] flex items-center justify-between gap-2 transition-colors"
          >
            <span className="truncate">
              🟢 {trimmedQuery ? `네이버에서 '${trimmedQuery}' 검색` : '네이버 스마트렌즈 · 검색 열기'}
            </span>
            <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
          </a>
          <a
            href={googleLensUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] hover:bg-[#E0EEFF] text-[#1D4ED8] font-bold text-[12.5px] flex items-center justify-between gap-2 transition-colors"
          >
            <span className="truncate">
              🔍 {trimmedQuery ? `구글에서 '${trimmedQuery}' 찾기` : '구글 렌즈 · 이미지 검색 열기'}
            </span>
            <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
          </a>
        </div>

        <button
          type="button"
          onClick={onRetake}
          className="w-full h-10 rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F7F9F8] text-[#3E4943] font-bold text-[12.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Camera className="w-4 h-4" />
          <span>다른 사진 다시 촬영하기</span>
        </button>
      </div>
    </div>
  );
};

type QuickMaterialKey =
  | 'pet'
  | 'plastic'
  | 'paper'
  | 'can'
  | 'glass'
  | 'vinyl'
  | 'furniture'
  | 'general';

interface LiveCameraScreenProps {
  profile: UserProfile;
  isAnalyzing?: boolean;
  visionError?: string | null;
  onClearVisionError?: () => void;
  onClose: () => void;
  onAnalyzeImage: (input: File | string | ImageAnalysisPayload) => Promise<void>;
  onQuickClassifyResult: (result: ScanResult) => void;
}

const ZOOM_PRESETS = [1.0, 1.5, 2.0, 3.0] as const;

export const LiveCameraScreen: React.FC<LiveCameraScreenProps> = ({
  profile,
  isAnalyzing = false,
  visionError,
  onClearVisionError,
  onClose,
  onAnalyzeImage,
  onQuickClassifyResult,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const videoTrackRef = useRef<MediaStreamTrack | null>(null);
  const hwZoomRangeRef = useRef<{ min: number; max: number } | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [isVirtualPreview, setIsVirtualPreview] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [appliedHwZoom, setAppliedHwZoom] = useState<number>(1.0);

  // 3-step quick O/X modal state
  const [qStep, setQStep] = useState<1 | 2 | 3>(1);
  const [qMaterial, setQMaterial] = useState<QuickMaterialKey>('pet');
  const [qClean, setQClean] = useState<boolean>(true);
  const [, setQReusable] = useState<boolean>(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    async function initCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (active) setIsVirtualPreview(true);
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
        const track = stream.getVideoTracks()[0] || null;
        videoTrackRef.current = track;
        if (track && typeof track.getCapabilities === 'function') {
          try {
            const caps = track.getCapabilities() as MediaTrackCapabilities & {
              zoom?: { min?: number; max?: number };
            };
            if (
              caps?.zoom &&
              typeof caps.zoom.min === 'number' &&
              typeof caps.zoom.max === 'number' &&
              caps.zoom.max > caps.zoom.min
            ) {
              hwZoomRangeRef.current = { min: caps.zoom.min, max: caps.zoom.max };
            }
          } catch {
            hwZoomRangeRef.current = null;
          }
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
          setIsVirtualPreview(false);
        }
      } catch {
        if (active) {
          setCameraReady(false);
          setIsVirtualPreview(true);
        }
      }
    }

    initCamera();

    return () => {
      active = false;
      videoTrackRef.current = null;
      hwZoomRangeRef.current = null;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleZoomChange = (nextZoom: number) => {
    const clamped = Number(Math.min(3.0, Math.max(1.0, nextZoom)).toFixed(1));
    setZoomLevel(clamped);

    const track = videoTrackRef.current;
    const hwRange = hwZoomRangeRef.current;
    if (track && hwRange && typeof track.applyConstraints === 'function') {
      const targetHw = Math.min(hwRange.max, Math.max(hwRange.min, clamped));
      track
        .applyConstraints({
          advanced: [{ zoom: targetHw } as MediaTrackConstraintSet & { zoom: number }],
        })
        .then(() => {
          setAppliedHwZoom(targetHw);
        })
        .catch(() => {
          setAppliedHwZoom(1.0);
        });
    } else {
      setAppliedHwZoom(1.0);
    }
  };

  const cssZoomScale = Math.max(1, zoomLevel / Math.max(1, appliedHwZoom));

  const runImmediateAnalysis = async (input: File | string | ImageAnalysisPayload) => {
    if (analyzing || isAnalyzing) return;
    onClearVisionError?.();
    setAnalyzing(true);
    try {
      await onAnalyzeImage(input);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCapture = async () => {
    if (analyzing || isAnalyzing) return;
    const video = videoRef.current;
    if (
      cameraReady &&
      video &&
      video.readyState >= 2 &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      try {
        const compressed = compressSourceToJpeg256(
          video,
          video.videoWidth,
          video.videoHeight,
          'camera_capture.jpg',
          cssZoomScale,
        );
        await runImmediateAnalysis(compressed);
        return;
      } catch {
        // Fall through to native camera chooser when canvas frame extraction fails
      }
    }

    // Stream inactive / permission denied on mobile & tablet -> trigger native camera/album chooser synchronously
    if (nativeCameraInputRef.current) {
      nativeCameraInputRef.current.click();
    } else if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || analyzing || isAnalyzing) return;
    await runImmediateAnalysis(file);
  };

  const finishQuickQuestions = (reusable: boolean) => {
    setQReusable(reusable);
    const mapByMaterial: Record<
      QuickMaterialKey,
      {
        item_name: string;
        materialCategory: MaterialCategory;
        subMaterialDetail: string;
        isRecyclable: boolean;
        disposal_type: string;
        fine_warning: string;
        ecoTip: string;
        steps: string[];
        ecoWeightKg: number;
        valueKrw: number;
        imageUrl: string;
      }
    > = {
      pet: {
        item_name: qClean ? '투명 생수 페트병' : '오염된 페트병',
        materialCategory: qClean ? '플라스틱류' : '일반쓰레기(종량제봉투)',
        subMaterialDetail: qClean
          ? '투명 페트병 (무색 단일 PET · 전용 수거함)'
          : '세척 불가 오염 용기 (일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean
          ? `${profile.district} 투명 페트병 전용 수거함`
          : `${profile.district} 일반쓰레기 (종량제봉투)`,
        fine_warning: '라벨을 제거하지 않거나 일반 플라스틱과 섞어 배출하면 과태료 10만 원 대상이 됩니다.',
        ecoTip: '투명 페트병은 일반 플라스틱과 별도 수거해야 고품질 재생 원사로 재활용됩니다.',
        steps: [
          '내용물을 비우고 물로 내부를 깨끗이 헹구기',
          '비닐 라벨과 뚜껑 고리를 떼어 비닐류로 분리하기',
          qClean
            ? '찌그러뜨려 뚜껑을 닫고 투명 페트병 전용 수거함에 배출하기'
            : '세척되지 않는 오염 용기는 종량제 봉투에 버리기',
        ],
        ecoWeightKg: 0.3,
        valueKrw: 0,
        imageUrl: VISUAL_ASSETS.pet_bottle,
      },
      plastic: {
        item_name: qClean ? '플라스틱 배달용기' : '기름 오염 배달용기',
        materialCategory: qClean ? '플라스틱류' : '일반쓰레기(종량제봉투)',
        subMaterialDetail: qClean
          ? '일반 플라스틱 (PP·PE · 일반 플라스틱함)'
          : '기름·양념 오염 용기 (일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean
          ? `${profile.district} 일반 플라스틱류 수거함`
          : `${profile.district} 일반쓰레기 (종량제봉투)`,
        fine_warning: '기름이나 음식물이 묻은 채 재활용함에 넣으면 선별이 거부되며 과태료 10만 원 대상이 됩니다.',
        ecoTip: '투명 페트병 함이 아닌 일반 플라스틱류 수거함에 깨끗이 씻어 배출해 주세요.',
        steps: [
          '주방세제로 기름때와 음식물 이물질을 씻어내기',
          '부착된 스티커나 비닐 덮개를 떼어내기',
          qClean
            ? '일반 플라스틱류 수거함에 깨끗이 배출하기'
            : '지워지지 않는 오염 용기는 종량제 봉투에 버리기',
        ],
        ecoWeightKg: 0.4,
        valueKrw: reusable ? 1000 : 0,
        imageUrl: VISUAL_ASSETS.tumbler,
      },
      paper: {
        item_name: qClean ? '택배 종이박스' : '코팅 종이 · 영수증',
        materialCategory: qClean ? '종이류' : '일반쓰레기(종량제봉투)',
        subMaterialDetail: qClean
          ? '골판지 · 일반 종이류 (테이프·송장 제거)'
          : '코팅지 · 감열지 영수증 (일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean
          ? `${profile.district} 종이류 전용 수거함`
          : `${profile.district} 일반쓰레기 (종량제봉투)`,
        fine_warning: '비닐 코팅지·영수증을 종이에 섞으면 재활용 공정에 차질이 생겨 혼합 배출 대상이 됩니다.',
        ecoTip: '박스 테이프와 송장 스티커를 꼭 떼고 납작하게 접어 배출하면 폐지 재활용률이 높아져요.',
        steps: [
          '송장 스티커와 비닐 테이프를 완전히 떼어내기',
          '물이나 기름에 오염된 부분만 잘라내기',
          qClean ? '박스를 납작하게 펼쳐 종이류에 배출하기' : '코팅지·영수증은 종량제 봉투에 버리기',
        ],
        ecoWeightKg: 0.8,
        valueKrw: reusable ? 1000 : 0,
        imageUrl: VISUAL_ASSETS.bookstand,
      },
      can: {
        item_name: qClean ? '알루미늄 음료 캔 · 고철류' : '이물질 오염 캔',
        materialCategory: qClean ? '금속·캔·유리병류' : '일반쓰레기(종량제봉투)',
        subMaterialDetail: qClean
          ? '알루미늄·철 캔류 (금속 캔 전용 배출)'
          : '오염 금속 용기 (세척 후 배출 권장)',
        isRecyclable: qClean,
        disposal_type: qClean
          ? `${profile.district} 캔류 전용 수거함`
          : `${profile.district} 세척 후 캔류함 / 일반쓰레기`,
        fine_warning: '캔 내부에 담배꽁초 등 이물질을 넣으면 재활용 선별 거부 및 혼합 배출 과태료 대상입니다.',
        ecoTip: '알루미늄 캔은 가볍게 헹궈 압착해 배출하면 새 캔으로 빠르게 재활용됩니다.',
        steps: [
          '내용물을 완전히 비우고 물로 가볍게 헹구기',
          '담배꽁초 등 이물질이 들어가지 않게 확인하기',
          '찌그러뜨려 캔류 전용 수거함에 분리 배출하기',
        ],
        ecoWeightKg: 0.3,
        valueKrw: 0,
        imageUrl: VISUAL_ASSETS.tumbler,
      },
      glass: {
        item_name: qClean ? '음료 · 주류 유리병' : '깨진 유리 · 도자기류',
        materialCategory: qClean ? '금속·캔·유리병류' : '일반쓰레기(종량제봉투)',
        subMaterialDetail: qClean
          ? '유리병류 (음료·소주·소스병 · 전용함)'
          : '깨진 유리·도자기 (불연성 마대 / 일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean
          ? `${profile.district} 유리병 전용 수거함`
          : `${profile.district} 불연성 폐기물 마대 (신문지 포장)`,
        fine_warning: '깨진 유리나 도자기·거울을 재활용함에 섞으면 수거 작업자 안전사고 위험이 큽니다.',
        ecoTip: '소주·맥주병 빈용기 보증금 표시가 있다면 편의점·마트에서 보증금 환급도 가능해요.',
        steps: [
          '병 안의 내용물을 비우고 물로 깨끗이 헹구기',
          '금속·플라스틱 병뚜껑을 분리해 따로 배출하기',
          qClean ? '깨지지 않게 유리병 전용 수거함에 넣기' : '신문지로 두껍게 감싸 종량제·불연성 마대에 버리기',
        ],
        ecoWeightKg: 0.6,
        valueKrw: reusable ? 1000 : 100,
        imageUrl: VISUAL_ASSETS.pet_bottle,
      },
      vinyl: {
        item_name: qClean ? '포장 비닐 · 에어캡(뽁뽁이)' : '음식물 오염 비닐봉지',
        materialCategory: qClean ? '비닐류' : '일반쓰레기(종량제봉투)',
        subMaterialDetail: qClean
          ? '필름형 비닐 포장재 (비닐류 전용함)'
          : '세척 불가 오염 비닐 (일반쓰레기)',
        isRecyclable: qClean,
        disposal_type: qClean
          ? `${profile.district} 비닐류 전용 수거함`
          : `${profile.district} 일반쓰레기 (종량제봉투)`,
        fine_warning: '국물이나 기름이 묻은 비닐을 재활용함에 넣으면 선별 공정 전체가 오염됩니다.',
        ecoTip: '투명 비닐봉투에 마른 과자봉지·에어캡·택배 비닐을 모아 한 번에 묶어 배출하면 편리해요.',
        steps: [
          '봉지 안쪽 부스러기와 물기를 털어내기',
          '택배 비닐에 붙은 종이 송장과 테이프 제거하기',
          qClean ? '바람에 날리지 않게 묶어 비닐류에 배출하기' : '오염이 심한 비닐은 종량제 봉투에 버리기',
        ],
        ecoWeightKg: 0.1,
        valueKrw: 0,
        imageUrl: VISUAL_ASSETS.basket,
      },
      furniture: {
        item_name: '소형가전 · 생활가구 제품',
        materialCategory: reusable ? '가구·대형폐기물' : '소형폐가전',
        subMaterialDetail: '플라스틱·원목 외장 + 내부 전자기판/부속 복합재질',
        isRecyclable: true,
        disposal_type: `${profile.district} 소형가전 전용함 / 대형폐기물 신고`,
        fine_warning: '배터리·소형가전을 종량제 봉투에 버리면 화재 위험 및 과태료 10만 원이 부과됩니다.',
        ecoTip: '정상 작동하거나 쓸 수 있다면 폐기 수수료 없이 동네 순환 마켓에서 무료나눔·알뜰판매해 보세요.',
        steps: [
          '작동 상태와 외관을 확인해 이웃 나눔 가능 여부 점검하기',
          '폐기 시 소형가전·폐건전지는 동네 전용 수거함 위치 확인하기',
          '대형 가구·가전은 지자체 대형폐기물 신고 또는 무상 방문수거 이용하기',
        ],
        ecoWeightKg: 2.5,
        valueKrw: reusable ? 8000 : 0,
        imageUrl: VISUAL_ASSETS.ikea_table,
      },
      general: {
        item_name: '복합재질 · 일반쓰레기',
        materialCategory: '일반쓰레기(종량제봉투)',
        subMaterialDetail: '분리 불가 다중·복합 재질 (재활용 불가)',
        isRecyclable: false,
        disposal_type: `${profile.district} 일반 종량제 봉투`,
        fine_warning: '칫솔·면도기·고무장갑·도자기·영수증 등 복합재질을 재활용함에 넣으면 과태료 대상이 될 수 있어요.',
        ecoTip: '세척이 어렵거나 여러 재질이 섞여 분리되지 않는 물건은 종량제 봉투로 배출해 주세요.',
        steps: [
          '분리할 수 있는 깨끗한 박스·부품만 먼저 따로 빼두기',
          '물기와 음식물 찌꺼기를 최대한 털어내기',
          '규격 종량제 봉투에 담아 지정 시간에 배출하기',
        ],
        ecoWeightKg: 0.3,
        valueKrw: 0,
        imageUrl: VISUAL_ASSETS.basket,
      },
    };

    const selected = mapByMaterial[qMaterial];

    const result: ScanResult = {
      id: `quick-${Date.now()}`,
      imageUrl: selected.imageUrl,
      item_name: selected.item_name,
      step1_identifiedObject: selected.item_name,
      step2_materialComposition: selected.subMaterialDetail,
      step3_disposalCategory: selected.materialCategory,
      material_type: selected.materialCategory,
      materialCategory: selected.materialCategory,
      subMaterialDetail: selected.subMaterialDetail,
      isRecyclable: selected.isRecyclable,
      disposal_type: selected.disposal_type,
      confidence: 100,
      fine_warning: selected.fine_warning,
      ecoTip: selected.ecoTip,
      steps: selected.steps,
      reusable_suggestion: reusable,
      eco_weight_kg: selected.ecoWeightKg,
      estimated_value_krw: selected.valueKrw,
      sharableSummary: reusable
        ? '상태가 양호해 이웃 나눔 또는 알뜰판매로 가치를 나눌 수 있어요'
        : '올바른 분리배출로 우리 동네 자원 순환에 동참해요',
      created_at: new Date().toISOString(),
    };
    setShowQuickModal(false);
    setQStep(1);
    onQuickClassifyResult(result);
  };

  return (
    <div className="flex-1 bg-[#1B221E] text-white flex flex-col justify-between relative overflow-hidden">
      {/* Live Camera Video Background (zoomed smoothly with cssZoomScale) */}
      <video
        ref={videoRef}
        playsInline
        muted
        style={{
          transform: `scale(${cssZoomScale})`,
          transformOrigin: 'center center',
        }}
        className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-all duration-150 ${
          cameraReady ? 'opacity-90' : 'opacity-0'
        } ${flashOn ? 'brightness-125' : ''}`}
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Top Controls */}
      <header className="relative z-30 px-4 pt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={analyzing || isAnalyzing}
          onClick={onClose}
          aria-label="카메라 닫기"
          className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center text-white cursor-pointer hover:bg-white/25 disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/15 text-[12px] font-semibold text-white truncate max-w-[235px]">
          {profile.district} 기준 · 실시간 AI 판독
        </div>

        <button
          type="button"
          disabled={analyzing || isAnalyzing}
          onClick={() => setFlashOn((v) => !v)}
          aria-label="플래시 토글"
          className={`w-10 h-10 rounded-full backdrop-blur-sm flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 ${
            flashOn ? 'bg-[#F59E0B] text-white' : 'bg-white/15 text-white hover:bg-white/25'
          }`}
        >
          <Zap className="w-5 h-5" />
        </button>
      </header>

      {/* Calm Virtual Viewfinder Preview Note (no red error alert!) */}
      {isVirtualPreview && !cameraReady && (
        <div className="relative z-20 mx-4 mt-3 px-3.5 py-2 rounded-2xl bg-white/12 backdrop-blur-sm border border-white/15 text-white/95 flex items-center justify-center gap-2 pointer-events-none">
          <Sparkles className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
          <p className="text-[11.5px] font-semibold leading-snug text-center">
            셔터로 카메라 촬영하거나 앨범에서 사진을 불러와 바로 AI 판독을 시작하세요
          </p>
        </div>
      )}

      {/* Center Guide Frame (pointer-events-none so bottom controls are never intercepted) */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 gap-3 pointer-events-none">
        <div className="bg-black/45 backdrop-blur-sm text-white/90 text-[11px] px-3 py-1 rounded-full text-center">
          사물을 프레임 중앙에 맞춰 촬영하거나 앨범에서 선택해 주세요
        </div>

        <div className="w-full h-[360px] rounded-[28px] border border-white/20 bg-white/[0.04] relative flex flex-col justify-between p-5 pointer-events-none">
          {/* 4 Emerald Corner Brackets */}
          <span className="absolute top-4 left-4 w-7 h-7 border-t-[4px] border-l-[4px] border-[#0A9E6E] rounded-tl-xl" />
          <span className="absolute top-4 right-4 w-7 h-7 border-t-[4px] border-r-[4px] border-[#0A9E6E] rounded-tr-xl" />
          <span className="absolute bottom-4 left-4 w-7 h-7 border-b-[4px] border-l-[4px] border-[#0A9E6E] rounded-bl-xl" />
          <span className="absolute bottom-4 right-4 w-7 h-7 border-b-[4px] border-r-[4px] border-[#0A9E6E] rounded-br-xl" />

          <div className="flex-1 flex items-center justify-center">
            {analyzing ? (
              <div className="px-5 py-3.5 rounded-2xl bg-black/75 backdrop-blur-md border border-[#0A9E6E]/50 flex items-center gap-2.5">
                <Loader2 className="w-5 h-5 text-[#22C55E] animate-spin" />
                <span className="text-[13.5px] font-bold text-white">
                  AI 비전 재질 정밀 판독 중...
                </span>
              </div>
            ) : isVirtualPreview && !cameraReady ? (
              <div className="flex flex-col items-center text-center gap-2.5 px-4 pointer-events-auto">
                <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <Camera className="w-7 h-7 text-[#34D399]" />
                </div>
                <p className="text-[13px] font-bold text-white/90">
                  아래 셔터나 앨범 버튼을 눌러 사진을 선택하세요
                </p>
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-full bg-[#0A6E4E] hover:bg-[#085C41] text-white text-[12.5px] font-bold cursor-pointer transition-colors"
                  >
                    앨범에서 사진 선택
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Zoom Level Control Bar right above guide message */}
          <div className="pointer-events-auto mb-2.5 flex flex-col items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15">
              {ZOOM_PRESETS.map((preset) => {
                const isSelected = Math.abs(zoomLevel - preset) < 0.05;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleZoomChange(preset)}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-extrabold tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0A6E4E] text-white shadow-xs'
                        : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {preset.toFixed(1)}x
                  </button>
                );
              })}
            </div>

            <div className="w-full max-w-[260px] px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-sm border border-white/10 flex items-center gap-2">
              <button
                type="button"
                aria-label="축소"
                onClick={() => handleZoomChange(zoomLevel - 0.1)}
                className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoomLevel}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                aria-label="카메라 확대 배율 조절"
                className="flex-1 h-1.5 accent-[#10B981] cursor-pointer"
              />
              <button
                type="button"
                aria-label="확대"
                onClick={() => handleZoomChange(zoomLevel + 0.1)}
                className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#34D399] tabular-nums shrink-0 min-w-[34px] justify-end">
                <ZoomIn className="w-3 h-3" />
                {zoomLevel.toFixed(1)}x
              </span>
            </div>
          </div>

          <div className="mx-auto px-4 py-2 rounded-full bg-black/45 backdrop-blur-sm text-[12.5px] font-semibold text-white/95 text-center">
            깨끗한 배경에서 사물을 촬영해주세요
          </div>
        </div>
      </div>

      {/* Bottom Camera Controls (z-50 pointer-events-auto + sr-only inputs for mobile Safari/Chrome) */}
      <footer className="relative z-50 pointer-events-auto px-6 pb-8 pt-2 flex items-center justify-between">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="sr-only"
        />
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileUpload}
          className="sr-only"
        />
        <button
          type="button"
          disabled={analyzing || isAnalyzing}
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center gap-1.5 cursor-pointer group touch-manipulation disabled:opacity-50"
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
          disabled={analyzing || isAnalyzing}
          aria-label="사진 촬영 및 AI 판독"
          className="w-[74px] h-[74px] rounded-full border-[4px] border-white/60 p-1 flex items-center justify-center cursor-pointer active:scale-95 transition-transform touch-manipulation disabled:opacity-50"
        >
          <div className="w-full h-full rounded-full bg-[#0A6E4E] flex items-center justify-center">
            <Camera className="w-7 h-7 text-white" />
          </div>
        </button>

        <button
          type="button"
          disabled={analyzing || isAnalyzing}
          onClick={() => {
            setQStep(1);
            setShowQuickModal(true);
          }}
          className="flex flex-col items-center gap-1.5 cursor-pointer group disabled:opacity-50"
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
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'pet', label: '💧 투명 생수 페트병' },
                    { id: 'plastic', label: '🍱 플라스틱·배달용기' },
                    { id: 'paper', label: '📦 종이·택배박스' },
                    { id: 'can', label: '🥫 캔·고철류' },
                    { id: 'glass', label: '🍾 유리병' },
                    { id: 'vinyl', label: '🛍️ 비닐·에어캡' },
                    { id: 'furniture', label: '🪑 가구·소형가전' },
                    { id: 'general', label: '🗑️ 일반쓰레기' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setQMaterial(opt.id as QuickMaterialKey);
                        setQStep(2);
                      }}
                      className="h-11 px-3 rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] hover:border-[#0A6E4E] hover:bg-[#EAF7F1] font-bold text-[12.5px] text-left cursor-pointer transition-colors"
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
  district?: string;
  onBack: () => void;
  onRetake: () => void;
  onNavigate: (screen: ScreenId) => void;
  onShareToMarket: (scan: ScanResult) => void;
}

export const DisposalDetailScreen: React.FC<DisposalDetailScreenProps> = ({
  scanResult,
  district,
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
  const identifiedObject = scanResult.step1_identifiedObject || scanResult.item_name;
  const primaryCategory =
    scanResult.step3_disposalCategory ||
    scanResult.materialCategory ||
    scanResult.material_type ||
    '분리배출 품목';
  const materialComposition =
    scanResult.step2_materialComposition ||
    scanResult.subMaterialDetail ||
    scanResult.disposal_type;
  const isRecyclable =
    typeof scanResult.isRecyclable === 'boolean'
      ? scanResult.isRecyclable
      : !primaryCategory.includes('일반쓰레기');
  const isQuickClassification = scanResult.id.startsWith('quick-');
  const naverSearchUrl = `https://search.naver.com/search.naver?query=${encodeURIComponent(
    `${identifiedObject} 버리는 법`,
  )}`;
  const googleSearchUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
    `${identifiedObject} 분리배출`,
  )}`;
  const chatGptSearchUrl = `https://chatgpt.com/?q=${encodeURIComponent(
    `"${identifiedObject}"의 정확한 재질과 한국 분리수거 배출 방법을 알려줘`,
  )}`;
  const categoryBadgeStyle = primaryCategory.includes('일반쓰레기')
    ? 'bg-[#FEF2F2] text-[#C83E3B] border border-[#FADBD9]'
    : primaryCategory.includes('소형폐가전')
      ? 'bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE]'
      : primaryCategory.includes('가구')
        ? 'bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]'
        : 'bg-[#2D6A4F] text-white';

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
            {scanResult.imageUrl ? (
              <img
                src={scanResult.imageUrl}
                alt={identifiedObject}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#EAF7F1] to-[#D7EDE2] flex flex-col items-center justify-center gap-2 text-[#0A6E4E]">
                <Camera className="w-10 h-10 opacity-75" />
                <span className="text-[13px] font-extrabold">촬영한 사물</span>
              </div>
            )}
            <button
              type="button"
              onClick={onRetake}
              className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-black/65 text-white text-[12px] font-bold cursor-pointer hover:bg-black/80"
            >
              다시 찍기
            </button>
          </div>
          <div className="px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#0A6E4E] min-w-0">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {isQuickClassification ? '3초 질문 판별 완료' : 'AI 비전 정밀 판독 완료'} ·{' '}
                {district ? `${district} 기준` : '우리 동네 기준'}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[12px] font-extrabold tabular-nums shrink-0">
              {isQuickClassification
                ? '간편 판별'
                : `신뢰도 ${Number(scanResult.confidence.toFixed(1))}%`}
            </span>
          </div>
        </div>

        {/* 1단계 사물 식별(objectName + visualReason) + [분류] + [소재] Card */}
        <div className="rounded-2xl bg-white border border-[#E5EBE7] p-4">
          <div className="text-[11.5px] font-bold text-[#0A6E4E] mb-1">
            AI가 인식한 사물
          </div>
          <h2 className="text-[24px] font-extrabold text-[#141A17] leading-snug mb-1.5">
            {identifiedObject}
          </h2>
          {scanResult.visualReason && (
            <p className="text-[13px] font-medium text-[#3E4943] leading-relaxed mb-3 bg-[#F7F9F8] border border-[#E5EBE7] rounded-xl px-3 py-2">
              {scanResult.visualReason}
            </p>
          )}

          <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
            <span className={`px-2.5 py-1 rounded-full text-[12px] font-extrabold ${categoryBadgeStyle}`}>
              분류: {primaryCategory}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold ${
                isRecyclable
                  ? 'bg-[#EAF7F1] text-[#0A6E4E]'
                  : 'bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]'
              }`}
            >
              {isRecyclable ? '♻️ 분리·전용 배출' : '🗑️ 종량제 폐기'}
            </span>
          </div>

          <div className="rounded-xl bg-[#F7F9F8] border border-[#E5EBE7] px-3 py-2.5 mb-2.5">
            <div className="text-[11px] font-bold text-[#6B756F] mb-0.5">소재 · 재질 분석</div>
            <p className="text-[13px] font-bold text-[#141A17] leading-snug">
              소재: {materialComposition}
            </p>
          </div>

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

        {/* Interactive 3-Step Disposal Checklist */}
        <div className="rounded-2xl bg-white border border-[#E5EBE7] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[16px] font-extrabold text-[#141A17]">어떻게 처리해서 버릴까요?</h3>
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
                  <span
                    className={`w-6 h-6 rounded-full text-[12px] font-extrabold flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-[#0A6E4E] text-white'
                        : 'bg-[#E5EBE7] text-[#3E4943]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span
                    className={`flex-1 text-[13px] leading-snug ${
                      checked ? 'line-through text-[#6B756F]' : 'text-[#141A17] font-semibold'
                    }`}
                  >
                    {stepText}
                  </span>
                  {checked ? (
                    <CheckCircle2 className="w-5 h-5 text-[#0A6E4E] shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#B4BFB9] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* External AI & Search Integrations */}
        <div className="rounded-2xl bg-white border border-[#E5EBE7] p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h3 className="text-[14.5px] font-extrabold text-[#141A17]">
              외부 AI · 이미지로 더 자세히 찾기
            </h3>
            <span className="text-[11px] font-bold text-[#0A6E4E] truncate max-w-[140px]">
              &ldquo;{identifiedObject}&rdquo;
            </span>
          </div>
          <div className="space-y-2">
            <a
              href={naverSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] py-2 px-3.5 rounded-xl border border-[#CBEBD8] bg-[#F1FBF5] hover:bg-[#E4F7EC] text-[#047857] font-bold text-[12.5px] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="truncate">🔍 네이버에서 &lsquo;{identifiedObject}&rsquo; 버리는 법 검색</span>
              <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
            </a>
            <a
              href={googleSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] py-2 px-3.5 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] hover:bg-[#E0EEFF] text-[#1D4ED8] font-bold text-[12.5px] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="truncate">🌐 구글 이미지/렌즈로 &lsquo;{identifiedObject}&rsquo; 자세히 보기</span>
              <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
            </a>
            <a
              href={chatGptSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] py-2 px-3.5 rounded-xl border border-[#DCE3DF] bg-[#F7F9F8] hover:bg-[#ECF1EE] text-[#141A17] font-bold text-[12.5px] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="truncate">🤖 ChatGPT에게 &lsquo;{identifiedObject}&rsquo; 분리배출 물어보기</span>
              <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
            </a>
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
