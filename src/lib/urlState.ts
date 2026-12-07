import { DESTINATIONS } from '../data/destinations';
import {
  Language,
  OriginId,
  TravelStyle,
  TripDuration,
  TripInput,
  Weekday,
} from '../types/planner';
import { getWeekdayFromIsoDate, parseIsoDateParts } from './planner';

export const DEFAULT_START_DATE = '2026-12-11';

export const DEFAULT_TRIP_INPUT: TripInput = {
  originId: 'dhaka',
  destinationId: null,
  budgetPerPerson: 4500,
  groupSize: 4,
  days: 2,
  nights: 1,
  travelStyle: 'balanced',
  startWeekday: 'Friday',
  startDate: DEFAULT_START_DATE,
  lang: 'en',
};

const VALID_ORIGINS = new Set<OriginId>(['dhaka', 'gopalganj', 'chattogram', 'khulna']);
const VALID_STYLES = new Set<TravelStyle>(['budget', 'balanced', 'comfort']);
const VALID_LANGS = new Set<Language>(['en', 'bn']);
const VALID_WEEKDAYS = new Set<Weekday>([
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]);

const LEGACY_DURATION_MAP: Record<TripDuration, { days: number; nights: number }> = {
  '1d': { days: 1, nights: 0 },
  '2d1n': { days: 2, nights: 1 },
  '3d2n': { days: 3, nights: 2 },
};

export function getTodayDhakaIsoDate(): string {
  const dhakaMs = Date.now() + 6 * 60 * 60 * 1000;
  return new Date(dhakaMs).toISOString().slice(0, 10);
}

export type AppSection = 'home' | 'explore' | 'hidden-gems' | 'food-guide' | 'roadmap';
const VALID_SECTIONS = new Set<AppSection>(['home', 'explore', 'hidden-gems', 'food-guide', 'roadmap']);

export function encodeTripToSearchParams(
  input: TripInput,
  trimDistant = false,
  section?: AppSection,
): URLSearchParams {
  const params = new URLSearchParams();
  if (!input.destinationId) {
    if (section && section !== 'home' && section !== 'roadmap') {
      params.set('view', section);
    }
    if (input.lang && input.lang !== 'en') {
      params.set('lang', input.lang);
    }
    return params;
  }

  params.set('from', input.originId);
  params.set('to', input.destinationId);
  params.set('budget', String(input.budgetPerPerson));
  params.set('group', String(input.groupSize));
  params.set('d', String(input.days));
  params.set('n', String(input.nights));
  params.set('style', input.travelStyle);
  if (input.startDate && parseIsoDateParts(input.startDate)) {
    params.set('date', input.startDate);
  }
  params.set('start', input.startWeekday);
  if (section && section !== 'roadmap') {
    params.set('view', section);
  }
  if (input.lang && input.lang !== 'en') {
    params.set('lang', input.lang);
  }
  if (trimDistant) {
    params.set('trim', '1');
  }
  return params;
}

export function decodeTripFromSearchParams(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
  defaultStartDate = DEFAULT_START_DATE,
): { input: TripInput; trimDistant: boolean; initialSection: AppSection } {
  const get = (key: string): string | undefined => {
    if (params instanceof URLSearchParams) {
      return params.get(key) ?? undefined;
    }
    const raw = params[key];
    return Array.isArray(raw) ? raw[0] : raw;
  };

  const rawFrom = get('from') as OriginId | undefined;
  const rawTo = get('to');
  const rawBudget = Number(get('budget'));
  const rawGroup = Number(get('group'));
  const rawD = Number(get('d'));
  const rawN = Number(get('n'));
  const rawLegacyDays = get('days') as TripDuration | undefined;
  const rawStyle = get('style') as TravelStyle | undefined;
  const rawDate = get('date');
  const rawStart = get('start') as Weekday | undefined;
  const rawLang = get('lang') as Language | undefined;
  const rawView = get('view') as AppSection | undefined;
  const trimDistant = get('trim') === '1';

  let days = DEFAULT_TRIP_INPUT.days;
  let nights = DEFAULT_TRIP_INPUT.nights;

  if (Number.isFinite(rawD) && rawD >= 1 && rawD <= 7) {
    days = Math.round(rawD);
    nights =
      Number.isFinite(rawN) && rawN >= 0 && rawN <= 7
        ? Math.round(rawN)
        : Math.max(0, days - 1);
  } else if (rawLegacyDays && rawLegacyDays in LEGACY_DURATION_MAP) {
    days = LEGACY_DURATION_MAP[rawLegacyDays].days;
    nights = LEGACY_DURATION_MAP[rawLegacyDays].nights;
  }

  const validDate = rawDate && parseIsoDateParts(rawDate) ? rawDate : undefined;
  const fallbackDate = parseIsoDateParts(defaultStartDate)
    ? defaultStartDate
    : DEFAULT_START_DATE;

  let startDate: string | undefined = validDate ?? fallbackDate;
  let startWeekday: Weekday = getWeekdayFromIsoDate(startDate);

  if (!validDate && rawStart && VALID_WEEKDAYS.has(rawStart)) {
    startWeekday = rawStart;
    startDate = undefined;
  }

  const destinationId = rawTo && rawTo in DESTINATIONS ? rawTo : null;
  const initialSection: AppSection =
    rawView && VALID_SECTIONS.has(rawView) && (rawView !== 'roadmap' || destinationId !== null)
      ? rawView
      : destinationId
        ? 'roadmap'
        : 'home';

  return {
    input: {
      originId: rawFrom && VALID_ORIGINS.has(rawFrom) ? rawFrom : DEFAULT_TRIP_INPUT.originId,
      destinationId,
      budgetPerPerson:
        Number.isFinite(rawBudget) && rawBudget >= 500 && rawBudget <= 100000
          ? Math.round(rawBudget)
          : DEFAULT_TRIP_INPUT.budgetPerPerson,
      groupSize:
        Number.isFinite(rawGroup) && rawGroup >= 1 && rawGroup <= 30
          ? Math.round(rawGroup)
          : DEFAULT_TRIP_INPUT.groupSize,
      days,
      nights,
      travelStyle:
        rawStyle && VALID_STYLES.has(rawStyle) ? rawStyle : DEFAULT_TRIP_INPUT.travelStyle,
      startWeekday,
      startDate,
      lang: rawLang && VALID_LANGS.has(rawLang) ? rawLang : DEFAULT_TRIP_INPUT.lang,
    },
    trimDistant,
    initialSection,
  };
}
