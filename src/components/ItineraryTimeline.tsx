'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  ExternalLink,
  Gem,
  MapPin,
} from 'lucide-react';
import {
  UI_TEXT,
  formatDisplayDate,
  formatNumber,
  formatTimeRange,
  translateSlot,
  translateWeekday,
} from '@/lib/i18n';
import { getGoogleMapsPlaceUrl, getGoogleMapsRouteUrl } from '@/lib/maps';
import { DayPlan, ItineraryStop, Language, SpotItem } from '@/types/planner';

interface ItineraryTimelineProps {
  days: DayPlan[];
  skippedSpots: SpotItem[];
  selectedDay: number | 'all';
  focusedStopId: string | null;
  lang: Language;
  visitedStopIds?: string[];
  onToggleVisited?: (spotId: string) => void;
  onSelectDay: (day: number | 'all') => void;
  onSelectStop: (stopId: string) => void;
  onReportSpot: (stop: ItineraryStop) => void;
  onExpandDuration?: () => void;
}

const SLOT_STYLE: Record<string, string> = {
  Morning:
    'bg-sky-50 text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/80',
  Afternoon:
    'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/80',
  Evening:
    'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/80',
  Night:
    'bg-slate-100 text-slate-800 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700',
};

export function ItineraryTimeline({
  days,
  skippedSpots,
  selectedDay,
  focusedStopId,
  lang,
  visitedStopIds = [],
  onToggleVisited,
  onSelectDay,
  onSelectStop,
  onReportSpot,
  onExpandDuration,
}: ItineraryTimelineProps) {
  const t = UI_TEXT[lang];
  const [expandedStopIds, setExpandedStopIds] = useState<Record<string, boolean>>({});
  const [onlyHiddenGems, setOnlyHiddenGems] = useState(false);

  const visitedSet = new Set(visitedStopIds);
  const nextStopId =
    days
      .flatMap((d) => d.stops)
      .map((s) => s.spotId ?? s.id)
      .find((id) => !visitedSet.has(id)) ?? null;

  const totalHiddenCount = days.reduce(
    (sum, d) => sum + d.stops.filter((s) => s.isHiddenGem).length,
    0,
  );

  const visibleDays =
    selectedDay === 'all' ? days : days.filter((d) => d.dayNumber === selectedDay);

  const toggleExpand = (stopId: string) => {
    setExpandedStopIds((prev) => ({ ...prev, [stopId]: !prev[stopId] }));
  };

  return (
    <div className="space-y-5">
      {/* Comfortable Day Tabs */}
      <div className="no-print grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={() => onSelectDay('all')}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-95 ${
            selectedDay === 'all'
              ? 'bg-[#1d1a1c] text-white shadow-sm dark:bg-slate-100 dark:text-slate-900'
              : 'border border-white/80 bg-white/75 text-[#5c5156] hover:bg-white hover:text-[#1d1a1c] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800'
          }`}
        >
          {t.allDays} ({formatNumber(days.length, lang)})
        </button>
        {days.map((day) => {
          const active = selectedDay === day.dayNumber;
          return (
            <button
              key={day.dayNumber}
              type="button"
              onClick={() => onSelectDay(day.dayNumber)}
              className={`rounded-full px-4 py-2 text-sm font-semibold tabular-nums transition-all duration-200 active:scale-95 ${
                active
                  ? 'bg-[#f39419] text-white shadow-sm dark:bg-teal-600'
                  : 'border border-white/80 bg-white/75 text-[#5c5156] hover:bg-white hover:text-[#1d1a1c] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-teal-600 dark:hover:bg-slate-800'
              }`}
            >
              {t.dayPrefix} {formatNumber(day.dayNumber, lang)} ·{' '}
              {translateWeekday(day.weekday, lang, true)}
              {day.date ? ` (${formatDisplayDate(day.date, lang, true)})` : ''}
            </button>
          );
        })}

        {totalHiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setOnlyHiddenGems((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-95 ${
              onlyHiddenGems
                ? 'bg-[#1d1a1c] text-white shadow-sm dark:bg-amber-600'
                : 'border border-white/80 bg-white/75 text-[#1d1a1c] hover:bg-white dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/50'
            }`}
          >
            <Gem className="h-4 w-4" />
            {onlyHiddenGems ? t.allSpotsFilter : `${t.hiddenGemsFilter} (${formatNumber(totalHiddenCount, lang)})`}
          </button>
        )}
      </div>

      {/* Day Sections */}
      <div className="space-y-6">
        {visibleDays.map((day) => {
          const dayGoogleRoute = getGoogleMapsRouteUrl(day.stops);
          const displayedStops = onlyHiddenGems
            ? day.stops.filter((s) => s.isHiddenGem)
            : day.stops;

          return (
            <div
              key={`${day.dayNumber}-${selectedDay}`}
              className="editorial-card animate-fade-slide-up p-5 transition-colors duration-200 sm:p-6"
            >
              {/* Clear Day Header */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#1d1a1c]/10 pb-4 dark:border-slate-800">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded-full bg-amber-100/90 px-3 py-1 font-semibold text-[#1d1a1c] dark:bg-teal-950/70 dark:text-teal-300">
                      {t.dayPrefix} {formatNumber(day.dayNumber, lang)} ·{' '}
                      {translateWeekday(day.weekday, lang, false)}
                      {day.date ? `, ${formatDisplayDate(day.date, lang, false)}` : ''}
                    </span>
                    <span className="font-medium text-[#5c5156] dark:text-slate-400">
                      {day.clusterSummary}
                    </span>
                  </div>
                  <h3 className="mt-2 text-2xl font-normal tracking-tight text-[#1d1a1c] dark:text-slate-100 sm:text-3xl">
                    {day.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#5c5156] dark:text-slate-400">
                    {formatNumber(day.stops.length, lang)}{' '}
                    {day.stops.length === 1 ? t.placeSingular : t.placePlural}
                  </span>
                  {dayGoogleRoute && (
                    <a
                      href={dayGoogleRoute}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="no-print inline-flex items-center gap-1.5 rounded-full bg-[#1d1a1c] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-black/85 active:scale-95 dark:bg-teal-600 dark:hover:bg-teal-500"
                    >
                      {t.openDayRoute}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>

              {/* Clean Place Timeline */}
              {displayedStops.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-base text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                  {onlyHiddenGems ? t.noHiddenGemsToday : t.relaxedDay}
                </div>
              ) : (
                <div className="relative space-y-4 pl-7 before:absolute before:bottom-5 before:left-[11px] before:top-5 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700">
                  {displayedStops.map((stop) => {
                    const isFocused = focusedStopId === stop.id;
                    const isExpanded = Boolean(expandedStopIds[stop.id]);

                    return (
                      <div
                        key={stop.id}
                        onClick={() => onSelectStop(stop.id)}
                        className={`print-break-inside-avoid relative cursor-pointer rounded-[20px] border p-4 transition-all duration-200 ease-out sm:p-5 ${
                          isFocused
                            ? 'border-[#f39419] bg-amber-50/70 shadow-md ring-2 ring-[#f39419]/25 dark:border-teal-500 dark:bg-teal-950/30 dark:ring-teal-500/25'
                            : stop.isClosedOnVisitDay
                              ? 'border-rose-200 bg-rose-50/40 hover:border-rose-300 hover:shadow-sm dark:border-rose-900/70 dark:bg-rose-950/20 dark:hover:border-rose-700'
                              : 'border-white/80 bg-[#fffaf6]/90 hover:-translate-y-0.5 hover:border-[#f39419]/50 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-teal-600'
                        }`}
                      >
                        {/* Numbered Step Node */}
                        <span
                          className={`absolute -left-7 top-5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-sm transition-transform duration-200 dark:border-slate-900 ${
                            isFocused ? 'scale-110 bg-[#f39419]' : ''
                          } ${stop.isClosedOnVisitDay ? 'bg-rose-600' : !isFocused ? 'bg-[#1d1a1c] dark:bg-teal-600' : ''}`}
                        >
                          {formatNumber(stop.orderNumber, lang)}
                        </span>

                        {/* Top Slot & Status Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                            <span
                              className={`rounded-lg px-2.5 py-1 font-bold ${
                                SLOT_STYLE[stop.slot] ??
                                'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {translateSlot(stop.slot, lang)}
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 tabular-nums dark:text-slate-400">
                              <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                              {formatTimeRange(stop.timeRange, lang)}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">•</span>
                            <span className="font-medium text-slate-500 dark:text-slate-400">
                              {stop.cluster}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {stop.isHiddenGem && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
                                <Gem className="h-3.5 w-3.5" />
                                {t.hiddenGemBadge}
                              </span>
                            )}
                            {stop.isClosedOnVisitDay ? (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                {lang === 'bn'
                                  ? `${translateWeekday(stop.weekday, 'bn', false)} ${t.closedOn}`
                                  : `${t.closedOn} ${stop.weekday}`}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {stop.statusBadge ?? t.openStatus}
                              </span>
                            )}
                            {nextStopId === (stop.spotId ?? stop.id) && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f39419] px-2.5 py-1 text-xs font-semibold text-white shadow-2xs">
                                {t.nextStopLabel}
                              </span>
                            )}
                            {onToggleVisited && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleVisited(stop.spotId ?? stop.id);
                                }}
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                                  visitedSet.has(stop.spotId ?? stop.id)
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-[#1d1a1c]/15 bg-white text-[#5c5156] hover:border-emerald-600 hover:text-emerald-700'
                                }`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {visitedSet.has(stop.spotId ?? stop.id)
                                  ? t.visitedLabel
                                  : t.markVisited}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Big Readable Place Heading */}
                        <h4 className="mt-2.5 flex flex-wrap items-baseline gap-2 text-lg font-normal tracking-tight text-[#1d1a1c] dark:text-slate-100 sm:text-xl">
                          <span>{stop.title}</span>
                          {stop.subtitle && (
                            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                              ({stop.subtitle})
                            </span>
                          )}
                        </h4>

                        {/* Clear Place Description */}
                        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                          {stop.description}
                        </p>

                        {/* Highlights right upfront */}
                        {stop.highlights && stop.highlights.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {stop.highlights.map((h) => (
                              <span
                                key={h}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 sm:text-sm"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        )}

                        {stop.userReportedNote && (
                          <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-sm font-medium text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
                            {t.updatedNotePrefix} {stop.userReportedNote}
                          </div>
                        )}

                        {/* Action Bar */}
                        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectStop(stop.id);
                              }}
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 transition hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
                            >
                              <MapPin className="h-4 w-4" />
                              {t.showOnMap}
                            </button>

                            <a
                              href={getGoogleMapsPlaceUrl(stop)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 transition hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                            >
                              {t.googleMaps}
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(stop.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 sm:text-sm"
                          >
                            {isExpanded ? t.hideGuide : t.visitingGuide}
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {/* Smooth Expandable Guide Details */}
                        {isExpanded && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="animate-fade-in mt-3 space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                          >
                            {stop.openingHours && (
                              <div>
                                <strong className="text-slate-900 dark:text-slate-100">
                                  {t.openingHours}
                                </strong>{' '}
                                {stop.openingHours}
                              </div>
                            )}
                            {stop.seasonalNote && (
                              <div>
                                <strong className="text-slate-900 dark:text-slate-100">
                                  {t.visitorTip}
                                </strong>{' '}
                                {stop.seasonalNote}
                              </div>
                            )}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-700">
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {stop.lastVerified
                                  ? `${t.lastVerified} ${formatNumber(stop.lastVerified, lang)}`
                                  : ''}
                                {stop.sourceNote
                                  ? ` · ${t.sourceLabel} ${stop.sourceNote}`
                                  : ''}
                              </span>
                              {stop.spotId && (
                                <button
                                  type="button"
                                  onClick={() => onReportSpot(stop)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  {t.reportPlaceUpdate}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Skipped / Extra Spots Note */}
      {skippedSpots.length > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <div>
            <strong className="text-slate-900 dark:text-slate-100">
              {t.morePlacesAvailable} ({formatNumber(skippedSpots.length, lang)}):
            </strong>{' '}
            {skippedSpots.map((s) => s.name).join(', ')}.
          </div>
          {onExpandDuration && (
            <button
              type="button"
              onClick={onExpandDuration}
              className="rounded-xl bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {t.showAll3d2n}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
