import { useQuery } from '@tanstack/react-query';
import { fetchFlatmates } from '@/services/api/flatmates.service';
import type { FlatmateFilters } from '@/types/domain';

export function useFlatmatesQuery(filters: FlatmateFilters, simulateDelayMs = 0) {
  return useQuery({
    queryKey: ['flatmates', filters, simulateDelayMs],
    queryFn: () => fetchFlatmates(filters, { simulateDelayMs }),
    retry: 1,
  });
}
