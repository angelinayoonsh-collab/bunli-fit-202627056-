import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Crosshair,
  AlertTriangle,
  Trash2,
  Clock,
  Sofa,
  BatteryCharging,
  Video,
  X,
  ExternalLink,
} from 'lucide-react';
import { RecyclingBin, ScreenId, UserProfile } from '../types';
import { buildBinsForLocation, getDisposalRuleForDayOfWeek } from '../data/districts';

interface TopSegmentedTabsProps {
  active: 'calendar' | 'map' | 'fines';
  onNavigate: (screen: ScreenId) => void;
}

const TopSegmentedTabs: React.FC<TopSegmentedTabsProps> = ({ active, onNavigate }) => {
  const tabs: Array<{ id: 'calendar' | 'map' | 'fines'; label: string }> = [
    { id: 'calendar', label: '수거 요일 달력' },
    { id: 'map', label: '수거함·쓰레기장' },
    { id: 'fines', label: '동네 과태료' },
  ];

  return (
    <header className="px-4 pt-4 pb-2 bg-white shrink-0">
      <div className="w-full bg-[#F3F4F6] p-1 rounded-2xl grid grid-cols-3 gap-1">
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`w-full min-w-0 px-1.5 py-2.5 rounded-xl flex items-center justify-center text-center leading-tight break-keep whitespace-normal text-[11.5px] sm:text-xs tracking-tight transition-all cursor-pointer ${
                isActive
                  ? 'bg-white shadow-sm text-[#111827] font-bold'
                  : 'text-[#5C6660] hover:text-[#111827] font-medium'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};

interface CalendarScreenProps {
  profile: UserProfile;
  onNavigate: (screen: ScreenId) => void;
}

export const CalendarScreen: React.FC<CalendarScreenProps> = ({ profile, onNavigate }) => {
  const todayRef = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(todayRef.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayRef.getMonth()); // 0-indexed
  const [selectedDay, setSelectedDay] = useState(todayRef.getDate());
  const touchStartX = useRef<number | null>(null);
  const wheelLock = useRef(false);

  const changeMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setSelectedDay(1);
  };

  const jumpToday = () => {
    setViewYear(todayRef.getFullYear());
    setViewMonth(todayRef.getMonth());
    setSelectedDay(todayRef.getDate());
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (wheelLock.current) return;
    if (Math.abs(e.deltaY) > 25 || Math.abs(e.deltaX) > 25) {
      wheelLock.current = true;
      const dir = e.deltaX !== 0 ? (e.deltaX > 0 ? 1 : -1) : e.deltaY > 0 ? 1 : -1;
      changeMonth(dir);
      setTimeout(() => {
        wheelLock.current = false;
      }, 320);
    }
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const selectedDateObj = new Date(viewYear, viewMonth, selectedDay);
  const selectedDayOfWeek = selectedDateObj.getDay();
  const weekdayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const selectedRule = getDisposalRuleForDayOfWeek(selectedDayOfWeek, profile.housingType);

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden">
      <TopSegmentedTabs active="calendar" onNavigate={onNavigate} />

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-[86px] space-y-4">
        {/* Active Neighborhood Schedule Pill */}
        <div className="pt-1 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF7F1] border border-[#CFEADF] text-[11.5px] font-bold text-[#0A6E4E] truncate max-w-[260px]">
            📍 {profile.district} 기준
          </span>
          <span className="text-[11px] font-semibold text-[#5C6660] shrink-0">
            {profile.housingType}
          </span>
        </div>

        {/* Month Header */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="이전 달"
            className="w-10 h-10 rounded-full border border-[#E5EBE7] flex items-center justify-center text-[#141A17] hover:bg-[#F7F9F8] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <h2 className="text-[19px] font-extrabold text-[#141A17] tabular-nums">
              {viewYear}년 {viewMonth + 1}월
            </h2>
            <button
              type="button"
              onClick={jumpToday}
              className="px-2.5 py-0.5 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[12px] font-bold cursor-pointer hover:bg-[#DCF1E7]"
            >
              오늘
            </button>
          </div>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="다음 달"
            className="w-10 h-10 rounded-full border border-[#E5EBE7] flex items-center justify-center text-[#141A17] hover:bg-[#F7F9F8] cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-[11.5px] font-semibold text-[#5C6660]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0A6E4E]" /> 재활용·페트병
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#D97706]" /> 종이·비닐
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]" /> 일반·음식물
          </span>
        </div>

        {/* Interactive Swipe/Wheel Calendar Grid */}
        <div
          onWheel={handleWheel}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const diff = e.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(diff) > 45) {
              changeMonth(diff < 0 ? 1 : -1);
            }
            touchStartX.current = null;
          }}
          className="rounded-3xl bg-[#F8FAF9] border border-[#E5EBE7] p-3.5 select-none"
        >
          <div className="grid grid-cols-7 text-center text-[12px] font-bold mb-2">
            {weekdayNames.map((w, idx) => (
              <span
                key={w}
                className={
                  idx === 0 ? 'text-[#C83E3B]' : idx === 6 ? 'text-[#2563EB]' : 'text-[#5C6660]'
                }
              >
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1.5 text-center">
            {cells.map((dayNum, i) => {
              if (!dayNum) return <div key={`empty-${i}`} className="h-11" />;
              const dow = new Date(viewYear, viewMonth, dayNum).getDay();
              const rule = getDisposalRuleForDayOfWeek(dow, profile.housingType);
              const isSelected = dayNum === selectedDay;
              const dotClass = isSelected
                ? 'bg-white'
                : rule.dotColor === 'emerald'
                  ? 'bg-[#0A6E4E]'
                  : rule.dotColor === 'amber'
                    ? 'bg-[#D97706]'
                    : 'bg-[#2563EB]';

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setSelectedDay(dayNum)}
                  className={`h-11 w-11 mx-auto rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0A6E4E] text-white shadow-sm'
                      : 'text-[#141A17] hover:bg-white'
                  }`}
                >
                  <span className="text-[13.5px] font-bold tabular-nums leading-none">
                    {dayNum}
                  </span>
                  <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* TODAY PICK Card */}
        <div className="rounded-3xl bg-[#EAF7F1] border border-[#CFEADF] p-4 space-y-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-[#0A6E4E] text-white text-[11px] font-extrabold tracking-wide shrink-0 whitespace-nowrap">
              TODAY PICK
            </span>
            <span className="text-[13px] font-bold text-[#0A6E4E] tabular-nums min-w-0 truncate">
              {viewMonth + 1}월 {selectedDay}일 ({weekdayNames[selectedDayOfWeek]})
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="text-[17px] font-extrabold text-[#141A17] leading-snug mb-1 break-keep">
              오늘 밤 배출 품목: {selectedRule.title}
            </h3>
            <p className="text-[12.5px] text-[#3B443F] leading-relaxed break-keep">{selectedRule.desc}</p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('camera')}
            className="w-full h-11 px-3 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[13.5px] cursor-pointer truncate"
          >
            📷 이 품목 AI로 분리배출 방법 확인하기
          </button>
        </div>
      </div>
    </div>
  );
};

interface MapScreenProps {
  profile: UserProfile;
  isOverlayOpen?: boolean;
  onNavigate: (screen: ScreenId) => void;
}

type BinFilter = '전체' | '폐건전지·형광등' | '소형가전' | '의류수거함' | '투명페트병';

export const MapScreen: React.FC<MapScreenProps> = ({
  profile,
  isOverlayOpen = false,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<BinFilter>('전체');
  const [satellite, setSatellite] = useState(false);
  const [showNavSheet, setShowNavSheet] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(16);
  const [zoomBounds, setZoomBounds] = useState({ min: 3, max: 19 });

  const safeLat = Number.isFinite(profile.lat) ? profile.lat : 37.4508;
  const safeLon = Number.isFinite(profile.lon) ? profile.lon : 126.6525;
  const safeDong = profile.dong?.trim() || '인천 미추홀구 용현동';

  const bins = useMemo(
    () => buildBinsForLocation(safeDong, safeLat, safeLon),
    [safeDong, safeLat, safeLon],
  );

  const filteredBins = useMemo(() => {
    if (filter === '전체') return bins;
    return bins.filter((b) => b.types.includes(filter));
  }, [bins, filter]);

  const [selectedBin, setSelectedBin] = useState<RecyclingBin>(bins[0]);

  useEffect(() => {
    if (filteredBins.length > 0 && !filteredBins.some((b) => b.id === selectedBin.id)) {
      setSelectedBin(filteredBins[0]);
    }
  }, [filteredBins, selectedBin.id]);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const streetLayerRef = useRef<L.TileLayer | null>(null);
  const satLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [safeLat, safeLon],
      zoom: 16,
      minZoom: 3,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.attribution({ position: 'bottomleft', prefix: 'Leaflet' }).addTo(map);

    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    });

    const satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '© Esri',
        maxZoom: 19,
      },
    );

    streetLayer.addTo(map);
    const markersGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    streetLayerRef.current = streetLayer;
    satLayerRef.current = satLayer;
    markersLayerRef.current = markersGroup;

    setCurrentZoom(map.getZoom());
    setZoomBounds({ min: map.getMinZoom(), max: map.getMaxZoom() });

    const handleZoomEnd = () => {
      setCurrentZoom(map.getZoom());
    };
    map.on('zoomend', handleZoomEnd);

    return () => {
      map.off('zoomend', handleZoomEnd);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [safeLat, safeLon]);

  // Toggle Street vs Esri World Imagery Satellite Tiles
  useEffect(() => {
    const map = mapInstanceRef.current;
    const street = streetLayerRef.current;
    const sat = satLayerRef.current;
    if (!map || !street || !sat) return;

    if (satellite) {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(sat)) sat.addTo(map);
    } else {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(street)) street.addTo(map);
    }
  }, [satellite]);

  // Render markers when filter or selection changes
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    filteredBins.forEach((bin) => {
      const isSelected = bin.id === selectedBin.id;
      const marker = L.circleMarker([bin.lat, bin.lon], {
        radius: isSelected ? 12 : 9,
        color: '#ffffff',
        weight: 3,
        fillColor: isSelected ? '#0A6E4E' : '#2563EB',
        fillOpacity: 1,
      });
      marker.bindTooltip(bin.name, { direction: 'top', offset: [0, -8] });
      marker.on('click', () => {
        setSelectedBin(bin);
      });
      marker.addTo(group);
    });
  }, [filteredBins, selectedBin.id]);

  const filterChips: BinFilter[] = [
    '전체',
    '폐건전지·형광등',
    '소형가전',
    '의류수거함',
    '투명페트병',
  ];

  const encodedDest = encodeURIComponent(selectedBin.name);
  const naverMapUrl = `https://map.naver.com/p/search/${encodedDest}?c=${selectedBin.lon},${selectedBin.lat},16,0,0,0,dh`;
  const kakaoMapUrl = `https://map.kakao.com/link/to/${encodedDest},${selectedBin.lat},${selectedBin.lon}`;
  const googleMapUrl = `https://www.google.com/maps/dir/?api=1&destination=${selectedBin.lat},${selectedBin.lon}`;

  return (
    <div className="flex-1 flex flex-col bg-white overflow-hidden relative">
      <TopSegmentedTabs active="map" onNavigate={onNavigate} />

      {/* Filter Row */}
      <div className="px-4 py-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {filterChips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setFilter(chip)}
            className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
              filter === chip
                ? 'bg-[#064E38] text-white border-[#064E38]'
                : 'bg-white text-[#5C6660] border-[#DCE3DF]'
            }`}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Scrollable Map + Detail Card */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-[86px] space-y-3">
        {/* Leaflet Map Frame (strictly isolated z-0 stacking context so internal panes/controls never bleed into outer modals) */}
        <div className="relative z-0 isolate h-[305px] rounded-3xl overflow-hidden border border-[#DCE3DF] bg-[#EAF0ED]">
          <div ref={mapContainerRef} className="w-full h-full relative z-0" />

          {/* Satellite Toggle Top-Right */}
          <button
            type="button"
            disabled={isOverlayOpen}
            onClick={() => setSatellite((v) => !v)}
            className={`absolute top-3 right-3 z-20 px-3 py-1.5 rounded-full text-[12px] font-extrabold shadow-md border cursor-pointer transition-colors ${
              satellite
                ? 'bg-[#0A6E4E] text-white border-[#0A6E4E]'
                : 'bg-white text-[#141A17] border-[#DCE3DF]'
            } ${isOverlayOpen ? 'pointer-events-none' : ''}`}
          >
            🛰️ {satellite ? '일반지도' : '위성지도'}
          </button>

          {/* Zoom +/- & Recenter Controls Bottom-Right */}
          <div
            className={`absolute bottom-3 right-3 z-20 flex flex-col items-center ${
              isOverlayOpen ? 'pointer-events-none' : ''
            }`}
          >
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-md border border-gray-200 overflow-hidden flex flex-col">
              <button
                type="button"
                disabled={currentZoom >= zoomBounds.max}
                onClick={() => mapInstanceRef.current?.zoomIn()}
                aria-label="지도 확대"
                className={`w-10 h-10 flex items-center justify-center text-lg font-bold text-gray-800 border-b border-gray-200 transition-colors ${
                  currentZoom >= zoomBounds.max
                    ? 'opacity-40 cursor-not-allowed'
                    : 'active:bg-gray-100 hover:bg-gray-50 cursor-pointer'
                }`}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                disabled={currentZoom <= zoomBounds.min}
                onClick={() => mapInstanceRef.current?.zoomOut()}
                aria-label="지도 축소"
                className={`w-10 h-10 flex items-center justify-center text-lg font-bold text-gray-800 transition-colors ${
                  currentZoom <= zoomBounds.min
                    ? 'opacity-40 cursor-not-allowed'
                    : 'active:bg-gray-100 hover:bg-gray-50 cursor-pointer'
                }`}
              >
                <Minus className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => mapInstanceRef.current?.setView([safeLat, safeLon], 16)}
              aria-label="내 위치로 이동"
              className="mt-2 w-10 h-10 rounded-full bg-white/95 backdrop-blur-sm shadow-md border border-gray-200 flex items-center justify-center text-[#0A6E4E] cursor-pointer hover:bg-gray-50 active:bg-gray-100 transition-colors"
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Selected Bin Detail Card */}
        <div className="rounded-3xl bg-white border border-[#E5EBE7] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-extrabold text-[#0A6E4E]">현위치 추천 · 반경 500m</span>
            <span className="px-2.5 py-1 rounded-full bg-[#EAF7F1] text-[#0A6E4E] text-[11.5px] font-bold tabular-nums">
              도보 {selectedBin.walkMinutes}분 · {selectedBin.distanceMeters}m
            </span>
          </div>

          <h3 className="text-[18px] font-extrabold text-[#141A17] leading-snug">
            {selectedBin.name}
          </h3>

          <div className="flex items-center gap-1.5 flex-wrap">
            {selectedBin.types.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-full border border-[#DCE3DF] bg-[#F8FAF9] text-[11.5px] font-semibold text-[#3B443F]"
              >
                {t}
              </span>
            ))}
          </div>

          <div className="rounded-2xl bg-[#FEF2F2] border border-[#FADBD9] px-3.5 py-2.5 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#C83E3B] shrink-0 mt-0.5" />
            <p className="text-[12px] font-semibold text-[#B3312E] leading-relaxed">
              {selectedBin.warningText}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNavSheet(true)}
            className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[14.5px] cursor-pointer"
          >
            🧭 길찾기 (지도앱)
          </button>
        </div>
      </div>

      {/* External Navigation App Bottom Sheet */}
      {showNavSheet && (
        <div className="absolute inset-0 z-[9998] bg-black/45 flex items-end justify-center">
          <div className="relative z-[9999] w-full bg-white rounded-t-3xl p-5 shadow-2xl">
            <div className="w-10 h-1 bg-[#DCE3DF] rounded-full mx-auto mb-3.5" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-extrabold text-[#141A17]">길찾기 지도앱 연결</h3>
              <button
                type="button"
                onClick={() => setShowNavSheet(false)}
                className="w-8 h-8 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-[#5C6660]" />
              </button>
            </div>
            <p className="text-[12.5px] text-[#5C6660] mb-4">
              목적지: <strong className="text-[#141A17]">{selectedBin.name}</strong>
            </p>
            <div className="space-y-2.5">
              <a
                href={naverMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-4 rounded-2xl bg-[#EAF7F1] border border-[#BFE5D3] text-[#036B37] font-extrabold text-[14px] flex items-center justify-between"
              >
                <span>N 네이버 지도로 길찾기</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <a
                href={kakaoMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-4 rounded-2xl bg-[#FEF9E7] border border-[#F6DF90] text-[#7D5B00] font-extrabold text-[14px] flex items-center justify-between"
              >
                <span>K 카카오맵으로 길찾기</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <a
                href={googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] font-extrabold text-[14px] flex items-center justify-between"
              >
                <span>G 구글 지도로 길찾기</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface FinesScreenProps {
  profile: UserProfile;
  onNavigate: (screen: ScreenId) => void;
}

export const FinesScreen: React.FC<FinesScreenProps> = ({ profile, onNavigate }) => {
  const cards = [
    {
      icon: Trash2,
      iconBg: 'bg-[#FDECEC]',
      iconColor: 'text-[#C83E3B]',
      title: '종량제 봉투 미사용 및 일반쓰레기 혼합 배출',
      desc: '음식물·재활용품이 섞인 경우에도 동일하게 부과됩니다.',
      fine: '10만 원',
      fineBg: 'bg-[#FDECEC] text-[#C83E3B]',
    },
    {
      icon: Clock,
      iconBg: 'bg-[#FDF4E3]',
      iconColor: 'text-[#A6681B]',
      title: '지정된 배출 시간(20:00~24:00) 위반 및 낮 시간대 조기 배출',
      desc: '수거 전날 일몰 후 지정 시간대에만 배출해 주세요.',
      fine: '10만 원',
      fineBg: 'bg-[#FDF4E3] text-[#A6681B]',
    },
    {
      icon: Sofa,
      iconBg: 'bg-[#FDECEC]',
      iconColor: 'text-[#C83E3B]',
      title: '대형 폐기물(가구·가전) 신고 필증(스티커) 미부착 무단투기',
      desc: '주민센터 또는 앱 신고 후 납부필증을 반드시 부착하세요.',
      fine: '20만~30만 원',
      fineBg: 'bg-[#FDECEC] text-[#C83E3B]',
    },
    {
      icon: BatteryCharging,
      iconBg: 'bg-[#FDF4E3]',
      iconColor: 'text-[#A6681B]',
      title: '폐건전지·형광등 일반 봉투 혼합 배출',
      desc: '화재 위험 · 반드시 전용 수거함에 분리 배출하세요.',
      fine: '10만 원',
      fineBg: 'bg-[#FDECEC] text-[#C83E3B]',
      highlightDesc: true,
    },
  ];

  return (
    <div className="flex-1 flex flex-col bg-[#F7F9F8] overflow-hidden">
      <TopSegmentedTabs active="fines" onNavigate={onNavigate} />

      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3 pb-[86px]">
        {/* Top Red Warning Header Card */}
        <div className="rounded-3xl bg-[#FDF2F2] border border-[#F5C6C4] p-4 overflow-hidden">
          <div className="inline-flex max-w-full items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#F5C6C4] text-[#C83E3B] text-[11.5px] font-bold mb-2.5">
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{profile.gu} 우리 동네 기준 · 24시간 CCTV 단속 중</span>
          </div>
          <h2 className="text-[20px] font-extrabold text-[#B3312E] mb-1 break-keep">
            우리 동네 과태료 부과 기준
          </h2>
          <p className="text-[12.5px] text-[#3B443F] leading-relaxed break-keep">
            헷갈리는 배출 규정을 미리 확인하고 과태료 걱정 없이 정확하게 배출하세요.
          </p>
        </div>

        {/* 4 Fine Cards */}
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-[#E5EBE7] p-4 flex items-start gap-3"
            >
              <div
                className={`w-10 h-10 rounded-full ${c.iconBg} ${c.iconColor} flex items-center justify-center shrink-0 mt-0.5`}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="text-[14px] font-extrabold text-[#141A17] leading-snug">
                    {c.title}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-extrabold whitespace-nowrap shrink-0 tabular-nums ${c.fineBg}`}
                  >
                    {c.fine}
                  </span>
                </div>
                <p
                  className={`text-[12px] leading-relaxed ${
                    c.highlightDesc ? 'text-[#C83E3B] font-bold' : 'text-[#5C6660]'
                  }`}
                >
                  {c.desc}
                </p>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => onNavigate('camera')}
          className="w-full h-12 rounded-xl bg-[#0A6E4E] hover:bg-[#085C41] text-white font-bold text-[14.5px] cursor-pointer mt-1"
        >
          📷 헷갈리는 쓰레기 AI로 3초 판독하기
        </button>
      </div>
    </div>
  );
};
