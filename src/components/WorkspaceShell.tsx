import React, { useState } from 'react';
import { ArrowLeft, Bell, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface NavTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

interface WorkspaceShellProps {
  roleLabel: string;
  breadcrumb: string;
  tabs: NavTabItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onBackToSite: () => void;
  topAction?: React.ReactNode;
  children: React.ReactNode;
}

export function WorkspaceShell({
  roleLabel,
  breadcrumb,
  tabs,
  activeTab,
  onSelectTab,
  onBackToSite,
  topAction,
  children,
}: WorkspaceShellProps) {
  const { userAccount, signOutUser } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-slate-200">
        <div className="font-display text-lg font-bold tracking-tight text-[#123447]">
          WELLINK Com
        </div>
        <div className="text-xs font-medium text-[#159A91] mt-1">{roleLabel}</div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onSelectTab(tab.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#123447] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </span>
              {typeof tab.badgeCount === 'number' && tab.badgeCount > 0 && (
                <span
                  className={`font-mono-tabular text-xs font-semibold ${
                    isActive ? 'text-white/90' : 'text-[#123447]'
                  }`}
                >
                  {tab.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-1">
        <button
          type="button"
          onClick={onBackToSite}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Retour au site public</span>
        </button>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Se déconnecter</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F1F6F5] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/40 flex">
          <div className="w-68 max-w-[85vw] bg-white h-full border-r border-slate-200 relative">
            <button
              type="button"
              aria-label="Fermer le menu"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {navContent}
          </div>
          <div className="flex-1" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Menu espace"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-600 truncate">
              <span className="text-slate-400">Espace</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{breadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {topAction}
            <button
              type="button"
              onClick={() => onSelectTab('notifications')}
              aria-label="Notifications"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-slate-900 truncate max-w-[160px]">
                {userAccount?.fullName}
              </div>
              <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                {userAccount?.email}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
