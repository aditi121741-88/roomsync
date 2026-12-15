import { Bookmark, MapPin } from 'lucide-react';
import { SafeImage } from '@/components/common/SafeImage';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { PropertyListing } from '@/types/domain';
import {
  formatCurrencyINR,
  formatFurnishing,
  formatPropertyCategory,
  formatVerificationStatus,
} from '@/utils/formatters';

interface PropertyDetailDialogProps {
  property: PropertyListing | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSaved: boolean;
  onToggleSave: (propertyId: string) => void;
}

export function PropertyDetailDialog({
  property,
  open,
  onOpenChange,
  isSaved,
  onToggleSave,
}: PropertyDetailDialogProps) {
  if (!property) return null;

  const categoryLabel = formatPropertyCategory(property.category, property.rawPropertyType);
  const furnishingLabel = formatFurnishing(property.furnishing);
  const verificationLabel = formatVerificationStatus(property.verificationState);

  const metrics: Array<{ label: string; value: string; numeric?: boolean }> = [];
  if (property.monthlyRent !== null) {
    metrics.push({
      label: 'Monthly Rent',
      value: formatCurrencyINR(property.monthlyRent),
      numeric: true,
    });
  }
  if (property.securityDeposit !== null) {
    metrics.push({
      label: 'Deposit',
      value: formatCurrencyINR(property.securityDeposit),
      numeric: true,
    });
  }
  if (furnishingLabel) {
    metrics.push({ label: 'Furnishing', value: furnishingLabel });
  }
  if (verificationLabel) {
    metrics.push({ label: 'Verification', value: verificationLabel });
  }
  if (property.occupancyCapacity !== null && property.occupancyCapacity !== undefined) {
    metrics.push({
      label: 'Capacity',
      value: `${property.occupancyCapacity}`,
      numeric: true,
    });
  }
  if (property.availableBeds !== null && property.availableBeds !== undefined) {
    metrics.push({
      label: 'Available Beds',
      value: `${property.availableBeds}`,
      numeric: true,
    });
  }
  if (property.availableFrom) {
    metrics.push({ label: 'Available From', value: property.availableFrom });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <p className="text-xs font-medium text-teal-700">
            {property.isDevelopmentFixture
              ? 'Development Fixture — Not a live booking listing'
              : property.verificationState === 'verified'
                ? 'Verified Property Record'
                : 'Property Listing'}
          </p>
          <DialogTitle className="text-xl">{property.title}</DialogTitle>
          <DialogDescription className="flex items-center gap-1.5 text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              {property.locality}, {property.city}
              {categoryLabel ? ` · ${categoryLabel}` : ''}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="aspect-[16/9] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
          <SafeImage
            src={property.imageUrl ?? ''}
            alt={property.imageAlt}
            fallbackTitle={property.title}
          />
        </div>

        {metrics.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <p className="text-xs text-slate-500">{metric.label}</p>
                <p
                  className={
                    metric.numeric
                      ? 'mt-0.5 font-semibold text-slate-900 tabular-nums'
                      : 'mt-0.5 font-semibold text-slate-900'
                  }
                >
                  {metric.value}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        {property.amenities.length > 0 ? (
          <div>
            <p className="text-xs font-semibold text-slate-800">Included Amenities</p>
            <p className="mt-1.5 text-sm text-slate-600">{property.amenities.join(' · ')}</p>
          </div>
        ) : null}

        <DialogFooter className="border-t border-slate-200 pt-4">
          <Button variant="outline" onClick={() => onToggleSave(property.id)}>
            <Bookmark className="h-4 w-4" />
            {isSaved ? 'Saved' : 'Save property'}
          </Button>
          <Button variant="default" onClick={() => onOpenChange(false)}>
            Close preview
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
