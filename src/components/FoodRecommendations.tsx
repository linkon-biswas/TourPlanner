'use client';

import React from 'react';
import { Clock, MapPin, Sparkles, UtensilsCrossed } from 'lucide-react';
import { UI_TEXT } from '@/lib/i18n';
import { FoodRecommendation, Language } from '@/types/planner';

interface FoodRecommendationsProps {
  recommendations: FoodRecommendation[];
  destinationName: string;
  lang: Language;
}

export function FoodRecommendations({
  recommendations,
  destinationName,
  lang,
}: FoodRecommendationsProps) {
  const t = UI_TEXT[lang];

  if (!recommendations || recommendations.length === 0) {
    return null;
  }

  return (
    <section className="editorial-card animate-fade-slide-up p-5 transition-colors duration-200 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#1d1a1c]/10 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#f39419] dark:bg-amber-950/70 dark:text-amber-400">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xl font-normal tracking-tight text-[#1d1a1c] dark:text-slate-100 sm:text-2xl">
              {t.foodSectionTitle} — {destinationName}
            </h3>
            <p className="text-xs text-[#5c5156] dark:text-slate-400 sm:text-sm">
              {t.foodSectionSubtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {recommendations.map((item) => {
          const dish = lang === 'bn' ? item.dishNameBn : item.dishName;
          const where = lang === 'bn' ? item.whereToTryBn : item.whereToTry;
          const bestTime = lang === 'bn' ? item.bestTimeBn : item.bestTime;
          const why = lang === 'bn' ? item.whyFamousBn : item.whyFamous;

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-[20px] border border-white/80 bg-[#fffaf6]/90 p-4 shadow-[0_6px_20px_rgba(68,36,24,0.05)] dark:border-slate-800 dark:bg-slate-800/60"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="flex items-start gap-2 text-lg font-normal text-[#1d1a1c] dark:text-slate-100">
                    <Sparkles className="mt-1 h-4 w-4 shrink-0 text-[#f39419]" />
                    <span>{dish}</span>
                  </h4>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#5c5156] dark:text-slate-300">
                  {why}
                </p>
              </div>

              <div className="mt-3.5 space-y-1.5 border-t border-amber-200/50 pt-3 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300">
                <div className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
                  <span>
                    <strong className="text-slate-800 dark:text-slate-100">
                      {t.whereToTryLabel}
                    </strong>{' '}
                    {where}
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    <strong className="text-slate-800 dark:text-slate-100">
                      {t.bestTimeToTryLabel}
                    </strong>{' '}
                    {bestTime}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
