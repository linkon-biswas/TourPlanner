import { ItineraryStop } from '../types/planner';

/**
 * Builds a clean Google Maps pin URL using exact coordinates (no API key required).
 */
export function getGoogleMapsPlaceUrl(stop: Pick<ItineraryStop, 'lat' | 'lng'>): string {
  return `https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lng}`;
}

/**
 * Builds a multi-stop Google Maps Directions URL for a list of stops in visit order (no API key required).
 */
export function getGoogleMapsRouteUrl(stops: ItineraryStop[]): string | null {
  if (stops.length === 0) return null;
  if (stops.length === 1) {
    return getGoogleMapsPlaceUrl(stops[0]);
  }

  const origin = `${stops[0].lat},${stops[0].lng}`;
  const destination = `${stops[stops.length - 1].lat},${stops[stops.length - 1].lng}`;
  const middle = stops.slice(1, -1).slice(0, 8);

  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
    travelmode: 'driving',
  });

  if (middle.length > 0) {
    params.set(
      'waypoints',
      middle.map((s) => `${s.lat},${s.lng}`).join('|'),
    );
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
