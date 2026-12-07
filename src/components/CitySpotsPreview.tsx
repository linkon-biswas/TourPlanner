'use client';

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Gem,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { SPOT_BN } from '@/data/bnTranslations';
import { UI_TEXT, formatNumber } from '@/lib/i18n';
import { DestinationData, Language } from '@/types/planner';

interface CitySpotsPreviewProps {
  destination: DestinationData;
  lang: Language;
  onBackToAllCities: () => void;
  onBuildRoadmap: () => void;
}

export function CitySpotsPreview({
  destination,
  lang,
  onBackToAllCities,
  onBuildRoadmap,
}: CitySpotsPreviewProps) {
  const t = UI_TEXT[lang];
  const cityName = lang === 'bn' ? destination.banglaName : destination.name;

  return (
    <section className="editorial-card animate-fade-slide-up p-5 sm:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#1d1a1c]/10 pb-5">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackToAllCities}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c5156] transition hover:text-[#1d1a1c]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backToExplore}</span>
          </button>
          <h3 className="text-2xl font-normal text-[#1d1a1c] sm:text-3xl">
            {cityName} — {formatNumber(destination.spots.length, lang)} {t.spots}
          </h3>
          <p className="text-sm text-[#5c5156]">{destination.tagline}</p>
        </div>

        <button
          type="button"
          onClick={onBuildRoadmap}
          className="inline-flex items-center gap-2 rounded-full bg-[#f39419] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(243,148,25,0.3)] transition hover:bg-[#e0820c]"
        >
          <span>
            {lang === 'bn' ? 'রোডম্যাপ তৈরি করুন' : 'Build Roadmap'}
          </span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Curated Spots Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {destination.spots.map((spot) => {
          const bn = SPOT_BN[spot.id];
          const title = lang === 'bn' ? bn?.title ?? spot.name : spot.name;
          const desc =
            lang === 'bn' ? bn?.description ?? spot.description : spot.description;
          const cluster = lang === 'bn' ? bn?.cluster ?? spot.cluster : spot.cluster;
          const hours =
            lang === 'bn' ? bn?.openingHours ?? spot.openingHours : spot.openingHours;

          return (
            <div
              key={spot.id}
              className="flex flex-col justify-between rounded-[20px] border border-white/80 bg-[#fffaf6]/90 p-4 shadow-[0_8px_24px_rgba(68,36,24,0.05)]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#1d1a1c]">
                    <MapPin className="h-3 w-3 text-[#f39419]" />
                    {cluster}
                  </span>
                  {spot.isHiddenGem && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      <Gem className="h-3 w-3 text-[#f39419]" />
                      {t.hiddenGemBadge}
                    </span>
                  )}
                </div>

                <h4 className="mt-2.5 text-lg font-normal text-[#1d1a1c]">
                  {title}
                </h4>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5c5156] sm:text-sm">
                  {desc}
                </p>
              </div>

              <div className="mt-3 flex items-center gap-1.5 border-t border-stone-200/70 pt-2.5 text-xs text-[#8a7f83]">
                <Clock className="h-3.5 w-3.5 text-[#f39419]" />
                <span className="truncate">{hours}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-center rounded-2xl border border-dashed border-stone-300/90 bg-white/60 px-4 py-3 text-center text-xs font-medium text-[#5c5156] dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
        {lang === 'bn'
          ? 'আরও নতুন স্পট ও বিস্তারিত তথ্য শীঘ্রই যুক্ত করা হচ্ছে...'
          : 'More curated spots & details coming soon...'}
      </div>

      {/* Bottom "Want to build a roadmap?" CTA */}
      <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-amber-300/60 bg-amber-50/75 p-5 text-center sm:flex-row sm:text-left">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f39419] text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-lg font-normal text-[#1d1a1c]">
              {lang === 'bn'
                ? 'এই শহরের দিনভিত্তিক রোডম্যাপ তৈরি করতে চান?'
                : 'Want to build a day-by-day roadmap?'}
            </h4>
            <p className="text-xs text-[#5c5156] sm:text-sm">
              {lang === 'bn'
                ? 'পরবর্তী ধাপে যাত্রার তারিখ, দিন ও রাত সিলেক্ট করে আপনার নিজস্ব রোডম্যাপ তৈরি করুন।'
                : 'Pick your travel date, days & nights in the next step to generate your personalized route.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBuildRoadmap}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1d1a1c] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-black/85"
        >
          <span>
            {lang === 'bn' ? 'হ্যাঁ, রোডম্যাপ বানান' : 'Build Roadmap'}
          </span>
          <ArrowRight className="h-4 w-4 text-[#f39419]" />
        </button>
      </div>
    </section>
  );
}
