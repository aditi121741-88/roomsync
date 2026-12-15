import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEYS = {
  properties: 'roomsync_phase1_saved_properties',
  flatmates: 'roomsync_phase1_saved_flatmates',
} as const;

function readIdList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function useSavedItems() {
  const [savedPropertyIds, setSavedPropertyIds] = useState<string[]>(() =>
    readIdList(STORAGE_KEYS.properties),
  );
  const [savedFlatmateIds, setSavedFlatmateIds] = useState<string[]>(() =>
    readIdList(STORAGE_KEYS.flatmates),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.properties, JSON.stringify(savedPropertyIds));
    } catch {
      // Ignore storage quota restrictions in private browsing
    }
  }, [savedPropertyIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.flatmates, JSON.stringify(savedFlatmateIds));
    } catch {
      // Ignore storage quota restrictions in private browsing
    }
  }, [savedFlatmateIds]);

  const toggleSavedProperty = useCallback((propertyId: string) => {
    setSavedPropertyIds((prev) =>
      prev.includes(propertyId) ? prev.filter((id) => id !== propertyId) : [...prev, propertyId],
    );
  }, []);

  const toggleSavedFlatmate = useCallback((flatmateId: string) => {
    setSavedFlatmateIds((prev) =>
      prev.includes(flatmateId) ? prev.filter((id) => id !== flatmateId) : [...prev, flatmateId],
    );
  }, []);

  const clearAllSaved = useCallback(() => {
    setSavedPropertyIds([]);
    setSavedFlatmateIds([]);
  }, []);

  return {
    savedPropertyIds,
    savedFlatmateIds,
    toggleSavedProperty,
    toggleSavedFlatmate,
    clearAllSaved,
  };
}
