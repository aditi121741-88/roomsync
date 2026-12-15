import { Bookmark } from 'lucide-react';
import { SafeImage } from '@/components/common/SafeImage';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { PropertyListing } from '@/types/domain';
import {
  formatCurrencyINR,
  formatFurnishing,
  formatPropertyCategory,
} from '@/utils/formatters';

interface PropertyCardProps {
  property: PropertyListing;
  isSaved: boolean;
  onToggleSave: (propertyId: string) => void;
  onSelect: (property: PropertyListing) => void;
}

export function PropertyCard({
  property,
  isSaved,
  onToggleSave,
  onSelect,
}: PropertyCardProps) {
  const categoryLabel = formatPropertyCategory(property.category, property.rawPropertyType);
  const furnishingLabel = formatFurnishing(property.furnishing);

  const specParts: string[] = [];
  if (property.bedrooms !== null) {
    specParts.push(`${property.bedrooms} Bed`);
  }
  if (property.bathrooms !== null) {
    specParts.push(`${property.bathrooms} Bath`);
  }
  if (property.areaSqFt !== null && property.areaSqFt > 0) {
    specParts.push(`${property.areaSqFt} sq.ft`);
  }
  if (property.occupancyCapacity !== null && property.occupancyCapacity !== undefined) {
    specParts.push(`Capacity ${property.occupancyCapacity}`);
  }
  if (property.availableBeds !== null && property.availableBeds !== undefined) {
    specParts.push(`${property.availableBeds} beds available`);
  }
  if (furnishingLabel) {
    specParts.push(furnishingLabel);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors duration-150 hover:border-slate-300">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <SafeImage
          src={property.imageUrl ?? ''}
          alt={property.imageAlt}
          fallbackTitle={property.title}
          className="transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <button
          type="button"
          aria-label={isSaved ? `Remove ${property.title} from saved` : `Save ${property.title}`}
          aria-pressed={isSaved}
          onClick={() => onToggleSave(property.id)}
          className={cn(
            'absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer',
            isSaved
              ? 'border-blue-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-white hover:text-slate-900',
          )}
        >
          <Bookmark className={cn('h-4 w-4', isSaved && 'fill-current')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span>
              {property.locality}, {property.city}
            </span>
            {categoryLabel ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{categoryLabel}</span>
              </>
            ) : null}
            {property.isDevelopmentFixture ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-teal-700">Sample fixture</span>
              </>
            ) : null}
          </p>

          <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-900">
            {property.title}
          </h3>

          {specParts.length > 0 ? (
            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 tabular-nums">
              {specParts.map((part, index) => (
                <span key={part} className="inline-flex items-center gap-1.5">
                  {index > 0 ? <span aria-hidden="true">·</span> : null}
                  <span>{part}</span>
                </span>
              ))}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            {property.monthlyRent !== null ? (
              <p className="text-lg font-bold tracking-tight text-slate-900 tabular-nums">
                {formatCurrencyINR(property.monthlyRent)}
                <span className="text-xs font-normal text-slate-500"> / mo</span>
              </p>
            ) : (
              <p className="text-sm font-medium text-slate-600">Rent on request</p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={() => onSelect(property)}>
            View details
          </Button>
        </div>
      </div>
    </article>
  );
}
