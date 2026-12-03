import React, { useCallback, useEffect, useRef, useState } from 'react';

interface UsePullToRefreshOptions {
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onRefresh: () => Promise<void>;
  threshold?: number;
  maxPull?: number;
}

export function usePullToRefresh({
  scrollRef,
  onRefresh,
  threshold = 65,
  maxPull = 108,
}: UsePullToRefreshOptions) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const startYRef = useRef<number | null>(null);
  const pullDistanceRef = useRef(0);
  const isRefreshingRef = useRef(false);
  const didDragRef = useRef(false);
  const suppressClickRef = useRef(false);
  const cleanupWindowRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isRefreshingRef.current = isRefreshing;
  }, [isRefreshing]);

  useEffect(() => {
    return () => {
      cleanupWindowRef.current?.();
    };
  }, []);

  const computeDamped = useCallback(
    (rawDelta: number) => {
      const damped =
        rawDelta <= threshold ? rawDelta : threshold + (rawDelta - threshold) * 0.4;
      return Math.min(maxPull, Math.round(damped));
    },
    [threshold, maxPull],
  );

  const finishPull = useCallback(async () => {
    startYRef.current = null;
    setIsDragging(false);

    const dist = pullDistanceRef.current;
    if (dist >= threshold && !isRefreshingRef.current) {
      isRefreshingRef.current = true;
      setIsRefreshing(true);
      pullDistanceRef.current = 56;
      setPullDistance(56);
      try {
        await Promise.all([onRefresh(), new Promise((resolve) => setTimeout(resolve, 480))]);
      } finally {
        isRefreshingRef.current = false;
        setIsRefreshing(false);
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    } else {
      pullDistanceRef.current = 0;
      setPullDistance(0);
    }
  }, [onRefresh, threshold]);

  const onTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (isRefreshingRef.current || !scrollRef.current) return;
      if (scrollRef.current.scrollTop > 0) return;
      startYRef.current = e.touches[0].clientY;
      didDragRef.current = false;
    },
    [scrollRef],
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (startYRef.current === null || isRefreshingRef.current || !scrollRef.current) return;
      if (scrollRef.current.scrollTop > 0) {
        startYRef.current = null;
        setIsDragging(false);
        pullDistanceRef.current = 0;
        setPullDistance(0);
        return;
      }

      const delta = e.touches[0].clientY - startYRef.current;
      if (delta > 4) {
        didDragRef.current = true;
        setIsDragging(true);
        const clamped = computeDamped(delta);
        pullDistanceRef.current = clamped;
        setPullDistance(clamped);
      } else if (delta <= 0 && pullDistanceRef.current > 0) {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    },
    [scrollRef, computeDamped],
  );

  const onTouchEnd = useCallback(() => {
    if (startYRef.current === null) return;
    void finishPull();
  }, [finishPull]);

  const onMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button !== 0 || isRefreshingRef.current || !scrollRef.current) return;
      if (scrollRef.current.scrollTop > 0) return;

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
        return;
      }

      cleanupWindowRef.current?.();
      startYRef.current = e.clientY;
      didDragRef.current = false;

      const handleMouseMove = (ev: MouseEvent) => {
        if (startYRef.current === null || isRefreshingRef.current || !scrollRef.current) return;
        if (scrollRef.current.scrollTop > 0) {
          startYRef.current = null;
          setIsDragging(false);
          pullDistanceRef.current = 0;
          setPullDistance(0);
          return;
        }
        const delta = ev.clientY - startYRef.current;
        if (delta > 6) {
          didDragRef.current = true;
          setIsDragging(true);
          const clamped = computeDamped(delta);
          pullDistanceRef.current = clamped;
          setPullDistance(clamped);
        } else if (delta <= 0 && pullDistanceRef.current > 0) {
          pullDistanceRef.current = 0;
          setPullDistance(0);
        }
      };

      const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        cleanupWindowRef.current = null;

        if (didDragRef.current && pullDistanceRef.current > 8) {
          suppressClickRef.current = true;
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 120);
        }
        if (startYRef.current !== null) {
          void finishPull();
        }
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      cleanupWindowRef.current = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    },
    [scrollRef, computeDamped, finishPull],
  );

  const onClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  }, []);

  return {
    pullDistance,
    isRefreshing,
    isDragging,
    handlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onMouseDown,
      onClickCapture,
    },
  };
}

interface PullToRefreshBannerProps {
  pullDistance: number;
  isRefreshing: boolean;
  isDragging: boolean;
  threshold?: number;
  spinnerOnly?: boolean;
}

export const PullToRefreshBanner: React.FC<PullToRefreshBannerProps> = ({
  pullDistance,
  isRefreshing,
  isDragging,
  threshold = 65,
  spinnerOnly = false,
}) => {
  const heightPx = isRefreshing ? 56 : pullDistance;
  const isVisible = heightPx > 2;
  const reachedThreshold = pullDistance >= threshold;

  return (
    <div
      aria-hidden={!isVisible}
      className={`w-full bg-[#F4F9F6] flex items-center justify-center overflow-hidden shrink-0 ${
        isVisible ? 'border-b border-[#E1EDE7]' : ''
      } ${isDragging ? '' : 'transition-all duration-250 ease-out'}`}
      style={{
        height: `${heightPx}px`,
        opacity: isRefreshing ? 1 : Math.min(1, heightPx / 34),
      }}
    >
      {spinnerOnly ? (
        <div className="w-9 h-9 rounded-full bg-white border border-[#CFEADF] shadow-sm flex items-center justify-center">
          <span
            className={`w-[18px] h-[18px] rounded-full border-2 border-[#2D6A4F]/20 border-t-[#2D6A4F] transition-transform duration-150 ${
              isRefreshing ? 'animate-spin' : reachedThreshold ? 'rotate-180' : 'rotate-45'
            }`}
          />
        </div>
      ) : (
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#CFEADF] shadow-sm">
          <span
            className={`w-4 h-4 rounded-full border-2 border-[#2D6A4F]/20 border-t-[#2D6A4F] shrink-0 transition-transform duration-150 ${
              isRefreshing ? 'animate-spin' : reachedThreshold ? 'rotate-180' : 'rotate-45'
            }`}
          />
          <span className="text-[12px] font-bold text-[#2D6A4F] whitespace-nowrap">
            {isRefreshing ? '최신 게시글 불러오는 중...' : '당겨서 우리 동네 나눔 최신화...'}
          </span>
        </div>
      )}
    </div>
  );
};
