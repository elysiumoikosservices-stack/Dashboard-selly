import React from 'react';
import {
  LayoutDashboard,
  Building2,
  Handshake,
  Users,
  UserCheck,
  BarChart3,
  Settings,
  X,
  Lock,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { NavSection } from '../types';
import { DIRECTOR_AVATAR } from '../data/initialData';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  agencyName: string;
  directorName: string;
  adminUsername: string | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'properties', label: 'Biens immobiliers', icon: Building2 },
  { id: 'sales', label: 'Ventes', icon: Handshake },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'agents', label: 'Agents', icon: UserCheck },
  { id: 'reports', label: 'Rapports', icon: BarChart3 },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  agencyName,
  directorName,
  adminUsername,
  onOpenAuthModal,
  onLogout,
}) => {
  const [avatarError, setAvatarError] = React.useState(false);

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#071326]/50 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigation principale"
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#0B1D36] text-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B]"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="1.5"
                y="1.5"
                width="25"
                height="25"
                rx="4"
                stroke="#C69C2B"
                strokeWidth="1.5"
              />
              <path
                d="M7 20V11L14 6L21 11V20"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 20V14.5H16.5V20"
                stroke="#C69C2B"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display text-xl font-bold tracking-wide text-white whitespace-nowrap">
              {agencyName}
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fermer le menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`group flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B] ${
                  isActive
                    ? 'bg-[#132A4A] text-[#E6C567]'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#C69C2B]'
                      : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Admin Auth & Profile Footer */}
        <div className="space-y-2 border-t border-white/10 p-4">
          <div className="flex items-center gap-3 px-1">
            {!avatarError ? (
              <img
                src={DIRECTOR_AVATAR}
                alt={directorName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-[#C69C2B]/60"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#132A4A] text-xs font-semibold text-[#E6C567] ring-1 ring-[#C69C2B]/60">
                {directorName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {adminUsername ? `Admin · ${adminUsername}` : directorName}
              </p>
              <p className="truncate text-xs text-slate-400">
                {adminUsername
                  ? 'Gestion complète activée'
                  : 'Mode consultation'}
              </p>
            </div>
          </div>

          {adminUsername ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onCloseMobile();
              }}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5 text-[#D8B44B]" aria-hidden="true" />
              <span>Déconnexion</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenAuthModal();
                onCloseMobile();
              }}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#C69C2B] px-3 text-xs font-semibold text-[#071326] transition-colors hover:bg-[#D8B44B]"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Connexion Admin</span>
            </button>
          )}

          {adminUsername && (
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Session administrateur active</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
