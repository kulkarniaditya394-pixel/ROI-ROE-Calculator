/**
 * Dubai communities for the location selector.
 *
 * Structured as data, not UI strings, so V2 can attach per-area
 * benchmarks (average yields, price bands) without touching the
 * selector component. Adding a location = adding one entry here.
 */

export interface DubaiLocation {
  id: string;
  name: string;
  /** Broad zone used for grouping in the dropdown. */
  zone: 'Central' | 'Marina & Coast' | 'New Dubai' | 'Suburban' | 'Emerging';
}

export const DUBAI_LOCATIONS: readonly DubaiLocation[] = [
  // Central
  { id: 'downtown-dubai', name: 'Downtown Dubai', zone: 'Central' },
  { id: 'business-bay', name: 'Business Bay', zone: 'Central' },
  { id: 'difc', name: 'DIFC', zone: 'Central' },
  { id: 'city-walk', name: 'City Walk', zone: 'Central' },
  { id: 'za-abeel', name: 'Za\u2019abeel', zone: 'Central' },
  { id: 'al-wasl', name: 'Al Wasl', zone: 'Central' },

  // Marina & Coast
  { id: 'dubai-marina', name: 'Dubai Marina', zone: 'Marina & Coast' },
  { id: 'jbr', name: 'Jumeirah Beach Residence (JBR)', zone: 'Marina & Coast' },
  { id: 'palm-jumeirah', name: 'Palm Jumeirah', zone: 'Marina & Coast' },
  { id: 'bluewaters', name: 'Bluewaters Island', zone: 'Marina & Coast' },
  { id: 'emaar-beachfront', name: 'Emaar Beachfront', zone: 'Marina & Coast' },
  { id: 'dubai-harbour', name: 'Dubai Harbour', zone: 'Marina & Coast' },
  { id: 'la-mer', name: 'La Mer / Jumeirah', zone: 'Marina & Coast' },

  // New Dubai
  { id: 'jlt', name: 'Jumeirah Lakes Towers (JLT)', zone: 'New Dubai' },
  { id: 'jvc', name: 'Jumeirah Village Circle (JVC)', zone: 'New Dubai' },
  { id: 'jvt', name: 'Jumeirah Village Triangle (JVT)', zone: 'New Dubai' },
  { id: 'dubai-hills', name: 'Dubai Hills Estate', zone: 'New Dubai' },
  { id: 'al-barsha', name: 'Al Barsha', zone: 'New Dubai' },
  { id: 'motor-city', name: 'Motor City', zone: 'New Dubai' },
  { id: 'sports-city', name: 'Dubai Sports City', zone: 'New Dubai' },
  { id: 'studio-city', name: 'Dubai Studio City', zone: 'New Dubai' },
  { id: 'al-furjan', name: 'Al Furjan', zone: 'New Dubai' },
  { id: 'discovery-gardens', name: 'Discovery Gardens', zone: 'New Dubai' },

  // Suburban
  { id: 'arabian-ranches', name: 'Arabian Ranches', zone: 'Suburban' },
  { id: 'mirdif', name: 'Mirdif', zone: 'Suburban' },
  { id: 'town-square', name: 'Town Square', zone: 'Suburban' },
  { id: 'damac-hills', name: 'DAMAC Hills', zone: 'Suburban' },
  { id: 'mudon', name: 'Mudon', zone: 'Suburban' },
  { id: 'the-springs', name: 'The Springs & Meadows', zone: 'Suburban' },

  // Emerging
  { id: 'dubai-south', name: 'Dubai South', zone: 'Emerging' },
  { id: 'dubai-creek-harbour', name: 'Dubai Creek Harbour', zone: 'Emerging' },
  { id: 'meydan', name: 'Meydan / MBR City', zone: 'Emerging' },
  { id: 'dubailand', name: 'Dubailand', zone: 'Emerging' },
  { id: 'international-city', name: 'International City', zone: 'Emerging' },
  { id: 'silicon-oasis', name: 'Dubai Silicon Oasis', zone: 'Emerging' },
] as const;

export function getLocationById(id: string): DubaiLocation | undefined {
  return DUBAI_LOCATIONS.find((l) => l.id === id);
}

/** Case-insensitive substring search over location names. */
export function searchLocations(query: string): DubaiLocation[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...DUBAI_LOCATIONS];
  return DUBAI_LOCATIONS.filter((l) => l.name.toLowerCase().includes(q));
}
