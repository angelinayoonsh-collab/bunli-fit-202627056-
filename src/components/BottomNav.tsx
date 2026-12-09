import React from 'react';
import { Home, Store, Camera, CalendarDays, User } from 'lucide-react';
import { ScreenId } from '../types';

interface BottomNavProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeScreen, onNavigate }) => {
  const isHome = activeScreen === 'home';
  const isMarket =
    activeScreen === 'market' ||
    activeScreen === 'item_detail' ||
    activeScreen === 'write_listing' ||
    activeScreen === 'chat_list';
  const isSchedule = activeScreen === 'calendar' || activeScreen === 'map' || activeScreen === 'fines';
  const isMyPage = activeScreen === 'mypage' || activeScreen === 'favorites';

  return (
    <nav
      aria-label="하단 주 메뉴"
      className="relative shrink-0 w-full z-30 bg-white border-t border-[#E5EBE7] grid grid-cols-5 items-end min-h-[66px] pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] select-none"
    >
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className={`flex flex-col items-center justify-center h-full gap-1 px-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-0 outline-none ${
          isHome ? 'text-[#0A6E4E]' : 'text-[#747E78] hover:text-[#1F2923]'
        }`}
      >
        <Home className="w-[20px] h-[20px] shrink-0" strokeWidth={isHome ? 2.4 : 1.8} />
        <span
          className={`text-[11px] tracking-tighter whitespace-nowrap leading-none ${
            isHome ? 'font-bold' : 'font-medium'
          }`}
        >
          홈
        </span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('market')}
        className={`flex flex-col items-center justify-center h-full gap-1 px-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-0 outline-none ${
          isMarket ? 'text-[#0A6E4E]' : 'text-[#747E78] hover:text-[#1F2923]'
        }`}
      >
        <Store className="w-[20px] h-[20px] shrink-0" strokeWidth={isMarket ? 2.4 : 1.8} />
        <span
          className={`text-[11px] tracking-tighter whitespace-nowrap leading-none ${
            isMarket ? 'font-bold' : 'font-medium'
          }`}
        >
          동네나눔
        </span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('camera')}
        className="flex flex-col items-center justify-end h-full pb-0.5 px-0.5 cursor-pointer group focus:outline-none focus:ring-0 outline-none"
      >
        <div className="-mt-6 w-[50px] h-[50px] rounded-full bg-[#0A6E4E] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(10,110,78,0.32)] ring-[4px] ring-white group-active:scale-95 transition-transform">
          <Camera className="w-[23px] h-[23px]" strokeWidth={2.1} />
        </div>
        <span className="text-[11px] tracking-tighter whitespace-nowrap leading-none font-bold text-[#2E3631] mt-1">
          AI 스캔
        </span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('calendar')}
        className={`flex flex-col items-center justify-center h-full gap-1 px-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-0 outline-none ${
          isSchedule ? 'text-[#0A6E4E]' : 'text-[#747E78] hover:text-[#1F2923]'
        }`}
      >
        <CalendarDays className="w-[20px] h-[20px] shrink-0" strokeWidth={isSchedule ? 2.4 : 1.8} />
        <span
          className={`text-[11px] tracking-tighter whitespace-nowrap leading-none ${
            isSchedule ? 'font-bold' : 'font-medium'
          }`}
        >
          수거달력·지도
        </span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('mypage')}
        className={`flex flex-col items-center justify-center h-full gap-1 px-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-0 outline-none ${
          isMyPage ? 'text-[#0A6E4E]' : 'text-[#747E78] hover:text-[#1F2923]'
        }`}
      >
        <User className="w-[20px] h-[20px] shrink-0" strokeWidth={isMyPage ? 2.4 : 1.8} />
        <span
          className={`text-[11px] tracking-tighter whitespace-nowrap leading-none ${
            isMyPage ? 'font-bold' : 'font-medium'
          }`}
        >
          마이페이지
        </span>
      </button>
    </nav>
  );
};
