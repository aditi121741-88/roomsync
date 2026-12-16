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
import type { FlatmateSortOption, SleepSchedule, WorkMode } from '@/types/domain';

interface FlatmateFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  city: string;
  onCityChange: (value: string) => void;
  workMode: WorkMode | 'all';
  onWorkModeChange: (value: WorkMode | 'all') => void;
  sleepSchedule: SleepSchedule | 'all';
  onSleepScheduleChange: (value: SleepSchedule | 'all') => void;
  maxBudgetInput: string;
  onMaxBudgetChange: (value: string) => void;
  sort: FlatmateSortOption;
  onSortChange: (value: FlatmateSortOption) => void;
  totalMatched: number;
  isLoading: boolean;
  onReset: () => void;
}

export function FlatmateFilterBar({
  query,
  onQueryChange,
  city,
  onCityChange,
  workMode,
  onWorkModeChange,
  sleepSchedule,
  onSleepScheduleChange,
  maxBudgetInput,
  onMaxBudgetChange,
  sort,
  onSortChange,
  totalMatched,
  isLoading,
  onReset,
}: FlatmateFilterBarProps) {
  return (
    <section
      aria-label="Flatmate filtering controls"
      className="mt-6 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="flatmate-search">Search</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="flatmate-search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Name, role, locality..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Preferred City</Label>
          <Select value={city} onValueChange={onCityChange}>
            <SelectTrigger aria-label="Preferred city filter">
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
          <Label>Work Mode</Label>
          <Select
            value={workMode}
            onValueChange={(val) => onWorkModeChange(val as WorkMode | 'all')}
          >
            <SelectTrigger aria-label="Work mode filter">
              <SelectValue placeholder="Any work mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any work mode</SelectItem>
              <SelectItem value="remote">Remote work</SelectItem>
              <SelectItem value="hybrid">Hybrid schedule</SelectItem>
              <SelectItem value="on_site">On-site work</SelectItem>
              <SelectItem value="student">University / research</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Sleep Routine</Label>
          <Select
            value={sleepSchedule}
            onValueChange={(val) => onSleepScheduleChange(val as SleepSchedule | 'all')}
          >
            <SelectTrigger aria-label="Sleep routine filter">
              <SelectValue placeholder="Any routine" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any routine</SelectItem>
              <SelectItem value="early_bird">Early riser</SelectItem>
              <SelectItem value="flexible">Flexible schedule</SelectItem>
              <SelectItem value="night_owl">Night owl</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="flatmate-budget">Max Budget (₹/mo)</Label>
          <Input
            id="flatmate-budget"
            type="number"
            min={0}
            step={1000}
            value={maxBudgetInput}
            onChange={(e) => onMaxBudgetChange(e.target.value)}
            placeholder="e.g. 25000"
          />
        </div>

        <div className="space-y-1.5">
          <Label>Sort Order</Label>
          <Select
            value={sort}
            onValueChange={(val) => onSortChange(val as FlatmateSortOption)}
          >
            <SelectTrigger aria-label="Sort flatmates">
              <SelectValue placeholder="Newest First" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="budget_asc">Budget: Low to High</SelectItem>
              <SelectItem value="budget_desc">Budget: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
        <p className="tabular-nums">
          {isLoading
            ? ENV_CONFIG.developmentMockMode
              ? 'Loading sample profiles...'
              : 'Loading live flatmate profiles...'
            : ENV_CONFIG.developmentMockMode
              ? `${totalMatched} sample flatmate profiles shown`
              : `${totalMatched} flatmate profiles matched`}
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset filters
        </Button>
      </div>
    </section>
  );
}
