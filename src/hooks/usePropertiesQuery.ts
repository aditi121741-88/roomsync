import { useQuery } from '@tanstack/react-query';
import { fetchProperties } from '@/services/api/properties.service';
import type { PropertyFilters } from '@/types/domain';

export function usePropertiesQuery(filters: PropertyFilters, simulateDelayMs = 0) {
  return useQuery({
    queryKey: ['properties', filters, simulateDelayMs],
    queryFn: () => fetchProperties(filters, { simulateDelayMs }),
    retry: 1,
  });
}
