import { z } from 'zod';

export const lifestylePreferencesSchema = z.object({
  preferredCity: z.string().trim().min(2, 'Select a target city.'),
  maxMonthlyBudget: z
    .number({ message: 'Enter a valid monthly budget.' })
    .min(3000, 'Minimum budget must be at least ₹3,000.')
    .max(250000, 'Maximum budget cannot exceed ₹2,50,000.'),
  sleepSchedule: z.enum(['early_bird', 'flexible', 'night_owl']),
  cleanliness: z.enum(['structured', 'balanced', 'relaxed']),
  workMode: z.enum(['remote', 'hybrid', 'on_site', 'student']),
  smokingAllowed: z.boolean(),
  petsFriendly: z.boolean(),
});

export type LifestylePreferencesValues = z.infer<typeof lifestylePreferencesSchema>;
