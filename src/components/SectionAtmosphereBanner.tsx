'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface SectionAtmosphereBannerProps {
  image: string;
  watermark: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badgeIcon?: LucideIcon;
  topActions?: React.ReactNode;
  rightMeta?: React.ReactNode;
}

/**
 * Shared atmospheric hero header used on Explore, Hidden Gems, Food Guide, and Roadmap
 * so inner sections share the exact same scenic depth, drifting clouds, seamless peach fade,
 * and frosted serif typography as the Landing Hero.
 */
export function SectionAtmosphereBanner({
  image,
  watermark,
  eyebrow,
  title,
  subtitle,
  badgeIcon: BadgeIcon,
  topActions,
  rightMeta,
}: SectionAtmosphereBannerProps) {
  return (
    <section className="relative h-[300px] w-full overflow-hidden select-none sm:h-[340px]">
      <img
        src={image}
        alt={title}
        className="animate-ken-burns h-full w-full object-cover object-center"
      />

      {/* Top atmospheric mauve/dark gradient veil matching Landing Hero */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(22,16,20,0.58) 0%, rgba(36,24,30,0.34) 55%, rgba(247,217,198,0.42) 100%)',
        }}
      />

      {/* Background Frosted Gradient Watermark */}
      <div className="pointer-events-none absolute inset-x-0 top-[24%] z-[2] overflow-hidden text-center">
        <span
          className="animate-word-rise hero-word-gradient font-editorial-serif block uppercase tracking-[-0.02em] opacity-45"
          style={{
            fontSize: 'clamp(36px, 7.5vw, 108px)',
            lineHeight: 0.96,
          }}
        >
          {watermark}
        </span>
      </div>

      {/* Subtle Drifting Volumetric Clouds */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-[55%] overflow-hidden opacity-65"
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0%, #000 35%, #000 85%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, #000 35%, #000 85%, transparent 100%)',
        }}
      >
        <img
          src="/images/clouds-screen.jpg"
          alt=""
          className="animate-cloud-front absolute -bottom-10 left-[-8%] h-[135%] w-[116%] max-w-none object-cover opacity-70 mix-blend-screen"
        />
      </div>

      {/* Seamless Bottom Peach / Dark Slate Fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-28 bg-gradient-to-b from-transparent via-[#f7d9c6]/65 to-[#f7d9c6] dark:via-[#0c1017]/80 dark:to-[#0c1017]"
      />

      {/* Foreground Title & Actions */}
      <div className="relative z-[6] mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-12 pt-28 sm:px-6 sm:pb-14 sm:pt-24">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {topActions}
              {eyebrow && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3 py-1 text-xs tracking-wide text-white/95 backdrop-blur-md">
                  {BadgeIcon && <BadgeIcon className="h-3.5 w-3.5 text-amber-300" />}
                  <span>{eyebrow}</span>
                </span>
              )}
            </div>

            <div className="overflow-hidden">
              <h2 className="animate-word-rise font-editorial-serif text-3xl leading-tight tracking-tight text-white drop-shadow-[0_4px_20px_rgba(20,12,16,0.35)] sm:text-4xl lg:text-5xl">
                {title}
              </h2>
            </div>

            {subtitle && (
              <p className="max-w-2xl text-sm text-white/90 drop-shadow-xs sm:text-base">
                {subtitle}
              </p>
            )}
          </div>

          {rightMeta && (
            <div className="flex flex-wrap items-center gap-2.5">{rightMeta}</div>
          )}
        </div>
      </div>
    </section>
  );
}
