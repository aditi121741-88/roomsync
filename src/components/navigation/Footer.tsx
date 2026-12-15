import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to={ROUTES.HOME} className="font-display text-lg font-bold text-slate-900">
              RoomSync
            </Link>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
              Find your space. Match your lifestyle. AI-assisted accommodation discovery and
              flatmate compatibility platform — Phase 1 Frontend Foundation.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900">Discovery</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to={ROUTES.EXPLORE} className="hover:text-slate-900">
                  Explore Accommodation
                </Link>
              </li>
              <li>
                <Link to={ROUTES.FLATMATE_DISCOVERY} className="hover:text-slate-900">
                  Find Flatmates
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ASSISTANT} className="hover:text-slate-900">
                  AI Assistant Shell
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ABOUT} className="hover:text-slate-900">
                  About RoomSync
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900">Workspace</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to={ROUTES.DASHBOARD} className="hover:text-slate-900">
                  User Dashboard
                </Link>
              </li>
              <li>
                <Link to={ROUTES.LOGIN} className="hover:text-slate-900">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to={ROUTES.REGISTER} className="hover:text-slate-900">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ADMIN} className="hover:text-slate-900">
                  Admin Console Shell
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} RoomSync Academic Project. Phase 1 Frontend Foundation.</p>
          <p>Architecture: React + Vite + Tailwind · FastAPI + Supabase + Gemini (Phase 2)</p>
        </div>
      </div>
    </footer>
  );
}
