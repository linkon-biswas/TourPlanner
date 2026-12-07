'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Compass,
  MapPin,
  Minus,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  DESTINATION_LIST,
  DESTINATIONS,
  RECOMMENDED_DESTINATION_IDS,
} from '@/data/destinations';
import { DESTINATION_BN } from '@/data/bnTranslations';
import {
  UI_TEXT,
  formatDisplayDate,
  formatNumber,
  translateWeekday,
} from '@/lib/i18n';
import { getWeekdayFromIsoDate, parseIsoDateParts } from '@/lib/planner';
import {
  DestinationData,
  DestinationId,
  Language,
  TripInput,
} from '@/types/planner';

interface PlannerFormProps {
  input: TripInput;
  trimDistant: boolean;
  lang: Language;
  onChange: (next: TripInput) => void;
  onToggleTrimDistant: (trim: boolean) => void;
  onGoToRoadmap?: () => void;
  hideCityPicker?: boolean;
  onBackToSpots?: () => void;
}

export function PlannerForm({
  input,
  trimDistant,
  lang,
  onChange,
  onToggleTrimDistant,
  onGoToRoadmap,
  hideCityPicker = false,
  onBackToSpots,
}: PlannerFormProps) {
  const t = UI_TEXT[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return DESTINATION_LIST;
    return DESTINATION_LIST.filter((dest) => {
      const bnRegion = DESTINATION_BN[dest.id]?.region.toLowerCase() ?? '';
      const spotMatch = dest.spots.some(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.banglaName?.toLowerCase().includes(q) ?? false),
      );
      const keywordMatch = dest.keywords?.some((k) => k.toLowerCase().includes(q)) ?? false;
      return (
        dest.name.toLowerCase().includes(q) ||
        dest.banglaName.toLowerCase().includes(q) ||
        dest.region.toLowerCase().includes(q) ||
        bnRegion.includes(q) ||
        spotMatch ||
        keywordMatch
      );
    });
  }, [searchQuery]);

  const recommendedDestinations = useMemo(
    () =>
      RECOMMENDED_DESTINATION_IDS.map((id) => DESTINATIONS[id]).filter(
        Boolean,
      ) as DestinationData[],
    [],
  );

  const selectedDestination = input.destinationId
    ? DESTINATIONS[input.destinationId] ?? null
    : null;

  const durationPresets: { label: string; days: number; nights: number }[] = [
    { label: t.preset1d, days: 1, nights: 0 },
    { label: t.preset2d1n, days: 2, nights: 1 },
    { label: t.preset3d2n, days: 3, nights: 2 },
    { label: t.preset4d3n, days: 4, nights: 3 },
  ];

  const handleSelectDestination = (destId: DestinationId) => {
    onChange({ ...input, destinationId: destId });
    setSearchQuery('');
    setIsDropdownOpen(false);
  };

  const handleDaysChange = (nextDays: number) => {
    const clampedDays = Math.max(1, Math.min(7, nextDays));
    const syncedNights = Math.max(0, Math.min(7, clampedDays - 1));
    onChange({
      ...input,
      days: clampedDays,
      nights: syncedNights,
    });
  };

  const handleNightsChange = (nextNights: number) => {
    const clampedNights = Math.max(0, Math.min(7, nextNights));
    onChange({
      ...input,
      nights: clampedNights,
    });
  };

  return (
    <section className="editorial-card no-print p-5 transition-colors duration-200 sm:p-7">
      {hideCityPicker && selectedDestination && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-[#f39419] dark:bg-teal-950/60 dark:text-teal-300">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
                {lang === 'bn' ? 'নির্বাচিত শহর' : 'Selected City'}
              </p>
              <h3 className="text-lg font-bold text-[#1d1a1c] dark:text-white">
                {lang === 'bn'
                  ? selectedDestination.banglaName
                  : selectedDestination.name}
              </h3>
            </div>
          </div>

          {onBackToSpots && (
            <button
              type="button"
              onClick={onBackToSpots}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {lang === 'bn' ? '← স্পটগুলো আবার দেখুন' : '← Back to spots'}
            </button>
          )}
        </div>
      )}

      <div
        className={`grid grid-cols-1 gap-4 lg:items-stretch ${
          hideCityPicker ? 'lg:grid-cols-7' : 'lg:grid-cols-12'
        }`}
      >
        {/* Destination Search Box + Popular Recommendations */}
        {!hideCityPicker && (
        <div
          className="rounded-2xl border border-stone-200/80 bg-white/80 p-4 shadow-2xs dark:border-slate-700/80 dark:bg-slate-800/60 lg:col-span-5"
          ref={searchBoxRef}
        >
          <label
            htmlFor="destination-search-input"
            className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold text-[#1d1a1c] dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#f39419]" />
              {t.whereExploring}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                selectedDestination
                  ? 'bg-amber-100/90 text-[#1d1a1c] dark:bg-teal-950/80 dark:text-teal-300'
                  : 'bg-[#fffaf6] text-[#5c5156] dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {selectedDestination
                ? lang === 'bn'
                  ? selectedDestination.banglaName
                  : selectedDestination.name
                : t.selectCityChip}
            </span>
          </label>

          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id="destination-search-input"
              type="text"
              value={searchQuery}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchResults.length > 0) {
                  e.preventDefault();
                  handleSelectDestination(searchResults[0].id);
                } else if (e.key === 'Escape') {
                  setIsDropdownOpen(false);
                }
              }}
              placeholder={t.searchPlaceholder}
              aria-label={t.whereExploring}
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-800"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={t.clearSearch}
                onClick={() => {
                  setSearchQuery('');
                  setIsDropdownOpen(true);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Instant Search Dropdown */}
            {isDropdownOpen && (
              <div className="animate-fade-in absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                {searchResults.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    {t.noCityFound}
                  </div>
                ) : (
                  searchResults.map((dest) => {
                    const active = input.destinationId === dest.id;
                    const primaryName = lang === 'bn' ? dest.banglaName : dest.name;
                    const secondaryName = lang === 'bn' ? dest.name : dest.banglaName;
                    const regionText =
                      lang === 'bn'
                        ? DESTINATION_BN[dest.id]?.region ?? dest.region
                        : dest.region;

                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => handleSelectDestination(dest.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition ${
                          active
                            ? 'bg-teal-50 text-teal-900 dark:bg-teal-950/70 dark:text-teal-200'
                            : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold">{primaryName}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              ({secondaryName})
                            </span>
                          </div>
                          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {regionText} · {formatNumber(dest.spots.length, lang)} {t.spots}
                          </div>
                        </div>
                        {active && (
                          <Check className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Famous / Recommended Quick Chips */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              {t.recommendedLabel}
            </span>
            {recommendedDestinations.map((dest) => {
              const active = input.destinationId === dest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => handleSelectDestination(dest.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                    active
                      ? 'border-[#1d1a1c] bg-[#1d1a1c] text-white shadow-xs dark:border-teal-500 dark:bg-teal-600'
                      : 'border-white/80 bg-[#fffaf6]/90 text-[#5c5156] hover:border-[#f39419]/60 hover:bg-white hover:text-[#1d1a1c] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:bg-slate-700'
                  }`}
                >
                  {lang === 'bn' ? dest.banglaName : dest.name}
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* Comfortable Days & Nights Picker */}
        <div className="rounded-2xl border border-stone-200/80 bg-white/80 p-4 shadow-2xs dark:border-slate-700/80 dark:bg-slate-800/60 lg:col-span-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#1d1a1c] dark:text-slate-100">
              <Compass className="h-4 w-4 text-[#f39419]" />
              {t.daysAndNights}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {durationPresets.map((preset) => {
                const isActive =
                  input.days === preset.days && input.nights === preset.nights;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChange({ ...input, days: preset.days, nights: preset.nights })
                    }
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                      isActive
                        ? 'bg-[#f39419] text-white shadow-xs'
                        : 'bg-[#fffaf6]/90 text-[#5c5156] hover:bg-white hover:text-[#1d1a1c] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Days Stepper */}
            <div className="flex h-12 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-2.5 transition focus-within:border-teal-600 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                aria-label="Decrease tour days"
                disabled={input.days <= 1}
                onClick={() => handleDaysChange(input.days - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                <Minus className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5 tabular-nums">
                <Sun className="h-4 w-4 text-amber-500" />
                <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatNumber(input.days, lang)}
                </span>
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {input.days === 1 ? t.daySingular : t.dayPlural}
                </span>
              </div>

              <button
                type="button"
                aria-label="Increase tour days"
                disabled={input.days >= 7}
                onClick={() => handleDaysChange(input.days + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Nights Stepper */}
            <div className="flex h-12 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-2.5 transition focus-within:border-teal-600 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                aria-label="Decrease nights"
                disabled={input.nights <= 0}
                onClick={() => handleNightsChange(input.nights - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                <Minus className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5 tabular-nums">
                <Moon className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatNumber(input.nights, lang)}
                </span>
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {input.nights === 1 ? t.nightSingular : t.nightPlural}
                </span>
              </div>

              <button
                type="button"
                aria-label="Increase nights"
                disabled={input.nights >= 7}
                onClick={() => handleNightsChange(input.nights + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Start Date Picker (Year-Month-Day + Off-Day Check) */}
        <div className="lg:col-span-3">
          <label
            htmlFor="start-date-input"
            className="mb-2 flex items-center justify-between gap-2 text-sm font-bold text-slate-800 dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              {t.startingDay}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {translateWeekday(input.startWeekday, lang, false)}
            </span>
          </label>
          <input
            id="start-date-input"
            type="date"
            value={input.startDate ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              if (val && parseIsoDateParts(val)) {
                onChange({
                  ...input,
                  startDate: val,
                  startWeekday: getWeekdayFromIsoDate(val),
                });
              }
            }}
            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-sans text-base font-semibold lining-nums tabular-nums text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-teal-500"
          />
          <div className="mt-2 font-sans text-xs font-medium lining-nums text-slate-500 dark:text-slate-400">
            {input.startDate
              ? `${formatDisplayDate(input.startDate, lang)} · ${t.checksClosedDays}`
              : `${translateWeekday(input.startWeekday, lang, false)} · ${t.checksClosedDays}`}
          </div>
        </div>
      </div>

      {onGoToRoadmap && (
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-[#1d1a1c]/10 pt-4">
          <button
            type="button"
            disabled={!input.destinationId}
            onClick={onGoToRoadmap}
            className="inline-flex items-center gap-2 rounded-full bg-[#f39419] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(243,148,25,0.3)] transition hover:bg-[#e0820c] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>{t.heroSearchCta}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
