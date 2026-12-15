import {
  Bookmark,
  Building,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { ROUTES, type AppRoutePath } from '@/constants/routes';
import { cn } from '@/lib/utils';

interface SidebarNavItem {
  label: string;
  to: AppRoutePath;
  icon: typeof LayoutDashboard;
}

const WORKSPACE_ITEMS: SidebarNavItem[] = [
  { label: 'Overview', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
  { label: 'Profile', to: ROUTES.PROFILE, icon: UserCircle },
  { label: 'Preferences', to: ROUTES.PREFERENCES, icon: SlidersHorizontal },
  { label: 'My Listings', to: ROUTES.MY_LISTINGS, icon: Building },
  { label: 'Saved Items', to: ROUTES.SAVED, icon: Bookmark },
  { label: 'Matches', to: ROUTES.MATCHES, icon: Users },
  { label: 'Recommendations', to: ROUTES.RECOMMENDATIONS, icon: Sparkles },
  { label: 'AI Assistant', to: ROUTES.ASSISTANT, icon: MessageSquare },
  { label: 'Verification', to: ROUTES.VERIFICATION, icon: UserCheck },
];

const GOVERNANCE_ITEMS: SidebarNavItem[] = [
  { label: 'Admin Console', to: ROUTES.ADMIN, icon: ShieldCheck },
];

interface DashboardSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DashboardSidebar({ mobileOpen, onCloseMobile }: DashboardSidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6">
      <div>
        <div className="flex items-center justify-between px-2 pb-6">
          <Link
            to={ROUTES.HOME}
            onClick={onCloseMobile}
            className="font-display text-lg font-bold tracking-tight text-slate-900"
          >
            RoomSync
          </Link>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1">
          {WORKSPACE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <p className="px-3 pb-2 text-xs font-semibold text-slate-500">Administration</p>
          <nav aria-label="Administration navigation" className="space-y-1">
            {GOVERNANCE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
        <p className="font-semibold text-slate-900">Phase 1 Workspace Shell</p>
        <p className="mt-1 leading-relaxed">
          Explore public listings or connect FastAPI in Phase 2.
        </p>
        <Link
          to={ROUTES.EXPLORE}
          onClick={onCloseMobile}
          className="mt-2.5 inline-block font-medium text-blue-800 hover:underline"
        >
          Browse Marketplace
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
