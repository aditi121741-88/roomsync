import { RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ENV_CONFIG } from '@/constants/env';
import { SUPPORTED_CITIES } from '@/constants/locations';
import type { FurnishingType, PropertyCategory, PropertySortOption } from '@/types/domain';

interface PropertyFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  city: string;
  onCityChange: (value: string) => void;
  locality: string;
  onLocalityChange: (value: string) => void;
  availableLocalities: string[];
  category: PropertyCategory | 'all';
  onCategoryChange: (value: PropertyCategory | 'all') => void;
  furnishing: FurnishingType | 'all';
  onFurnishingChange: (value: FurnishingType | 'all') => void;
  minBudgetInput: string;
  onMinBudgetChange: (value: string) => void;
  maxBudgetInput: string;
  onMaxBudgetChange: (value: string) => void;
  sort: PropertySortOption;
  onSortChange: (value: PropertySortOption) => void;
  budgetRangeError: string | null;
  totalMatched: number;
  isLoading: boolean;
  onReset: () => void;
}

export function PropertyFilterBar({
  query,
  onQueryChange,
  city,
  onCityChange,
  locality,
  onLocalityChange,
  availableLocalities,
  category,
  onCategoryChange,
  furnishing,
  onFurnishingChange,
  minBudgetInput,
  onMinBudgetChange,
  maxBudgetInput,
  onMaxBudgetChange,
  sort,
  onSortChange,
  budgetRangeError,
  totalMatched,
  isLoading,
  onReset,
}: PropertyFilterBarProps) {
  return (
    <section
      aria-label="Accommodation filters"
      className="mt-6 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="explore-search">Search</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="explore-search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Title, locality, amenity..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>City</Label>
          <Select value={city} onValueChange={onCityChange}>
            <SelectTrigger aria-label="City filter">
              <SelectValue placeholder="All cities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All cities</SelectItem>
              {SUPPORTED_CITIES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Locality</Label>
          <Select value={locality} onValueChange={onLocalityChange}>
            <SelectTrigger aria-label="Locality filter">
              <SelectValue placeholder="All localities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All localities</SelectItem>
              {availableLocalities.map((loc) => (
                <SelectItem key={loc} value={loc}>
                  {loc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select
            value={category}
            onValueChange={(val) => onCategoryChange(val as PropertyCategory | 'all')}
          >
            <SelectTrigger aria-label="Property category filter">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="entire_flat">Entire Flat</SelectItem>
              <SelectItem value="private_room">Private Room</SelectItem>
              <SelectItem value="shared_room">Shared Room</SelectItem>
              <SelectItem value="pg">PG Accommodation</SelectItem>
              <SelectItem value="coliving">Co-Living</SelectItem>
              <SelectItem value="studio">Studio</SelectItem>
              <SelectItem value="shared_apartment">Shared Apartment</SelectItem>
              <SelectItem value="co_living">Co-Living Suite</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Furnishing</Label>
          <Select
            value={furnishing}
            onValueChange={(val) => onFurnishingChange(val as FurnishingType | 'all')}
          >
            <SelectTrigger aria-label="Furnishing filter">
              <SelectValue placeholder="Any furnishing" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any furnishing</SelectItem>
              <SelectItem value="fully_furnished">Fully Furnished</SelectItem>
              <SelectItem value="semi_furnished">Semi-Furnished</SelectItem>
              <SelectItem value="unfurnished">Unfurnished</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="min-budget">Min Rent (₹/mo)</Label>
          <Input
            id="min-budget"
            type="number"
            min={0}
            step={1000}
            value={minBudgetInput}
            onChange={(e) => onMinBudgetChange(e.target.value)}
            placeholder="e.g. 12000"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="max-budget">Max Rent (₹/mo)</Label>
          <Input
            id="max-budget"
            type="number"
            min={0}
            step={1000}
            value={maxBudgetInput}
            onChange={(e) => onMaxBudgetChange(e.target.value)}
            placeholder="e.g. 30000"
          />
        </div>

        <div className="space-y-1.5">
          <Label>Sort Order</Label>
          <Select
            value={sort}
            onValueChange={(val) => onSortChange(val as PropertySortOption)}
          >
            <SelectTrigger aria-label="Sort properties">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="rent_asc">Rent: Low to High</SelectItem>
              <SelectItem value="rent_desc">Rent: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {budgetRangeError ? (
        <p role="alert" className="mt-3 text-xs font-medium text-red-600">
          {budgetRangeError}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
        <p className="tabular-nums">
          {isLoading
            ? ENV_CONFIG.developmentMockMode
              ? 'Loading sample fixtures...'
              : 'Loading live listings...'
            : ENV_CONFIG.developmentMockMode
              ? `${totalMatched} sample listings matched`
              : `${totalMatched} listings matched`}
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset filters
        </Button>
      </div>
    </section>
  );
}
