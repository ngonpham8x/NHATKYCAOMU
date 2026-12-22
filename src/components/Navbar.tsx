import React, { useState, useEffect } from 'react';
import { 
  Sprout, 
  Sun, 
  Moon, 
  Download, 
  Calendar, 
  Clock, 
  LogOut, 
  UserCheck, 
  ShieldCheck, 
  Eye, 
  ChevronDown,
  PanelLeft,
  Menu,
  BellRing,
  ShieldAlert,
  Monitor,
  Smartphone
} from 'lucide-react';
import { Settings } from '../types';
import { formatDateVN, getTodayDateStr } from '../utils/calculations';
import { UserProfile, canViewOtherWorkspaces } from '../lib/firebase';

interface NavbarProps {
  settings: Settings;
  onUpdateSettings: (newSettings: Settings) => void;
  canInstallPWA?: boolean;
  onInstallPWA: () => void;
  currentUser: UserProfile;
  allUsers: UserProfile[];
  activeViewingUserId: string;
  onChangeViewingUser: (userId: string) => void;
  onLogout: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  securityAlertsCount?: number;
  pendingRequestsCount?: number;
  onNavigateToTab?: (tab: string) => void;
  viewMode?: 'mobile' | 'desktop';
  onToggleViewMode?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  settings,
  onUpdateSettings,
  canInstallPWA = false,
  onInstallPWA,
  currentUser,
  allUsers,
  activeViewingUserId,
  onChangeViewingUser,
  onLogout,
  isSidebarOpen,
  onToggleSidebar,
  securityAlertsCount = 0,
  pendingRequestsCount = 0,
  onNavigateToTab,
  viewMode = 'mobile',
  onToggleViewMode,
}) => {
  const isDark = settings.theme === 'dark';
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    onUpdateSettings({ ...settings, theme: nextTheme });
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const todayStr = getTodayDateStr();
  const isAdmin = currentUser.role === 'admin';
  const canViewOther = canViewOtherWorkspaces(currentUser.email);
  const isViewingOther = canViewOther && activeViewingUserId !== currentUser.uid;

  const activeViewingUser = allUsers.find((u) => u.uid === activeViewingUserId) || currentUser;
  const displayedOwnerName = isViewingOther 
    ? (activeViewingUser.displayName || 'Chủ vườn khác')
    : (settings.ownerName || currentUser.displayName);

  return (
    <header className="sticky top-0 z-30 bg-emerald-700 text-white shadow-md dark:bg-emerald-950 transition-colors border-b border-emerald-600 dark:border-emerald-800">
      
      {/* Workspace Viewing Banner if viewing another user's workspace */}
      {canViewOther && isViewingOther && (
        <div className="bg-amber-400 text-emerald-950 text-xs font-black py-1.5 px-3 sm:px-4 text-center flex flex-wrap items-center justify-center gap-2 shadow-xs border-b border-amber-500">
          <div className="flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-emerald-950 shrink-0 animate-pulse" />
            <span>
              Đang xem workspace: <strong>{activeViewingUser.displayName}</strong> ({activeViewingUser.email}) - <span className="underline">Chỉ xem (Read-only)</span>
            </span>
          </div>
          <button
            onClick={() => onChangeViewingUser(currentUser.uid)}
            className="px-2.5 py-1 rounded-lg bg-emerald-950 text-amber-300 font-black hover:bg-emerald-900 active:scale-95 transition cursor-pointer text-[11px] shadow-xs shrink-0"
          >
            ↩ Quay về của tôi
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        
        {/* Logo & App Title & Mobile Menu Toggle */}
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              id="navbar-sidebar-toggle-btn"
              className="p-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-amber-300 border border-emerald-600/80 transition cursor-pointer flex items-center justify-center shadow-sm active:scale-95 shrink-0"
              title={isSidebarOpen ? 'Thu gọn / Đóng Menu' : 'Mở Menu'}
            >
              <Menu className="w-5 h-5 text-amber-300 shrink-0" />
            </button>
          )}

          <div className="relative shrink-0">
            <img 
              src="/logo.svg" 
              alt="Sổ Tay Cạo Mủ Logo" 
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-md border-2 border-amber-300/80 object-contain bg-white p-0.5 transition-transform hover:scale-105" 
            />
          </div>

          <div className="flex flex-col justify-center min-w-0">
            <h1 className="text-[clamp(0.875rem,2vw,1.125rem)] font-black tracking-tight leading-none uppercase font-sans text-white drop-shadow-xs whitespace-nowrap">
              SỔ TAY CẠO MỦ
            </h1>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-100 dark:text-emerald-200 font-medium whitespace-nowrap">
              <span className="truncate max-w-[115px] sm:max-w-[170px] lg:max-w-[230px] leading-tight">
                Chủ vườn: <strong className="text-amber-200 font-bold">{displayedOwnerName}</strong>
              </span>
              {isViewingOther ? (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-sky-400 text-slate-950 shadow-xs tracking-wider shrink-0 leading-none">
                  Đang xem
                </span>
              ) : isAdmin ? (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[9px] font-black uppercase rounded bg-amber-400 text-emerald-950 shadow-xs tracking-wider shrink-0 leading-none">
                  Admin
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Desktop Workspace Selector Dropdown (Restricted to authorized emails) */}
        {canViewOther && allUsers.length > 0 && (
          <div className="hidden md:flex items-center space-x-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-emerald-800/90 dark:bg-emerald-900 border border-emerald-500/50 shrink-0">
            <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-xs font-bold text-amber-200 whitespace-nowrap">Xem workspace:</span>
            <select
              value={activeViewingUserId}
              onChange={(e) => onChangeViewingUser(e.target.value)}
              className="bg-emerald-900 text-white font-bold text-xs py-1 px-2 rounded-lg border border-emerald-600 focus:outline-none cursor-pointer max-w-[160px] sm:max-w-[200px] truncate"
            >
              <option value={currentUser.uid}>👑 Tôi ({currentUser.displayName})</option>
              {allUsers
                .filter((u) => u.uid !== currentUser.uid)
                .map((u) => (
                  <option key={u.uid} value={u.uid}>
                    🌾 {u.displayName} ({u.email})
                  </option>
                ))}
            </select>
          </div>
        )}

        {/* Right Action Icons, User Profile & Live Clock Date Badge */}
        <div className="flex items-center space-x-2 shrink-0">
          
          {/* Admin Security Alerts / Access Requests Warning Button */}
          {isAdmin && (securityAlertsCount > 0 || pendingRequestsCount > 0) && (
            <button
              onClick={() => onNavigateToTab && onNavigateToTab('permissions')}
              className="shrink-0 flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 bg-[length:200%_auto] hover:bg-right text-white font-extrabold text-xs shadow-md shadow-red-950/30 border border-red-300/80 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              title={`Cảnh báo an ninh: Có ${securityAlertsCount + pendingRequestsCount} yêu cầu truy cập hoặc cảnh báo cần kiểm tra!`}
            >
              <div className="relative flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4 text-amber-300" />
                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
                </span>
              </div>
              <span className="hidden sm:inline whitespace-nowrap font-extrabold text-xs tracking-wide">
                Cảnh báo:
              </span>
              <span className="min-w-[18px] h-[18px] px-1.5 flex items-center justify-center rounded-full bg-amber-300 text-red-950 font-black font-mono text-[11px] shadow-xs shrink-0">
                {securityAlertsCount + pendingRequestsCount}
              </span>
            </button>
          )}


          {/* Today Date Badge */}
          <div className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-800/80 dark:bg-emerald-900/90 text-emerald-100 text-xs font-bold border border-emerald-600/60">
            <Calendar className="w-3.5 h-3.5 text-amber-300" />
            <span>{formatDateVN(todayStr)}</span>
            {timeStr && (
              <span className="ml-1 pl-1.5 border-l border-emerald-600 text-amber-300 font-mono">
                {timeStr}
              </span>
            )}
          </div>

          {/* User Profile Info Badge */}
          <div className="flex items-center space-x-2 px-2 sm:px-3 py-1 rounded-xl bg-emerald-800/70 dark:bg-emerald-900/80 border border-emerald-600/50">
            <img 
              src={currentUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'} 
              alt={currentUser.displayName}
              className="w-7 h-7 rounded-full object-cover border border-amber-300 shrink-0"
            />
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-white truncate max-w-[120px] leading-tight">
                {currentUser.displayName}
              </div>
              <div className="text-[10px] text-amber-300 font-semibold truncate max-w-[120px]">
                {isAdmin ? 'Quản Trị Viên' : 'Nông Dân'}
              </div>
            </div>

            <button
              onClick={onLogout}
              className="p-1.5 hover:bg-emerald-600 dark:hover:bg-emerald-800 rounded-lg text-amber-200 transition cursor-pointer ml-1"
              title="Đăng xuất khỏi tài khoản Google"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Workspace Selector Bar (Visible only on mobile screens < md for authorized emails) */}
      {canViewOther && allUsers.length > 0 && (
        <div className="md:hidden bg-emerald-800/95 dark:bg-emerald-950/95 border-t border-emerald-600/70 px-3 py-1.5 flex items-center gap-2 shadow-inner">
          <div className="flex items-center gap-1.5 text-amber-300 font-extrabold shrink-0">
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[11px] whitespace-nowrap">Workspace:</span>
          </div>
          <select
            value={activeViewingUserId}
            onChange={(e) => onChangeViewingUser(e.target.value)}
            className="flex-1 min-w-0 bg-emerald-900/90 text-white font-bold text-xs py-1.5 px-2 rounded-lg border border-emerald-500/80 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer truncate shadow-xs"
          >
            <option value={currentUser.uid}>👑 Tôi ({currentUser.displayName})</option>
            {allUsers
              .filter((u) => u.uid !== currentUser.uid)
              .map((u) => (
                <option key={u.uid} value={u.uid}>
                  🌾 {u.displayName} ({u.email})
                </option>
              ))}
          </select>
        </div>
      )}
    </header>
  );
};
