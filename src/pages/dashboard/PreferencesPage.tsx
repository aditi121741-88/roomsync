import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/primitives';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  lifestylePreferencesSchema,
  type LifestylePreferencesValues,
} from '@/schemas/filters.schema';
import { SUPPORTED_CITIES } from '@/constants/locations';

export default function PreferencesPage() {
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LifestylePreferencesValues>({
    resolver: zodResolver(lifestylePreferencesSchema),
    defaultValues: {
      preferredCity: 'Bengaluru',
      maxMonthlyBudget: 24000,
      sleepSchedule: 'flexible',
      cleanliness: 'structured',
      workMode: 'hybrid',
      smokingAllowed: false,
      petsFriendly: true,
    },
  });

  const onSubmit = (values: LifestylePreferencesValues) => {
    setSavedNotice(
      `Validated locally for ${values.preferredCity} (max ₹${values.maxMonthlyBudget.toLocaleString('en-IN')}/mo). FastAPI persistence connects in Phase 2.`,
    );
  };

  return (
    <DashboardLayout
      title="Preference Management"
      subtitle="Validated lifestyle and budget preferences shell for Phase 2 Scikit-learn matching."
      breadcrumbCurrent="Preferences"
    >
      <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        {savedNotice ? (
          <div
            role="status"
            className="mb-6 flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <p>{savedNotice}</p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Preferred City</Label>
              <Controller
                control={control}
                name="preferredCity"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Preferred city">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_CITIES.map((city) => (
                        <SelectItem key={city} value={city}>
                          {city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.preferredCity ? (
                <p className="text-xs text-red-600">{errors.preferredCity.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pref-budget">Max Monthly Budget (₹)</Label>
              <Input
                id="pref-budget"
                type="number"
                {...register('maxMonthlyBudget', { valueAsNumber: true })}
              />
              {errors.maxMonthlyBudget ? (
                <p className="text-xs text-red-600">{errors.maxMonthlyBudget.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Sleep Schedule</Label>
              <Controller
                control={control}
                name="sleepSchedule"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Sleep schedule">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="early_bird">Early riser</SelectItem>
                      <SelectItem value="flexible">Flexible schedule</SelectItem>
                      <SelectItem value="night_owl">Night owl</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Cleanliness Standard</Label>
              <Controller
                control={control}
                name="cleanliness"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Cleanliness standard">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="structured">Structured & tidy</SelectItem>
                      <SelectItem value="balanced">Balanced upkeep</SelectItem>
                      <SelectItem value="relaxed">Relaxed routine</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Work / Study Mode</Label>
              <Controller
                control={control}
                name="workMode"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Work mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="remote">Remote work</SelectItem>
                      <SelectItem value="hybrid">Hybrid schedule</SelectItem>
                      <SelectItem value="on_site">On-site work</SelectItem>
                      <SelectItem value="student">University / research</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="pref-smoking">Smoking Allowed</Label>
                <p className="text-xs text-slate-500">Indicate whether smoking inside or on balconies is acceptable.</p>
              </div>
              <Controller
                control={control}
                name="smokingAllowed"
                render={({ field }) => (
                  <Switch
                    id="pref-smoking"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="pref-pets">Pet-Friendly</Label>
                <p className="text-xs text-slate-500">Indicate comfort living in a pet-friendly residence.</p>
              </div>
              <Controller
                control={control}
                name="petsFriendly"
                render={({ field }) => (
                  <Switch
                    id="pref-pets"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <Button type="submit" variant="primary">
              Validate preferences
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
