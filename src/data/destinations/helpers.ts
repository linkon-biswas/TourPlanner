import { OriginId, OriginRouteInfo } from '../../types/planner';

export function buildRoutes(
  fares: Record<OriginId, { km: number; hrs: number; budget: number; balanced: number; comfort: number; note: string }>,
): Record<OriginId, OriginRouteInfo> {
  const build = (originId: OriginId): OriginRouteInfo => {
    const f = fares[originId];
    return {
      originId,
      distanceKm: f.km,
      durationHours: f.hrs,
      modes: {
        budget: {
          label: 'Non-AC Bus / Shovon Train',
          roundTripPerPerson: f.budget,
          note: f.note,
        },
        balanced: {
          label: 'AC Coach / Snigdha Train',
          roundTripPerPerson: f.balanced,
          note: f.note,
        },
        comfort: {
          label: 'AC Sleeper / Private Transfer',
          roundTripPerPerson: f.comfort,
          note: f.note,
        },
      },
    };
  };

  return {
    dhaka: build('dhaka'),
    gopalganj: build('gopalganj'),
    chattogram: build('chattogram'),
    khulna: build('khulna'),
  };
}
