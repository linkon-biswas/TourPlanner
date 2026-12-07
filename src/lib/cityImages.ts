import { DestinationId } from '../types/planner';

const CITY_IMAGE_MAP: Record<string, string> = {
  rajshahi: '/images/city-rajshahi.jpg',
  sylhet: '/images/hills-tea.jpg',
  'coxs-bazar': '/images/city-coxs-bazar.jpg',
  bandarban: '/images/city-bandarban.jpg',
  sajek: '/images/city-sajek.jpg',
  srimangal: '/images/city-srimangal.jpg',
  rangamati: '/images/city-rangamati.jpg',
  kuakata: '/images/city-kuakata.jpg',
  'saint-martin': '/images/city-saint-martin.jpg',
  sundarbans: '/images/city-sundarbans.jpg',
  bogura: '/images/city-bogura.jpg',
  'dhaka-city': '/images/city-dhaka.jpg',
  'chattogram-city': '/images/city-chattogram.jpg',
  dinajpur: '/images/bengal-heritage.jpg',
  cumilla: '/images/city-cumilla.jpg',
  netrokona: '/images/city-netrokona.jpg',
  barishal: '/images/city-barishal.jpg',
  kushtia: '/images/city-kushtia.jpg',
  tetulia: '/images/city-tetulia.jpg',
};

/**
 * Returns the dedicated landmark/landscape photograph for each Bangladesh destination.
 */
export function getCityImage(destinationId: DestinationId): string {
  return CITY_IMAGE_MAP[destinationId] ?? '/images/hero-river.jpg';
}
