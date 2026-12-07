import React from 'react';
import { TourPlannerApp } from '@/components/TourPlannerApp';
import { decodeTripFromSearchParams, getTodayDhakaIsoDate } from '@/lib/urlState';

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolvedParams = await searchParams;
  const defaultStartDate = getTodayDhakaIsoDate();
  const { input, trimDistant, initialSection } = decodeTripFromSearchParams(
    resolvedParams,
    defaultStartDate,
  );

  return (
    <TourPlannerApp
      initialInput={input}
      initialTrimDistant={trimDistant}
      initialSection={initialSection}
      defaultStartDate={defaultStartDate}
    />
  );
}
