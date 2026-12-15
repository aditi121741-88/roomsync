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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <p className="text-xs font-medium text-teal-700">
            {property.isDevelopmentFixture
              ? 'Phase 1 Development Fixture — Not a live booking listing'
              : 'Verified Property Record'}
          </p>
          <DialogTitle className="text-xl">{property.title}</DialogTitle>
          <DialogDescription className="flex items-center gap-1.5 text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>
              {property.locality}, {property.city} · {formatPropertyCategory(property.category)}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="aspect-[16/9] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
          <SafeImage
            src={property.imageUrl}
            alt={property.imageAlt}
            fallbackTitle={property.title}
          />
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Monthly Rent</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatCurrencyINR(property.monthlyRent)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Deposit</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatCurrencyINR(property.securityDeposit)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Furnishing</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatFurnishing(property.furnishing)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Verification</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatVerificationStatus(property.verificationState)}
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-800">Included Amenities</p>
          <p className="mt-1.5 text-sm text-slate-600">{property.amenities.join(' · ')}</p>
        </div>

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
