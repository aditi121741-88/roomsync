import { Layers, Lock, Server, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

const ARCHITECTURE_LAYERS = [
  {
    icon: Layers,
    layer: 'Frontend Presentation (Phase 1 Active)',
    stack: 'React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form, Zod',
    notes:
      'Modular UI components, strict validation schemas, isolated fixture mode, and typed REST API boundaries.',
  },
  {
    icon: Server,
    layer: 'Application Backend (Phase 2 Integration)',
    stack: 'Python, FastAPI, SQLAlchemy 2.x, Alembic, Pydantic',
    notes:
      'Authoritative business logic, listing workflows, verification rules, and /api/v1 REST contracts.',
  },
  {
    icon: Lock,
    layer: 'Data, Auth & Storage (Phase 2 Integration)',
    stack: 'Supabase PostgreSQL, Supabase Auth, Supabase Storage',
    notes:
      'Relational persistence and JWT-based authentication attached to FastAPI requests via Authorization headers.',
  },
  {
    icon: Sparkles,
    layer: 'AI & ML Services (Phase 2 Integration)',
    stack: 'Scikit-learn Compatibility Engine + Google Gemini via FastAPI',
    notes:
      'Server-side flatmate feature matching and conversational search orchestration without exposing secrets in the browser.',
  },
];

export default function AboutPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-8">
          <p className="text-xs font-semibold text-teal-700">Academic Minor Project Overview</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            About RoomSync
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
            RoomSync is an AI-powered accommodation discovery and flatmate compatibility platform
            designed to reduce guesswork for students and early-career professionals relocating to
            new cities. Phase 1 establishes the complete frontend architecture, route map, design
            system, and typed integration boundaries before connecting the Python FastAPI backend in
            Phase 2.
          </p>
        </div>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">Frozen Technology Architecture</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {ARCHITECTURE_LAYERS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.layer}
                  className="rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-900">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{item.layer}</h3>
                  </div>
                  <p className="mt-3 font-mono text-xs text-blue-800">{item.stack}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.notes}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-12 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">Phase 1 Integrity Commitments</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li>
              • All accommodation listings and compatibility scores shown in Phase 1 are clearly
              marked as isolated development fixtures.
            </li>
            <li>
              • No Gemini API keys, database passwords, or Supabase service-role secrets exist in
              frontend source files.
            </li>
            <li>
              • Dashboard, AI Assistant, Verification, and Admin routes render honest Phase 1 shells
              ready for Phase 2 FastAPI endpoints.
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="primary">
              <Link to={ROUTES.EXPLORE}>Explore Listings</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={ROUTES.DASHBOARD}>Open Dashboard Shell</Link>
            </Button>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
