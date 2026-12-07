'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Gem, MapPin } from 'lucide-react';
import { DESTINATION_LIST } from '@/data/destinations';
import { SPOT_BN } from '@/data/bnTranslations';
import { UI_TEXT, formatNumber } from '@/lib/i18n';
import { DestinationId, Language } from '@/types/planner';

interface HiddenGemsDirectoryProps {
  lang: Language;
  activeDestinationId?: DestinationId | null;
  onSelectDestination: (destinationId: DestinationId) => void;
}

export function HiddenGemsDirectory({
  lang,
  activeDestinationId,
  onSelectDestination,
}: HiddenGemsDirectoryProps) {
  const t = UI_TEXT[lang];
  const [selectedDestFilter, setSelectedDestFilter] = useState<string>(
    activeDestinationId ?? 'all',
  );

  const allHiddenGems = useMemo(() => {
    return DESTINATION_LIST.flatMap((dest) =>
      dest.spots
        .filter((spot) => spot.isHiddenGem)
        .map((spot) => ({ dest, spot })),
    );
  }, []);

  const citiesWithGems = useMemo(() => {
    const seen = new Set<string>();
    return allHiddenGems
      .map((item) => item.dest)
      .filter((d) => {
        if (seen.has(d.id)) return false;
        seen.add(d.id);
        return true;
      });
  }, [allHiddenGems]);

  const filteredGems = useMemo(
    () =>
      selectedDestFilter === 'all'
        ? allHiddenGems
        : allHiddenGems.filter((item) => item.dest.id === selectedDestFilter),
    [allHiddenGems, selectedDestFilter],
  );

  return (
    <section className="editorial-card p-5 transition-colors duration-200 sm:p-7">
      {/* City Filter Chips (hidden when scoped to an active destination) */}
      {!activeDestinationId && (
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-[#1d1a1c]/10 pb-5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setSelectedDestFilter('all')}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
            selectedDestFilter === 'all'
              ? 'bg-[#1d1a1c] text-white shadow-xs dark:bg-teal-600'
              : 'border border-white/80 bg-white/75 text-[#5c5156] hover:bg-white hover:text-[#1d1a1c] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {t.filterAllRegions} ({formatNumber(allHiddenGems.length, lang)})
        </button>
        {citiesWithGems.map((dest) => (
          <button
            key={dest.id}
            type="button"
            onClick={() => setSelectedDestFilter(dest.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              selectedDestFilter === dest.id
                ? 'bg-[#1d1a1c] text-white shadow-xs dark:bg-teal-600'
                : 'border border-white/80 bg-white/75 text-[#5c5156] hover:bg-white hover:text-[#1d1a1c] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {lang === 'bn' ? dest.banglaName : dest.name}
          </button>
        ))}
      </div>
      )}

      {/* Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredGems.map(({ dest, spot }, idx) => {
          const tr = SPOT_BN[spot.id];
          const title = lang === 'bn' ? tr?.title ?? spot.name : spot.name;
          const desc = lang === 'bn' ? tr?.description ?? spot.description : spot.description;
          const tip = lang === 'bn' ? tr?.seasonalNote ?? spot.seasonalNote : spot.seasonalNote;
          const cityName = lang === 'bn' ? dest.banglaName : dest.name;

          return (
            <div
              key={spot.id}
              style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
              className="animate-fade-slide-up flex flex-col justify-between rounded-[20px] border border-white/80 bg-[#fffaf6]/90 p-5 shadow-[0_8px_24px_rgba(68,36,24,0.06)] transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_16px_36px_rgba(68,36,24,0.12)] dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-teal-500 dark:hover:bg-slate-800"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-3 py-1 text-xs font-semibold text-[#1d1a1c] dark:bg-teal-950/70 dark:text-teal-300">
                    <MapPin className="h-3.5 w-3.5 text-[#f39419]" />
                    {cityName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300">
                    <Gem className="h-3 w-3 text-[#f39419]" />
                    {t.hiddenGemBadge}
                  </span>
                </div>

                <h3 className="mt-3.5 text-lg font-normal text-[#1d1a1c] dark:text-zinc-100">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5c5156] dark:text-slate-300">
                  {desc}
                </p>
                {tip && (
                  <p className="mt-2.5 rounded-xl bg-[#f7d9c6]/40 px-3 py-2 text-xs text-[#5c5156] dark:bg-slate-900/70 dark:text-slate-400">
                    {tip}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-200/70 pt-3 text-xs dark:border-slate-700/70">
                <span className="truncate text-[11px] text-[#8a7f83] dark:text-slate-500">
                  {spot.sourceNote ?? ''}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectDestination(dest.id)}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1d1a1c] transition hover:text-[#f39419] dark:text-teal-400 dark:hover:text-teal-300"
                >
                  {t.openInCityRoadmap}
                  <ArrowRight className="h-3.5 w-3.5 text-[#f39419]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
