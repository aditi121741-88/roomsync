import { useState, type ReactNode } from 'react';
import { ChevronRight, LogOut, Menu } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { DevelopmentModeBanner } from '@/components/common/DevelopmentModeBanner';
import { DashboardSidebar } from '@/components/navigation/DashboardSidebar';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth';

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  breadcrumbCurrent: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function DashboardLayout({
  title,
  subtitle,
  breadcrumbCurrent,
  headerAction,
  children,
}: DashboardLayoutProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.LOGIN);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <DashboardSidebar mobileOpen={sidebarOpen} onCloseMobile={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open workspace navigation"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-1.5 text-sm text-slate-500"
              >
                <Link to={ROUTES.HOME} className="hover:text-slate-900 whitespace-nowrap">
                  RoomSync
                </Link>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate font-medium text-slate-900">{breadcrumbCurrent}</span>
              </nav>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerAction ?? (
                <Button asChild size="sm" variant="outline">
                  <Link to={ROUTES.EXPLORE}>Explore Listings</Link>
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void handleSignOut()}
                className="hidden sm:inline-flex"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6">
            <DevelopmentModeBanner />
          </div>

          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>
              {subtitle ? <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p> : null}
            </div>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
