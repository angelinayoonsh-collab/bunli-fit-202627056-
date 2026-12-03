import React from 'react';
import { Recycle, Bell, BellOff } from 'lucide-react';

interface TopAppBarProps {
  unreadCount: number;
  isAlertEnabled?: boolean;
  onLogoClick: () => void;
  onBellClick: () => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  unreadCount,
  isAlertEnabled = true,
  onLogoClick,
  onBellClick,
}) => {
  return (
    <header className="h-[48px] bg-white border-b border-gray-100 px-4 flex items-center justify-between shrink-0 z-30 select-none">
      <button
        type="button"
        onClick={onLogoClick}
        className="flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-0 outline-none active:opacity-80 transition-opacity"
      >
        <div className="w-[28px] h-[28px] rounded-full bg-[#2D6A4F] text-white flex items-center justify-center shrink-0 shadow-xs">
          <Recycle className="w-[16px] h-[16px]" strokeWidth={2.2} />
        </div>
        <span className="text-[17px] font-extrabold tracking-tight text-[#2D6A4F] leading-none">
          분리핏Fit
        </span>
      </button>

      <button
        type="button"
        onClick={onBellClick}
        aria-label={isAlertEnabled ? '알림 센터 열기' : '알림 센터 열기 (새 글 알림 꺼짐)'}
        className="relative w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center text-[#141A17] hover:bg-[#F5F8F6] cursor-pointer focus:outline-none focus:ring-0 outline-none transition-colors"
      >
        {isAlertEnabled ? (
          <Bell className="w-[19px] h-[19px]" strokeWidth={2} />
        ) : (
          <BellOff className="w-[19px] h-[19px] text-[#6B756F]" strokeWidth={2} />
        )}
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#C83E3B] ring-2 ring-white" />
        )}
      </button>
    </header>
  );
};
