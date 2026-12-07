'use client';

import React from 'react';
import {
  UI_TEXT,
  formatDisplayDate,
  formatNumber,
  formatTimeRange,
  translateSlot,
  translateWeekday,
} from '@/lib/i18n';
import { GeneratedTripPlan, Language } from '@/types/planner';

interface PrintableSummaryProps {
  plan: GeneratedTripPlan;
  lang: Language;
}

export function PrintableSummary({ plan, lang }: PrintableSummaryProps) {
  const t = UI_TEXT[lang];
  const dayLabel = `${formatNumber(plan.daysCount, lang)} ${
    plan.daysCount === 1 ? t.daySingular : t.dayPlural
  }`;
  const nightLabel = `${formatNumber(plan.nightsCount, lang)} ${
    plan.nightsCount === 1 ? t.nightSingular : t.nightPlural
  }`;

  return (
    <div className="print-only hidden space-y-6 text-slate-900">
      <div className="border-b-2 border-slate-900 pb-3">
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-extrabold">
            {t.printTitlePrefix}{' '}
            {lang === 'bn' ? plan.destination.banglaName : plan.destination.name} (
            {lang === 'bn' ? plan.destination.name : plan.destination.banglaName})
          </h1>
          <span className="text-sm font-semibold text-slate-600">
            {dayLabel} · {nightLabel} • {t.printStarting}{' '}
            {translateWeekday(plan.input.startWeekday, lang, false)}
            {plan.input.startDate
              ? ` (${formatDisplayDate(plan.input.startDate, lang, false)})`
              : ''}
          </span>
        </div>
        <p className="mt-1 text-base text-slate-600">{plan.destination.tagline}</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-bold uppercase tracking-wide text-slate-700">
          {t.printRoadmapHeading}
        </h2>
        {plan.days.map((day) => (
          <div
            key={day.dayNumber}
            className="print-break-inside-avoid rounded-lg border border-slate-300 p-4"
          >
            <div className="mb-2 flex justify-between border-b border-slate-200 pb-1.5 text-base font-bold">
              <span>
                {t.dayPrefix} {formatNumber(day.dayNumber, lang)} (
                {translateWeekday(day.weekday, lang, false)}
                {day.date ? `, ${formatDisplayDate(day.date, lang, false)}` : ''}) — {day.title}
              </span>
              <span className="text-sm text-slate-500">{day.clusterSummary}</span>
            </div>
            <ul className="space-y-2 text-sm">
              {day.stops.map((s) => (
                <li key={s.id}>
                  <strong>
                    #{formatNumber(s.orderNumber, lang)} [
                    {translateSlot(s.slot, lang)} ·{' '}
                    {formatTimeRange(s.timeRange, lang)}] {s.title}
                  </strong>{' '}
                  — {s.description}{' '}
                  {s.openingHours ? `(${t.printHours} ${s.openingHours})` : ''}{' '}
                  {s.isClosedOnVisitDay ? t.printClosedWarn : ''}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {plan.foodRecommendations.length > 0 && (
        <div className="print-break-inside-avoid space-y-2 rounded-lg border border-slate-300 p-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            {t.foodSectionTitle}
          </h2>
          <ul className="space-y-1.5 text-xs">
            {plan.foodRecommendations.map((f) => (
              <li key={f.id}>
                <strong>{lang === 'bn' ? f.dishNameBn : f.dishName}</strong> —{' '}
                {lang === 'bn' ? f.whereToTryBn : f.whereToTry} (
                {lang === 'bn' ? f.bestTimeBn : f.bestTime})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
