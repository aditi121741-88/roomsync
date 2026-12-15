import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600">
          <Compass className="h-6 w-6" />
        </div>
        <p className="font-mono text-xs font-medium text-blue-800">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The requested RoomSync route does not exist. Return to the landing page or explore
          available accommodations.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <Link to={ROUTES.HOME}>Back to Home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={ROUTES.EXPLORE}>Explore Listings</Link>
          </Button>
        </div>
      </div>
    </PublicLayout>
  );
}
