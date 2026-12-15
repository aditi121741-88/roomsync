import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Lock,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { DevelopmentModeBanner } from '@/components/common/DevelopmentModeBanner';
import { EmptyState } from '@/components/common/EmptyState';
import { PropertyCardSkeleton } from '@/components/common/LoadingSkeletons';
import { SafeImage } from '@/components/common/SafeImage';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyDetailDialog } from '@/components/property/PropertyDetailDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ENV_CONFIG } from '@/constants/env';
import { SUPPORTED_CITIES } from '@/constants/locations';
import { ROUTES } from '@/constants/routes';
import { usePropertiesQuery } from '@/hooks/usePropertiesQuery';
import { useSavedItems } from '@/hooks/useSavedItems';
import { ApiError } from '@/services/api/client';
import type { PropertyFilters, PropertyListing } from '@/types/domain';

const FEATURED_PROPERTY_FILTERS: PropertyFilters = {
  query: '',
  city: 'all',
  locality: 'all',
  category: 'all',
  furnishing: 'all',
  sort: 'recommended',
  page: 1,
  pageSize: 3,
};

const HOW_IT_WORKS_STEPS = [
  {
    number: '01.',
    title: 'Define your space and routine',
    description:
      'Set your city, monthly budget ceiling, furnishing expectations, sleep rhythm, and shared-living preferences.',
  },
  {
    number: '02.',
    title: 'Explore curated rooms and flatmates',
    description:
      'Filter verified-ready accommodation listings alongside structured flatmate profiles without noisy classifieds clutter.',
  },
  {
    number: '03.',
    title: 'Review transparent match reasoning',
    description:
      'In Phase 2, Scikit-learn compatibility models and FastAPI-hosted Gemini explanations surface why a home or flatmate fits.',
  },
];

const FEATURE_HIGHLIGHTS = [
  {
    icon: Compass,
    title: 'Structured Property Discovery',
    description:
      'Filter by city, locality, monthly budget, category, and furnishing status with clean pricing breakdowns.',
  },
  {
    icon: Users,
    title: 'Lifestyle Compatibility Modeling',
    description:
      'Match on sleep schedule, work mode, cleanliness standards, and guest norms rather than guesswork.',
  },
  {
    icon: MessageSquare,
    title: 'FastAPI AI Assistant Shell',
    description:
      'Prepared frontend interface for natural-language housing queries routed securely through FastAPI to Gemini.',
  },
  {
    icon: ShieldCheck,
    title: 'Verification & Trust Architecture',
    description:
      'Dedicated identity and property verification workflows backed by Supabase Auth and moderation queues.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);
  const { savedPropertyIds, toggleSavedProperty } = useSavedItems();

  const {
    data: featuredData,
    isLoading: isFeaturedLoading,
    isError: isFeaturedError,
    error: featuredError,
    refetch: refetchFeatured,
  } = usePropertiesQuery(FEATURED_PROPERTY_FILTERS, 0);
  const featuredProperties = featuredData?.items ?? [];

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim());
    }
    if (selectedCity !== 'all') {
      params.set('city', selectedCity);
    }
    const qs = params.toString();
    navigate(qs ? `${ROUTES.EXPLORE}?${qs}` : ROUTES.EXPLORE);
  };

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wide text-teal-700">
                RoomSync Accommodation & Flatmate Platform
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-slate-900 text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.08 }}
              >
                Find your space. Match your lifestyle.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Discover suitable accommodation and compatible flatmates through intelligent,
                personalized recommendations.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="primary">
                  <Link to={ROUTES.EXPLORE}>
                    Explore Accommodation
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to={ROUTES.FLATMATE_DISCOVERY}>Find Flatmates</Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <SafeImage
                  src="/src/assets/images/hero_coliving_apartment_1796181269480.jpg"
                  alt="Sunlit modern co-living apartment living room with floor-to-ceiling windows"
                  fallbackTitle="RoomSync Co-Living Space"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width Search Entry Point */}
          <form
            onSubmit={handleSearchSubmit}
            aria-label="Quick accommodation search"
            className="mt-10 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12 sm:items-center"
          >
            <div className="relative sm:col-span-6">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search locality, studio, private room, or amenity..."
                aria-label="Search accommodation"
                className="bg-white pl-10"
              />
            </div>
            <div className="sm:col-span-3">
              <Select value={selectedCity} onValueChange={setSelectedCity}>
                <SelectTrigger aria-label="Select city" className="bg-white">
                  <SelectValue placeholder="All cities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All cities</SelectItem>
                  {SUPPORTED_CITIES.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" variant="default" className="w-full">
                Search spaces
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* Accommodation Discovery Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-6">
          <DevelopmentModeBanner context="Landing showcase uses isolated Phase 1 sample fixtures." />
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Featured Accommodation Preview
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Explore studios, private rooms, and shared residences structured for transparent
              comparison.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to={ROUTES.EXPLORE}>
              View all listings
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {isFeaturedLoading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <PropertyCardSkeleton key={index} />
            ))}
          </div>
        ) : isFeaturedError ? (
          <div className="mt-8 rounded-xl border border-red-200 bg-white p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Unable to load live listings from FastAPI
            </h3>
            <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600">
              {featuredError instanceof Error
                ? featuredError.message
                : 'Unexpected API error while querying FastAPI.'}
            </p>
            <div className="mx-auto mt-4 max-w-xl rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left font-mono text-xs text-slate-700">
              <div>
                <span className="font-semibold text-slate-900">Endpoint:</span>{' '}
                {featuredError instanceof ApiError && featuredError.endpoint
                  ? `${featuredError.method ?? 'GET'} ${featuredError.endpoint}`
                  : `GET ${ENV_CONFIG.apiBaseUrl}/properties`}
              </div>
              <div className="mt-1">
                <span className="font-semibold text-slate-900">Status:</span>{' '}
                {featuredError instanceof ApiError
                  ? featuredError.status > 0
                    ? `HTTP ${featuredError.status} (${featuredError.code})`
                    : featuredError.code
                  : 'UNKNOWN_ERROR'}
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Button onClick={() => void refetchFeatured()} variant="outline">
                Retry request
              </Button>
              <Button onClick={() => navigate(ROUTES.EXPLORE)} variant="ghost">
                Open Explore Page
              </Button>
            </div>
          </div>
        ) : featuredProperties.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={Compass}
              title="No property listings available"
              description={
                ENV_CONFIG.developmentMockMode
                  ? 'No Phase 1 sample fixtures are available for preview.'
                  : 'FastAPI responded with 0 property listings.'
              }
              actionLabel="Open Explore Page"
              onAction={() => navigate(ROUTES.EXPLORE)}
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved={savedPropertyIds.includes(property.id)}
                onToggleSave={toggleSavedProperty}
                onSelect={setSelectedProperty}
              />
            ))}
          </div>
        )}
      </section>

      {/* Flatmate Matching Introduction */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <SafeImage
                  src="/src/assets/images/flatmate_community_scene_1796181271466.jpg"
                  alt="Two flatmates conversing over morning coffee at a sunlit shared kitchen island"
                  fallbackTitle="Flatmate Lifestyle Matching"
                />
              </div>
            </div>

            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold text-teal-700">Flatmate Compatibility</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                Compatible living starts with daily habits, not random group chats.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                RoomSync structures the practical details that decide whether a shared flat
                works—sleep schedules, remote-work hours, cleanliness expectations, and move-in
                windows—before you commit to a lease.
              </p>

              <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-semibold text-slate-900">Routine Alignment</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-slate-600">
                    Early risers, flexible schedules, and quiet study or remote-work hours.
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-slate-900">Clear Shared Norms</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-slate-600">
                    Upfront preferences on guests, pets, smoking, and shared kitchen upkeep.
                  </dd>
                </div>
              </dl>

              <div className="mt-7">
                <Button asChild variant="teal">
                  <Link to={ROUTES.FLATMATE_DISCOVERY}>
                    Browse Flatmate Profiles
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How RoomSync Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How RoomSync works
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            A calm three-step workflow linking user preferences, structured discovery, and Phase 2
            intelligent ranking.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div
              key={step.number}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <p className="font-mono text-sm font-medium text-blue-800">{step.number}</p>
              <h3 className="mt-3 text-base font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AI Recommendation & Trust Architecture */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-7 lg:col-span-7">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-blue-900">
                <Sparkles className="h-4 w-4 text-teal-700" />
                <span>AI & ML Recommendation Architecture (Phase 2 Target)</span>
              </div>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Server-side intelligence with transparent explanations
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                RoomSync separates presentation from computation. In Phase 2, our Python FastAPI
                backend will compute Scikit-learn similarity vectors across structured lifestyle
                traits and route natural-language queries through Google Gemini—never exposing API
                keys or model logic inside the browser.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild variant="default" size="sm">
                  <Link to={ROUTES.ASSISTANT}>Preview AI Assistant Shell</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to={ROUTES.RECOMMENDATIONS}>View Recommendations Shell</Link>
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-900 p-7 text-slate-100 lg:col-span-5">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-teal-300">
                <Lock className="h-4 w-4" />
                <span>Trust & Verification Foundation</span>
              </div>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-white">
                Identity & listing checks built into the schema
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Authentication uses Supabase Auth while property documents and moderation queues
                prepare for verified host badges and safe student or early-career co-living.
              </p>
              <div className="mt-6">
                <Button
                  asChild
                  size="sm"
                  className="bg-white text-slate-900 hover:bg-slate-100"
                >
                  <Link to={ROUTES.VERIFICATION}>Open Verification Shell</Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Platform Feature Highlights */}
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURE_HIGHLIGHTS.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-900">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Conversion Strip */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Ready to explore the Phase 1 workspace?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Review accommodation filters, flatmate profiles, or configure your lifestyle shell.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline">
              <Link to={ROUTES.PREFERENCES}>
                <SlidersHorizontal className="h-4 w-4" />
                Set Preferences
              </Link>
            </Button>
            <Button asChild variant="primary">
              <Link to={ROUTES.REGISTER}>Create Account</Link>
            </Button>
          </div>
        </div>
      </section>

      <PropertyDetailDialog
        property={selectedProperty}
        open={Boolean(selectedProperty)}
        onOpenChange={(open) => {
          if (!open) setSelectedProperty(null);
        }}
        isSaved={selectedProperty ? savedPropertyIds.includes(selectedProperty.id) : false}
        onToggleSave={toggleSavedProperty}
      />
    </PublicLayout>
  );
}
