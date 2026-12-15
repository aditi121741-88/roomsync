import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PUBLIC_NAV_LINKS, ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth';
import { cn } from '@/lib/utils';

export function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, profile, authUser, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const displayName =
    profile?.fullName ||
    (typeof authUser?.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : null) ||
    authUser?.email ||
    'Account';

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      setMobileMenuOpen(false);
      navigate(ROUTES.LOGIN);
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <Link
          to={ROUTES.HOME}
          onClick={() => setMobileMenuOpen(false)}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-800 rounded-sm"
        >
          RoomSync
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          {PUBLIC_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b-2',
                  isActive
                    ? 'border-blue-800 text-slate-900'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Auth action on desktop + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {!isLoading && isAuthenticated ? (
            <div className="hidden md:flex items-center gap-2.5">
              <Button asChild size="sm" variant="outline">
                <Link to={ROUTES.DASHBOARD}>{displayName}</Link>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isSigningOut}
                onClick={() => void handleSignOut()}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" variant="default" className="hidden md:inline-flex">
              <Link to={ROUTES.LOGIN}>Sign in</Link>
            </Button>
          )}
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
              {!isLoading && isAuthenticated ? (
                <>
                  <Button asChild className="w-full" variant="outline">
                    <Link to={ROUTES.DASHBOARD} onClick={() => setMobileMenuOpen(false)}>
                      {displayName}
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    className="w-full"
                    variant="default"
                    disabled={isSigningOut}
                    onClick={() => void handleSignOut()}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </Button>
                </>
              ) : (
                <Button asChild className="w-full" variant="default">
                  <Link to={ROUTES.LOGIN} onClick={() => setMobileMenuOpen(false)}>
                    Sign in
                  </Link>
                </Button>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
