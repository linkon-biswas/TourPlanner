import { DESTINATIONS } from '../data/destinations';
import { ALERT_BN, CLUSTER_BN, DESTINATION_BN, SPOT_BN } from '../data/bnTranslations';
import { ORIGIN_CITIES } from '../data/origins';
import {
  BudgetHealth,
  CostSavingSuggestion,
  DayPlan,
  DestinationData,
  DestinationId,
  FoodSpot,
  GeneratedTripPlan,
  ItineraryStop,
  Language,
  SpotItem,
  SpotOverride,
  TimeSlot,
  TravelStyle,
  TripDuration,
  TripInput,
  Weekday,
} from '../types/planner';
import { UI_TEXT, translateWeekday } from './i18n';

const WEEKDAYS: Weekday[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const SLOT_ORDER: Record<TimeSlot, number> = {
  Morning: 1,
  Afternoon: 2,
  Evening: 3,
  Night: 4,
};

const SLOT_DEFAULT_TIMES: Record<TimeSlot, string[]> = {
  Morning: ['08:30 AM – 10:30 AM', '10:45 AM – 12:30 PM'],
  Afternoon: ['02:00 PM – 03:45 PM', '04:00 PM – 05:15 PM'],
  Evening: ['05:30 PM – 07:00 PM', '07:15 PM – 08:15 PM'],
  Night: ['08:30 PM – 09:45 PM', '10:00 PM – 10:45 PM'],
};

export function getDurationMeta(
  input: TripDuration | { days?: number; nights?: number; duration?: TripDuration },
): {
  daysCount: number;
  nightsCount: number;
  label: string;
} {
  if (typeof input === 'string') {
    switch (input) {
      case '1d':
        return { daysCount: 1, nightsCount: 0, label: '1 Day (Day Trip)' };
      case '2d1n':
        return { daysCount: 2, nightsCount: 1, label: '2 Days 1 Night' };
      case '3d2n':
        return { daysCount: 3, nightsCount: 2, label: '3 Days 2 Nights' };
    }
  }

  let daysCount = 2;
  let nightsCount = 1;

  if (typeof input.days === 'number' && Number.isFinite(input.days)) {
    daysCount = Math.max(1, Math.min(7, Math.round(input.days)));
    nightsCount =
      typeof input.nights === 'number' && Number.isFinite(input.nights)
        ? Math.max(0, Math.min(7, Math.round(input.nights)))
        : Math.max(0, daysCount - 1);
  } else if (input.duration) {
    return getDurationMeta(input.duration);
  }

  const dayLabel = daysCount === 1 ? '1 Day' : `${daysCount} Days`;
  const nightLabel = nightsCount === 1 ? '1 Night' : `${nightsCount} Nights`;
  const label = nightsCount === 0 ? `${dayLabel} (No Overnight)` : `${dayLabel} ${nightLabel}`;

  return { daysCount, nightsCount, label };
}

export function parseIsoDateParts(
  dateStr: string,
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function getWeekdayFromIsoDate(dateStr: string): Weekday {
  const parts = parseIsoDateParts(dateStr);
  if (!parts) return 'Friday';
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return WEEKDAYS[dt.getUTCDay()];
}

export function addDaysToIsoDate(dateStr: string, offsetDays: number): string | undefined {
  const parts = parseIsoDateParts(dateStr);
  if (!parts) return undefined;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + offsetDays));
  return dt.toISOString().slice(0, 10);
}

export function getWeekdayAtOffset(startWeekday: Weekday, offsetDays: number): Weekday {
  const idx = WEEKDAYS.indexOf(startWeekday);
  const safeIdx = idx === -1 ? 5 : idx;
  return WEEKDAYS[(safeIdx + offsetDays) % 7];
}

export function formatBdt(amount: number): string {
  const rounded = Math.round(amount);
  return `৳${rounded.toLocaleString('en-BD')}`;
}

export function calculateSharedFare(
  vehicleFareBdt: number,
  vehicleCapacity: number,
  groupSize: number,
): { perPerson: number; vehiclesNeeded: number } {
  if (vehicleFareBdt <= 0) {
    return { perPerson: 0, vehiclesNeeded: 0 };
  }
  const safeGroup = Math.max(1, groupSize);
  const safeCap = Math.max(1, vehicleCapacity);
  const vehiclesNeeded = Math.ceil(safeGroup / safeCap);
  const totalFare = vehicleFareBdt * vehiclesNeeded;
  const perPerson = Math.round(totalFare / safeGroup);
  return { perPerson, vehiclesNeeded };
}

function applySpotOverride(
  spot: SpotItem,
  overrides?: Record<string, SpotOverride>,
): SpotItem & { userReportedNote?: string } {
  const override = overrides?.[spot.id];
  if (!override) return spot;
  return {
    ...spot,
    entryFeeBdt:
      typeof override.entryFeeBdt === 'number' ? override.entryFeeBdt : spot.entryFeeBdt,
    offDays: override.offDays ?? spot.offDays,
    lastVerified: override.reportedAt,
    userReportedNote: override.statusNote,
  };
}

function selectSpots(
  destination: DestinationData,
  daysCount: number,
  trimDistant: boolean,
  overrides?: Record<string, SpotOverride>,
): { included: (SpotItem & { userReportedNote?: string })[]; skipped: SpotItem[] } {
  const allSpots = destination.spots.map((s) => applySpotOverride(s, overrides));
  const included: (SpotItem & { userReportedNote?: string })[] = [];
  const outskirtSkipped: (SpotItem & { userReportedNote?: string })[] = [];
  const durationSkipped: SpotItem[] = [];

  for (const spot of allSpots) {
    const fitsDuration =
      daysCount >= 3 ||
      (daysCount === 2 && (spot.minDuration === '1d' || spot.minDuration === '2d1n')) ||
      (daysCount === 1 && spot.minDuration === '1d');

    if (!fitsDuration) {
      durationSkipped.push(spot);
      continue;
    }

    const isOutskirt =
      typeof spot.isOutskirt === 'boolean'
        ? spot.isOutskirt
        : spot.priority === 3 ||
          (spot.estimatedVehicleFareBdt >= 250 && spot.vehicleType !== 'Walking');

    if (trimDistant && isOutskirt) {
      outskirtSkipped.push(spot);
    } else {
      included.push(spot);
    }
  }

  // Guarantee at least one core spot remains even for compact 2-spot towns
  if (included.length === 0 && outskirtSkipped.length > 0) {
    const kept = outskirtSkipped.shift();
    if (kept) included.push(kept);
  }

  return {
    included,
    skipped: [...outskirtSkipped, ...durationSkipped],
  };
}

function pickFoodSpot(
  destination: DestinationData,
  cluster: string,
  mealType: FoodSpot['mealType'],
  fallbackIndex: number,
): FoodSpot {
  const exact = destination.foodSpots.find(
    (f) => f.cluster === cluster && f.mealType === mealType,
  );
  if (exact) return exact;
  const byMeal = destination.foodSpots.find((f) => f.mealType === mealType);
  if (byMeal) return byMeal;
  return destination.foodSpots[fallbackIndex % destination.foodSpots.length];
}

function estimateDailyFoodPerPerson(
  destination: DestinationData,
  style: TravelStyle,
  dayNumber: number,
  daysCount: number,
  nightsCount: number,
): number {
  const avgMeal = (mealType: FoodSpot['mealType'], fallback: number) => {
    const match = destination.foodSpots.find((f) => f.mealType === mealType);
    return match ? match.pricePerPerson[style] : fallback;
  };

  const breakfast = avgMeal('Breakfast', style === 'budget' ? 95 : style === 'balanced' ? 160 : 280);
  const lunch = avgMeal('Lunch', style === 'budget' ? 185 : style === 'balanced' ? 330 : 580);
  const snack = avgMeal('Snack', style === 'budget' ? 100 : style === 'balanced' ? 170 : 260);
  const dinner = avgMeal('Dinner', style === 'budget' ? 190 : style === 'balanced' ? 340 : 620);

  const dinnerDays = Math.min(daysCount, Math.max(0, nightsCount));
  const includesDinner = dayNumber <= dinnerDays;
  return breakfast + lunch + snack + (includesDinner ? dinner : 0);
}

function buildDayPlans(
  destination: DestinationData,
  spots: (SpotItem & { userReportedNote?: string })[],
  daysCount: number,
  nightsCount: number,
  groupSize: number,
  style: TravelStyle,
  startWeekday: Weekday,
  startDate?: string,
  includeFoodStops = false,
): DayPlan[] {
  // Group spots by cluster in ascending clusterOrder
  const clusterMap = new Map<string, (SpotItem & { userReportedNote?: string })[]>();
  const sortedByCluster = [...spots].sort((a, b) => a.clusterOrder - b.clusterOrder);
  for (const spot of sortedByCluster) {
    const list = clusterMap.get(spot.cluster) ?? [];
    list.push(spot);
    clusterMap.set(spot.cluster, list);
  }
  const clusterGroups: Array<[string, (SpotItem & { userReportedNote?: string })[]]> =
    Array.from(clusterMap.entries());

  // Split large clusters so days stay balanced and no single cluster crowds out a multi-day trip
  while (
    clusterGroups.length < daysCount ||
    (daysCount >= 3 && clusterGroups.some(([, list]) => list.length >= 3))
  ) {
    let largestIdx = -1;
    let largestLen = 1;
    for (let i = 0; i < clusterGroups.length; i++) {
      if (clusterGroups[i][1].length > largestLen) {
        largestLen = clusterGroups[i][1].length;
        largestIdx = i;
      }
    }
    if (largestIdx === -1) break;
    const [clusterName, list] = clusterGroups[largestIdx];
    const mid = Math.ceil(list.length / 2);
    clusterGroups.splice(
      largestIdx,
      1,
      [clusterName, list.slice(0, mid)],
      [clusterName, list.slice(mid)],
    );
  }

  // Distribute groups sequentially across days balanced by spot count
  const dayClusters: Array<Array<[string, (SpotItem & { userReportedNote?: string })[]]>> =
    Array.from({ length: daysCount }, () => []);

  let groupIdx = 0;
  let remainingSpots = clusterGroups.reduce((sum, [, list]) => sum + list.length, 0);

  for (let d = 0; d < daysCount; d++) {
    const remainingDays = daysCount - d;
    if (d === daysCount - 1) {
      while (groupIdx < clusterGroups.length) {
        dayClusters[d].push(clusterGroups[groupIdx]);
        remainingSpots -= clusterGroups[groupIdx][1].length;
        groupIdx++;
      }
      break;
    }

    const targetForDay = Math.ceil(remainingSpots / remainingDays);
    let currentDaySpots = 0;

    while (groupIdx < clusterGroups.length) {
      const remainingGroupsAfterThis = clusterGroups.length - (groupIdx + 1);
      // Leave at least one group per remaining day when possible
      if (currentDaySpots > 0 && remainingGroupsAfterThis < remainingDays - 1) {
        break;
      }
      const nextLen = clusterGroups[groupIdx][1].length;
      if (currentDaySpots > 0 && currentDaySpots + nextLen > targetForDay) {
        break;
      }
      dayClusters[d].push(clusterGroups[groupIdx]);
      currentDaySpots += nextLen;
      remainingSpots -= nextLen;
      groupIdx++;
    }
  }

  let globalOrder = 1;
  const days: DayPlan[] = [];

  for (let d = 0; d < daysCount; d++) {
    const dayNumber = d + 1;
    const weekday = getWeekdayAtOffset(startWeekday, d);
    const dayDate = startDate ? addDaysToIsoDate(startDate, d) : undefined;
    const assignedClusters = dayClusters[d];
    const clusterNames = Array.from(new Set(assignedClusters.map(([name]) => name)));
    const daySpots = assignedClusters.flatMap(([, list]) => list);

    // Sort day's spots by slot order then clusterOrder
    daySpots.sort((a, b) => {
      const slotDiff = SLOT_ORDER[a.recommendedSlot] - SLOT_ORDER[b.recommendedSlot];
      return slotDiff !== 0 ? slotDiff : a.clusterOrder - b.clusterOrder;
    });

    const slotCounters: Record<TimeSlot, number> = {
      Morning: 0,
      Afternoon: 0,
      Evening: 0,
      Night: 0,
    };

    const stops: ItineraryStop[] = [];
    let dayLocalTransport = 0;
    let dayEntryFees = 0;

    for (const spot of daySpots) {
      const slotIdx = slotCounters[spot.recommendedSlot];
      slotCounters[spot.recommendedSlot] = slotIdx + 1;
      const timeRange =
        SLOT_DEFAULT_TIMES[spot.recommendedSlot][
          Math.min(slotIdx, SLOT_DEFAULT_TIMES[spot.recommendedSlot].length - 1)
        ];

      const { perPerson, vehiclesNeeded } = calculateSharedFare(
        spot.estimatedVehicleFareBdt,
        spot.vehicleCapacity,
        groupSize,
      );
      const isClosedOnVisitDay = spot.offDays.includes(weekday);

      const fareDetail =
        perPerson === 0
          ? 'Free / Walking'
          : `${spot.vehicleType} • ${formatBdt(perPerson)}/person (${formatBdt(
              spot.estimatedVehicleFareBdt * vehiclesNeeded,
            )} for ${groupSize} ${groupSize === 1 ? 'traveler' : 'friends'})`;

      dayLocalTransport += perPerson;
      dayEntryFees += spot.entryFeeBdt;

      stops.push({
        id: `day${dayNumber}-${spot.id}`,
        orderNumber: globalOrder++,
        dayNumber,
        weekday,
        slot: spot.recommendedSlot,
        timeRange,
        type: 'spot',
        spotId: spot.id,
        title: spot.name,
        subtitle: spot.banglaName,
        cluster: spot.cluster,
        lat: spot.lat,
        lng: spot.lng,
        entryFeePerPerson: spot.entryFeeBdt,
        localFarePerPerson: perPerson,
        localFareDetail: `${fareDetail}. ${spot.localTransportTip}`,
        accessTip: spot.localTransportTip,
        foodCostPerPerson: 0,
        openingHours: spot.openingHours,
        offDays: spot.offDays,
        isClosedOnVisitDay,
        seasonalNote: spot.seasonalNote,
        lastVerified: spot.lastVerified,
        statusBadge: isClosedOnVisitDay
          ? `Closed on ${weekday}!`
          : spot.statusTag ?? 'Open',
        highlights: spot.highlights,
        description: spot.description,
        userReportedNote: spot.userReportedNote,
        isHiddenGem: spot.isHiddenGem,
        sourceNote: spot.sourceNote,
      });
    }

    // Optional culinary stop only when includeFoodStops is explicitly enabled
    if (includeFoodStops) {
      const primaryCluster = clusterNames[0] ?? destination.spots[0].cluster;
      const lunchFood = pickFoodSpot(destination, primaryCluster, 'Lunch', d);
      const dinnerFood = pickFoodSpot(destination, primaryCluster, 'Dinner', d + 1);

      const includesNightMeal = dayNumber <= Math.min(daysCount, Math.max(0, nightsCount));
      const featuredFood = includesNightMeal && d % 2 === 1 ? dinnerFood : lunchFood;
      const foodSlot: TimeSlot = featuredFood.mealType === 'Dinner' ? 'Night' : 'Afternoon';
      const foodTime =
        featuredFood.mealType === 'Dinner' ? '08:15 PM – 09:30 PM' : '01:00 PM – 02:00 PM';

      stops.push({
        id: `day${dayNumber}-food-${featuredFood.id}`,
        orderNumber: globalOrder++,
        dayNumber,
        weekday,
        slot: foodSlot,
        timeRange: foodTime,
        type: 'food',
        title: featuredFood.name,
        subtitle: `${featuredFood.mealType} Highlight • ${featuredFood.area}`,
        cluster: featuredFood.cluster,
        lat: featuredFood.lat,
        lng: featuredFood.lng,
        entryFeePerPerson: 0,
        localFarePerPerson: 25,
        localFareDetail: 'Short Rickshaw / Easybike hop (~৳25/person).',
        foodCostPerPerson: featuredFood.pricePerPerson[style],
        foodRecommendation: featuredFood.specialty,
        description: featuredFood.note,
        statusBadge: `Est. ${formatBdt(featuredFood.pricePerPerson[style])}/person`,
        lastVerified: '2026-11-29',
      });
    }

    // Re-sort all stops on the day chronologically by slot then orderNumber
    stops.sort((a, b) => {
      const slotDiff = SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot];
      if (slotDiff !== 0) return slotDiff;
      if (a.type === 'food' && b.type !== 'food' && a.slot === 'Afternoon') return -1;
      if (b.type === 'food' && a.type !== 'food' && b.slot === 'Afternoon') return 1;
      return a.orderNumber - b.orderNumber;
    });

    stops.forEach((s, idx) => {
      s.orderNumber = idx + 1;
    });

    const dayFoodTotal = estimateDailyFoodPerPerson(
      destination,
      style,
      dayNumber,
      daysCount,
      nightsCount,
    );
    const dayCityHopBuffer = 50; // Base arrival/hotel rickshaw hop

    days.push({
      dayNumber,
      weekday,
      date: dayDate,
      title:
        daySpots.length === 0
          ? `Leisure, Local Markets & Cafe Hop`
          : dayNumber === 1
            ? `Arrival & ${clusterNames[0] ?? destination.name}`
            : dayNumber === daysCount
              ? `${clusterNames.join(' & ') || 'Morning Exploration'} & Departure`
              : `${clusterNames.join(' & ')} Exploration`,
      clusterSummary:
        clusterNames.length > 0 ? clusterNames.join(' • ') : `${destination.name} Leisure`,
      estimatedDaySpendPerPerson: dayFoodTotal + dayLocalTransport + dayCityHopBuffer + dayEntryFees,
      stops,
    });
  }

  return days;
}

export type ActiveTripInput = Omit<TripInput, 'destinationId'> & {
  destinationId: DestinationId;
};

export function generateTripPlan(
  rawInput: ActiveTripInput,
  options?: {
    trimDistant?: boolean;
    spotOverrides?: Record<string, SpotOverride>;
    includeFoodStops?: boolean;
    lang?: Language;
  },
): GeneratedTripPlan {
  const lang: Language = options?.lang ?? rawInput.lang ?? 'en';
  const { daysCount, nightsCount, label: durationLabel } = getDurationMeta(rawInput);

  const effectiveStartWeekday =
    rawInput.startDate && parseIsoDateParts(rawInput.startDate)
      ? getWeekdayFromIsoDate(rawInput.startDate)
      : rawInput.startWeekday;

  const input: ActiveTripInput = {
    ...rawInput,
    startWeekday: effectiveStartWeekday,
    days: daysCount,
    nights: nightsCount,
    budgetPerPerson: Math.max(500, Math.round(rawInput.budgetPerPerson)),
    groupSize: Math.max(1, Math.min(30, Math.round(rawInput.groupSize))),
  };

  const origin = ORIGIN_CITIES[input.originId];
  const baseDestination = DESTINATIONS[input.destinationId] ?? DESTINATIONS.rajshahi;
  const destination = lang === 'bn' ? localizeDestinationBn(baseDestination) : baseDestination;
  const route = destination.routesFromOrigin[input.originId];
  const transportMode = route.modes[input.travelStyle];

  const { included: selectedSpots, skipped: skippedSpots } = selectSpots(
    destination,
    daysCount,
    Boolean(options?.trimDistant),
    options?.spotOverrides,
  );

  const rawDays = buildDayPlans(
    destination,
    selectedSpots,
    daysCount,
    nightsCount,
    input.groupSize,
    input.travelStyle,
    input.startWeekday,
    input.startDate,
    Boolean(options?.includeFoodStops),
  );

  const days = lang === 'bn' ? localizeDaysBn(rawDays, destination) : rawDays;
  const localizedSkipped = lang === 'bn' ? skippedSpots.map(localizeSpotBn) : skippedSpots;

  // Cost category math (per person)
  const mainTransport = transportMode.roundTripPerPerson;
  const roomsNeeded =
    nightsCount === 0 ? 0 : Math.ceil(input.groupSize / destination.stay.maxGuestsPerRoom);
  const roomRate =
    input.travelStyle === 'budget'
      ? destination.stay.budgetPerNightRoom
      : input.travelStyle === 'balanced'
        ? destination.stay.balancedPerNightRoom
        : destination.stay.comfortPerNightRoom;
  const stay =
    nightsCount === 0
      ? 0
      : Math.round((nightsCount * roomsNeeded * roomRate) / input.groupSize);

  const food = days.reduce(
    (sum, day) =>
      sum +
      estimateDailyFoodPerPerson(
        destination,
        input.travelStyle,
        day.dayNumber,
        daysCount,
        nightsCount,
      ),
    0,
  );

  const localTransportFromStops = days.reduce(
    (sum, day) => sum + day.stops.reduce((s, stop) => s + stop.localFarePerPerson, 0),
    0,
  );
  const arrivalTransitBuffer = daysCount * 50;
  const localTransport = localTransportFromStops + arrivalTransitBuffer;

  const entryFees = days.reduce(
    (sum, day) => sum + day.stops.reduce((s, stop) => s + stop.entryFeePerPerson, 0),
    0,
  );

  const coreSubtotal = mainTransport + stay + food + localTransport + entryFees;
  const emergencyBuffer = Math.round(coreSubtotal * 0.1);
  const estimatedTotalPerPerson = coreSubtotal + emergencyBuffer;
  const estimatedTotalGroup = estimatedTotalPerPerson * input.groupSize;
  const userBudgetGroup = input.budgetPerPerson * input.groupSize;
  const differencePerPerson = input.budgetPerPerson - estimatedTotalPerPerson;

  let health: BudgetHealth = 'comfortable';
  let healthMessage = `Your budget covers all ${daysCount}-day costs comfortably, including a 10% (${formatBdt(emergencyBuffer)}/person) emergency buffer.`;

  if (differencePerPerson < 0) {
    if (input.budgetPerPerson >= coreSubtotal * 0.92) {
      health = 'tight';
      healthMessage = `Budget is tight by ${formatBdt(
        Math.abs(differencePerPerson),
      )}/person (including the 10% emergency buffer). Consider one quick tweak below to give your group breathing room.`;
    } else {
      health = 'insufficient';
      healthMessage = `Budget is short by ${formatBdt(
        Math.abs(differencePerPerson),
      )}/person for a ${durationLabel} ${input.travelStyle} trip. Apply one or more cost-saving options below.`;
    }
  }

  // Generate actionable cost-saving suggestions when tight/insufficient (or helpful optimization tips)
  const suggestions: CostSavingSuggestion[] = [];

  if (input.travelStyle !== 'budget') {
    const budgetTierPlan = estimateQuickTotal(
      { ...input, travelStyle: 'budget' },
      Boolean(options?.trimDistant),
      options?.spotOverrides,
    );
    const saving = Math.max(0, estimatedTotalPerPerson - budgetTierPlan);
    if (saving > 0) {
      suggestions.push({
        id: 'switch-budget-style',
        title: 'Switch to Budget / Backpacker Mode',
        description: `Use ${route.modes.budget.label} + shared standard guest houses & local diners.`,
        estimatedSavingPerPerson: saving,
        action: { type: 'set_style', value: 'budget' },
      });
    }
  }

  if (daysCount > 1 || nightsCount > 0) {
    const shorterDays = daysCount > 1 ? daysCount - 1 : 1;
    const shorterNights = Math.max(0, Math.min(nightsCount - 1, shorterDays - 1));
    const shorterInput: ActiveTripInput = {
      ...input,
      days: shorterDays,
      nights: shorterNights,
    };
    const shorterTotal = estimateQuickTotal(
      shorterInput,
      Boolean(options?.trimDistant),
      options?.spotOverrides,
    );
    const saving = Math.max(0, estimatedTotalPerPerson - shorterTotal);
    if (saving > 0) {
      suggestions.push({
        id: 'shorten-duration',
        title: `Shorten Trip to ${getDurationMeta(shorterInput).label}`,
        description:
          shorterNights === 0
            ? 'Cut hotel nights completely with an early-morning or overnight return trip.'
            : 'Trim 1 hotel night and 1 day of meals while keeping top highlights.',
        estimatedSavingPerPerson: saving,
        action: { type: 'set_duration', value: `${shorterDays}:${shorterNights}` },
      });
    }
  }

  if (!options?.trimDistant) {
    const trimmedTotal = estimateQuickTotal(input, true, options?.spotOverrides);
    const saving = Math.max(0, estimatedTotalPerPerson - trimmedTotal);
    if (saving >= 80) {
      suggestions.push({
        id: 'trim-distant-spots',
        title: 'Skip Distant Outskirt Spots',
        description:
          'Focus on core city/primary clusters to save reserve CNG/boat/jeep transfers.',
        estimatedSavingPerPerson: saving,
        action: { type: 'trim_distant', value: 'true' },
      });
    }
  }

  if (input.groupSize < 3) {
    const fourFriendStay =
      nightsCount === 0
        ? 0
        : Math.round((nightsCount * Math.ceil(4 / destination.stay.maxGuestsPerRoom) * roomRate) / 4);
    const stayDiff = Math.max(0, stay - fourFriendStay);
    if (stayDiff > 100 || input.groupSize === 1) {
      suggestions.push({
        id: 'invite-friends',
        title: 'Travel as a Group of 3–4 Friends',
        description:
          'Splitting hotel rooms, CNG autos, boats, and Chander Gari rides across 3–4 friends cuts per-person costs significantly.',
        estimatedSavingPerPerson: Math.max(250, stayDiff + 200),
      });
    }
  }

  return {
    input,
    origin,
    destination,
    transportModeLabel: transportMode.label,
    transportModeNote: transportMode.note,
    stayAreaNote:
      nightsCount === 0
        ? 'No overnight stay needed for a 1-day trip.'
        : destination.stay.areas[input.travelStyle],
    nightsCount,
    daysCount,
    roomsNeeded,
    budget: {
      mainTransport,
      stay,
      food,
      localTransport,
      entryFees,
      emergencyBuffer,
      estimatedTotalPerPerson,
      estimatedTotalGroup,
      userBudgetPerPerson: input.budgetPerPerson,
      userBudgetGroup,
      differencePerPerson,
    },
    health,
    healthMessage,
    suggestions,
    days,
    skippedSpots: localizedSkipped,
    activeAlerts: destination.alerts,
    foodRecommendations: destination.foodRecommendations ?? [],
  };
}

function localizeSpotBn(spot: SpotItem): SpotItem {
  const tr = SPOT_BN[spot.id];
  if (!tr) return spot;
  return {
    ...spot,
    name: tr.title,
    cluster: tr.cluster,
    description: tr.description,
    highlights: tr.highlights,
    openingHours: tr.openingHours,
    seasonalNote: tr.seasonalNote ?? spot.seasonalNote,
    statusTag: tr.statusTag ?? spot.statusTag,
  };
}

function localizeDestinationBn(dest: DestinationData): DestinationData {
  const destTr = DESTINATION_BN[dest.id];
  return {
    ...dest,
    tagline: destTr?.tagline ?? dest.tagline,
    region: destTr?.region ?? dest.region,
    bestSeason: destTr?.bestSeason ?? dest.bestSeason,
    spots: dest.spots.map(localizeSpotBn),
    alerts: dest.alerts.map((a) => {
      const aTr = ALERT_BN[a.id];
      return aTr ? { ...a, title: aTr.title, detail: aTr.detail } : a;
    }),
  };
}

function localizeDaysBn(days: DayPlan[], destination: DestinationData): DayPlan[] {
  const t = UI_TEXT.bn;
  return days.map((day) => {
    const clusterList = day.clusterSummary
      .split(' • ')
      .map((c) => CLUSTER_BN[c] ?? c);

    const localizedStops: ItineraryStop[] = day.stops.map((s) => {
      const tr = s.spotId ? SPOT_BN[s.spotId] : undefined;
      const bnWeekday = translateWeekday(day.weekday, 'bn', false);
      return {
        ...s,
        title: tr?.title ?? s.title,
        subtitle: undefined,
        cluster: tr?.cluster ?? CLUSTER_BN[s.cluster] ?? s.cluster,
        description: tr?.description ?? s.description,
        highlights: tr?.highlights ?? s.highlights,
        openingHours: tr?.openingHours ?? s.openingHours,
        seasonalNote: tr?.seasonalNote ?? s.seasonalNote,
        statusBadge: s.isClosedOnVisitDay
          ? `${bnWeekday} বন্ধ!`
          : tr?.statusTag ?? (s.statusBadge === 'Open' ? t.openStatus : s.statusBadge),
      };
    });

    const clusterStr = clusterList.join(' • ');
    let dayTitle = '';
    if (localizedStops.length === 0) {
      dayTitle = t.dayTitleLeisure;
    } else if (day.dayNumber === 1) {
      dayTitle = `${t.dayTitleArrival} ${clusterList[0] ?? destination.banglaName}`;
    } else if (day.dayNumber === days.length) {
      dayTitle = `${clusterList.join(' ও ') || t.dayTitleMorningDefault} ${t.dayTitleDepartureSuffix}`;
    } else {
      dayTitle = `${clusterList.join(' ও ')} ${t.dayTitleExplorationSuffix}`;
    }

    return {
      ...day,
      title: dayTitle,
      clusterSummary: clusterStr,
      stops: localizedStops,
    };
  });
}

function estimateQuickTotal(
  input: ActiveTripInput,
  trimDistant: boolean,
  overrides?: Record<string, SpotOverride>,
): number {
  const destination = DESTINATIONS[input.destinationId];
  const { daysCount, nightsCount } = getDurationMeta(input);
  const route = destination.routesFromOrigin[input.originId];
  const mainTransport = route.modes[input.travelStyle].roundTripPerPerson;
  const roomsNeeded =
    nightsCount === 0 ? 0 : Math.ceil(input.groupSize / destination.stay.maxGuestsPerRoom);
  const roomRate =
    input.travelStyle === 'budget'
      ? destination.stay.budgetPerNightRoom
      : input.travelStyle === 'balanced'
        ? destination.stay.balancedPerNightRoom
        : destination.stay.comfortPerNightRoom;
  const stay =
    nightsCount === 0 ? 0 : Math.round((nightsCount * roomsNeeded * roomRate) / input.groupSize);

  const { included } = selectSpots(destination, daysCount, trimDistant, overrides);
  let food = 0;
  for (let d = 1; d <= daysCount; d++) {
    food += estimateDailyFoodPerPerson(destination, input.travelStyle, d, daysCount, nightsCount);
  }
  const localTransport =
    included.reduce(
      (sum, spot) =>
        sum + calculateSharedFare(spot.estimatedVehicleFareBdt, spot.vehicleCapacity, input.groupSize).perPerson,
      0,
    ) +
    daysCount * 75;
  const entryFees = included.reduce((sum, spot) => sum + spot.entryFeeBdt, 0);
  const sub = mainTransport + stay + food + localTransport + entryFees;
  return sub + Math.round(sub * 0.1);
}
