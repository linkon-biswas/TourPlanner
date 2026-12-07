import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateSharedFare, generateTripPlan } from '../planner';
import {
  DEFAULT_START_DATE,
  DEFAULT_TRIP_INPUT,
  decodeTripFromSearchParams,
  encodeTripToSearchParams,
} from '../urlState';

test('calculateSharedFare splits vehicle cost across group and scales vehicles', () => {
  const single = calculateSharedFare(400, 4, 1);
  assert.equal(single.perPerson, 400);
  assert.equal(single.vehiclesNeeded, 1);

  const fourFriends = calculateSharedFare(400, 4, 4);
  assert.equal(fourFriends.perPerson, 100);
  assert.equal(fourFriends.vehiclesNeeded, 1);

  const fiveFriends = calculateSharedFare(400, 4, 5);
  assert.equal(fiveFriends.vehiclesNeeded, 2);
  assert.equal(fiveFriends.perPerson, 160);
});

test('generateTripPlan computes 10% emergency buffer and category sum accurately', () => {
  const plan = generateTripPlan({
    originId: 'dhaka',
    destinationId: 'rajshahi',
    budgetPerPerson: 7500,
    groupSize: 4,
    days: 2,
    nights: 1,
    travelStyle: 'balanced',
    startWeekday: 'Friday',
  });

  const core =
    plan.budget.mainTransport +
    plan.budget.stay +
    plan.budget.food +
    plan.budget.localTransport +
    plan.budget.entryFees;

  assert.equal(plan.budget.emergencyBuffer, Math.round(core * 0.1));
  assert.equal(plan.budget.estimatedTotalPerPerson, core + plan.budget.emergencyBuffer);
  assert.equal(plan.days.length, 2);
  assert.equal(plan.nightsCount, 1);
  assert.equal(plan.health, 'comfortable');
});

test('generateTripPlan warns and provides saving suggestions when budget is tight/insufficient', () => {
  const plan = generateTripPlan({
    originId: 'dhaka',
    destinationId: 'coxs-bazar',
    budgetPerPerson: 2500,
    groupSize: 2,
    days: 3,
    nights: 2,
    travelStyle: 'comfort',
    startWeekday: 'Friday',
  });

  assert.equal(plan.health, 'insufficient');
  assert.ok(plan.budget.differencePerPerson < 0);
  assert.ok(plan.suggestions.length >= 2);
});

test('generateTripPlan flags Varendra Research Museum as closed on Thursday', () => {
  const plan = generateTripPlan({
    originId: 'dhaka',
    destinationId: 'rajshahi',
    budgetPerPerson: 4500,
    groupSize: 3,
    days: 2,
    nights: 1,
    travelStyle: 'budget',
    startWeekday: 'Thursday',
  });

  const varendraStop = plan.days
    .flatMap((d) => d.stops)
    .find((s) => s.spotId === 'varendra-museum');

  assert.ok(varendraStop, 'Expected Varendra Research Museum in itinerary');
  assert.equal(varendraStop.isClosedOnVisitDay, true);
  assert.match(varendraStop.statusBadge ?? '', /Closed on Thursday/);
});

test('generateTripPlan applies spotOverrides to entry fees and notes', () => {
  const plan = generateTripPlan(
    {
      originId: 'dhaka',
      destinationId: 'rajshahi',
      budgetPerPerson: 5000,
      groupSize: 4,
      days: 1,
      nights: 0,
      travelStyle: 'balanced',
      startWeekday: 'Friday',
    },
    {
      spotOverrides: {
        'varendra-museum': {
          spotId: 'varendra-museum',
          entryFeeBdt: 50,
          statusNote: 'Updated ticket price reported by user',
          reportedAt: '2026-12-06',
        },
      },
    },
  );

  const varendraStop = plan.days
    .flatMap((d) => d.stops)
    .find((s) => s.spotId === 'varendra-museum');

  assert.equal(varendraStop?.entryFeePerPerson, 50);
  assert.equal(varendraStop?.userReportedNote, 'Updated ticket price reported by user');
  assert.ok(plan.budget.entryFees >= 50);
});

test('generateTripPlan supports custom days and nights (e.g. 4D/3N and 2D/0N)', () => {
  const fourDayPlan = generateTripPlan({
    originId: 'dhaka',
    destinationId: 'rajshahi',
    budgetPerPerson: 8000,
    groupSize: 4,
    days: 4,
    nights: 3,
    travelStyle: 'balanced',
    startWeekday: 'Friday',
  });
  assert.equal(fourDayPlan.days.length, 4);
  assert.equal(fourDayPlan.nightsCount, 3);
  assert.ok(fourDayPlan.days.every((d) => d.stops.length >= 2));

  const zeroNightPlan = generateTripPlan({
    originId: 'dhaka',
    destinationId: 'rajshahi',
    budgetPerPerson: 5000,
    groupSize: 4,
    days: 2,
    nights: 0,
    travelStyle: 'budget',
    startWeekday: 'Friday',
  });
  assert.equal(zeroNightPlan.days.length, 2);
  assert.equal(zeroNightPlan.nightsCount, 0);
  assert.equal(zeroNightPlan.budget.stay, 0);
});

test('URL state encode/decode roundtrips cleanly and validates bad values', () => {
  const input = {
    originId: 'khulna' as const,
    destinationId: 'bandarban',
    budgetPerPerson: 5250,
    groupSize: 6,
    days: 4,
    nights: 3,
    travelStyle: 'budget' as const,
    startWeekday: 'Saturday' as const,
    startDate: '2026-12-12',
    lang: 'en' as const,
  };

  const qs = encodeTripToSearchParams(input, true);
  const decoded = decodeTripFromSearchParams(qs);
  assert.deepEqual(decoded.input, input);
  assert.equal(decoded.trimDistant, true);

  const bnDecoded = decodeTripFromSearchParams(new URLSearchParams('to=sajek&lang=bn'));
  assert.equal(bnDecoded.input.destinationId, 'sajek');
  assert.equal(bnDecoded.input.lang, 'bn');
  assert.equal(bnDecoded.input.startDate, DEFAULT_START_DATE);

  const legacyDecoded = decodeTripFromSearchParams(new URLSearchParams('days=3d2n'));
  assert.equal(legacyDecoded.input.days, 3);
  assert.equal(legacyDecoded.input.nights, 2);

  const fallback = decodeTripFromSearchParams(new URLSearchParams('from=invalid&budget=-10'));
  assert.equal(fallback.input.originId, 'dhaka');
  assert.equal(fallback.input.budgetPerPerson, 4500);
  assert.equal(fallback.input.destinationId, null);

  const defaultEncoded = encodeTripToSearchParams(DEFAULT_TRIP_INPUT);
  assert.equal(defaultEncoded.toString(), '');
});

test('generateTripPlan derives weekday and multi-day dates from startDate', () => {
  const plan = generateTripPlan({
    originId: 'dhaka',
    destinationId: 'rajshahi',
    budgetPerPerson: 5000,
    groupSize: 4,
    days: 2,
    nights: 1,
    travelStyle: 'balanced',
    startWeekday: 'Friday', // Should be overridden by 2026-12-10 (Thursday)
    startDate: '2026-12-10',
  });

  assert.equal(plan.days[0].weekday, 'Thursday');
  assert.equal(plan.days[0].date, '2026-12-10');
  assert.equal(plan.days[1].weekday, 'Friday');
  assert.equal(plan.days[1].date, '2026-12-11');

  const varendra = plan.days
    .flatMap((d) => d.stops)
    .find((s) => s.spotId === 'varendra-museum');
  assert.equal(varendra?.isClosedOnVisitDay, true);
});

test('generateTripPlan supports expanded destinations and full Bangla localization', () => {
  const bnPlan = generateTripPlan(
    {
      originId: 'dhaka',
      destinationId: 'rajshahi',
      budgetPerPerson: 5000,
      groupSize: 4,
      days: 2,
      nights: 1,
      travelStyle: 'balanced',
      startWeekday: 'Thursday',
      lang: 'bn',
    },
    { includeFoodStops: false, lang: 'bn' },
  );

  const varendra = bnPlan.days.flatMap((d) => d.stops).find((s) => s.spotId === 'varendra-museum');
  assert.equal(varendra?.title, 'বরেন্দ্র গবেষণা জাদুঘর');
  assert.equal(varendra?.statusBadge, 'বৃহস্পতিবার বন্ধ!');
  assert.match(bnPlan.destination.tagline, /পদ্মা/);

  const sajekPlan = generateTripPlan({
    originId: 'dhaka',
    destinationId: 'sajek',
    budgetPerPerson: 6000,
    groupSize: 4,
    days: 2,
    nights: 1,
    travelStyle: 'balanced',
    startWeekday: 'Friday',
  });
  assert.ok(sajekPlan.days[0].stops.length >= 1);
  assert.equal(sajekPlan.destination.name, 'Sajek Valley');
  assert.ok(sajekPlan.foodRecommendations.length >= 1);

  const rajshahiHidden = bnPlan.days
    .flatMap((d) => d.stops)
    .filter((s) => s.isHiddenGem);
  assert.ok(rajshahiHidden.length >= 2, 'Expected authentic Rajshahi hidden gems');
  assert.ok(bnPlan.foodRecommendations.some((f) => f.dishNameBn.includes('কালাই রুটি')));
});

test('trimDistant (City-core spots only) filters outskirt spots on 2D/1N trips', () => {
  const fullPlan = generateTripPlan(
    {
      originId: 'dhaka',
      destinationId: 'rajshahi',
      budgetPerPerson: 6000,
      groupSize: 4,
      days: 2,
      nights: 1,
      travelStyle: 'balanced',
      startWeekday: 'Friday',
    },
    { trimDistant: false },
  );
  const cityCorePlan = generateTripPlan(
    {
      originId: 'dhaka',
      destinationId: 'rajshahi',
      budgetPerPerson: 6000,
      groupSize: 4,
      days: 2,
      nights: 1,
      travelStyle: 'balanced',
      startWeekday: 'Friday',
    },
    { trimDistant: true },
  );

  const fullSpotIds = fullPlan.days.flatMap((d) => d.stops).map((s) => s.spotId);
  const coreSpotIds = cityCorePlan.days.flatMap((d) => d.stops).map((s) => s.spotId);

  assert.ok(fullSpotIds.includes('puthia-temples'));
  assert.ok(!coreSpotIds.includes('puthia-temples'));
  assert.ok(!coreSpotIds.includes('sardah-heritage'));
  assert.ok(coreSpotIds.includes('varendra-museum'));
  assert.ok(coreSpotIds.length < fullSpotIds.length);
  assert.ok(cityCorePlan.skippedSpots.some((s) => s.id === 'puthia-temples'));
});
