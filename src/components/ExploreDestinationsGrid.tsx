'use client';

import React from 'react';
import { ArrowRight, Compass, MapPin, Sparkles } from 'lucide-react';
import {
  DESTINATION_LIST,
  RECOMMENDED_DESTINATION_IDS,
} from '@/data/destinations';
import { DESTINATION_BN } from '@/data/bnTranslations';
import { getCityImage } from '@/lib/cityImages';
import { UI_TEXT, formatNumber } from '@/lib/i18n';
import { DestinationId, Language } from '@/types/planner';

interface ExploreDestinationsGridProps {
  lang: Language;
  onSelectDestination: (destinationId: DestinationId) => void;
}

export function ExploreDestinationsGrid({
  lang,
  onSelectDestination,
}: ExploreDestinationsGridProps) {
  const t = UI_TEXT[lang];
  const popularSet = new Set(RECOMMENDED_DESTINATION_IDS);

  const orderedDestinations = [
    ...DESTINATION_LIST.filter((d) => popularSet.has(d.id)),
    ...DESTINATION_LIST.filter((d) => !popularSet.has(d.id)),
  ];

  return (
    <section
      id="explore-destinations-grid"
      className="editorial-card animate-fade-slide-up p-5 transition-colors duration-200 sm:p-7"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#1d1a1c]/10 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100/90 text-[#f39419] dark:bg-teal-950/70 dark:text-teal-400">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xl font-normal tracking-tight text-[#1d1a1c] dark:text-slate-100 sm:text-2xl">
              {t.exploreSectionTitle}
            </h3>
            <p className="text-sm text-[#5c5156] dark:text-slate-400">
              {t.exploreSectionSubtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {orderedDestinations.map((dest, idx) => {
          const isPopular = popularSet.has(dest.id);
          const primaryName = lang === 'bn' ? dest.banglaName : dest.name;
          const secondaryName = lang === 'bn' ? dest.name : dest.banglaName;
          const bnInfo = DESTINATION_BN[dest.id];
          const region = lang === 'bn' ? bnInfo?.region ?? dest.region : dest.region;
          const tagline = lang === 'bn' ? bnInfo?.tagline ?? dest.tagline : dest.tagline;
          const cover = getCityImage(dest.id);

          return (
            <button
              key={dest.id}
              type="button"
              onClick={() => onSelectDestination(dest.id)}
              style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
              className="animate-fade-slide-up group flex flex-col justify-between overflow-hidden rounded-[22px] border border-white/80 bg-[#fffaf6]/90 text-left shadow-[0_10px_28px_rgba(68,36,24,0.06)] transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_18px_40px_rgba(68,36,24,0.12)] active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-teal-500 dark:hover:bg-slate-800"
            >
              <div>
                <div className="relative h-32 w-full overflow-hidden">
                  <img
                    src={cover}
                    alt={primaryName}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                  {isPopular && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#1d1a1c] backdrop-blur-xs">
                      <Sparkles className="h-3 w-3 text-[#f39419]" />
                      {t.popularBadge}
                    </span>
                  )}

                  <div className="absolute inset-x-3.5 bottom-2.5 flex items-end justify-between gap-2 text-white">
                    <h4 className="text-xl leading-tight drop-shadow">
                      {primaryName}
                    </h4>
                    <span className="shrink-0 rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] backdrop-blur-xs">
                      {formatNumber(dest.spots.length, lang)} {t.spots}
                    </span>
                  </div>
                </div>

                <div className="p-4 pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#8a7f83] dark:text-slate-400">
                    <span className="flex items-center gap-1 font-semibold">
                      <MapPin className="h-3.5 w-3.5 text-[#f39419]" />
                      {region}
                    </span>
                    <span>({secondaryName})</span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5c5156] dark:text-slate-300 sm:text-sm">
                    {tagline}
                  </p>
                </div>
              </div>

              <div className="mx-4 mt-2 flex items-center justify-between border-t border-stone-200/70 py-3 text-xs font-semibold dark:border-slate-700/70">
                <span className="text-[#8a7f83] dark:text-slate-400">
                  {formatNumber(dest.spots.length, lang)} {t.spots}
                </span>
                <span className="inline-flex items-center gap-1 text-[#1d1a1c] transition-transform group-hover:translate-x-0.5 dark:text-teal-400">
                  {t.exploreCityAction}
                  <ArrowRight className="h-3.5 w-3.5 text-[#f39419]" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
