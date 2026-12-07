'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Compass,
  Gem,
  Heart,
  MapPin,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { DESTINATION_LIST, DESTINATIONS } from '@/data/destinations';
import { DESTINATION_BN } from '@/data/bnTranslations';
import { getCityImage } from '@/lib/cityImages';
import { UI_TEXT, formatDisplayDate, formatNumber } from '@/lib/i18n';
import { DestinationId, Language } from '@/types/planner';

interface LandingHeroProps {
  lang: Language;
  defaultDate: string;
  onExploreMore: () => void;
  onOpenHiddenGems: () => void;
  onSelectCity: (
    destinationId: DestinationId,
    overrides?: { startDate?: string; days?: number; nights?: number; trimDistant?: boolean }
  ) => void;
}

interface HeroSlide {
  id: string;
  image: string;
  destinationId: DestinationId;
  line1Key: 'heroSlide1Line1' | 'heroSlide2Line1' | 'heroSlide3Line1';
  line2Key: 'heroSlide1Line2' | 'heroSlide2Line2' | 'heroSlide3Line2';
  capTitleKey: 'heroSlide1CapTitle' | 'heroSlide2CapTitle' | 'heroSlide3CapTitle';
  capDescKey: 'heroSlide1CapDesc' | 'heroSlide2CapDesc' | 'heroSlide3CapDesc';
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'hills',
    image: '/images/hills-tea.jpg',
    destinationId: 'sylhet',
    line1Key: 'heroSlide2Line1',
    line2Key: 'heroSlide2Line2',
    capTitleKey: 'heroSlide2CapTitle',
    capDescKey: 'heroSlide2CapDesc',
  },
  {
    id: 'beach',
    image: '/images/city-coxs-bazar.jpg',
    destinationId: 'coxs-bazar',
    line1Key: 'heroSlide1Line1',
    line2Key: 'heroSlide1Line2',
    capTitleKey: 'heroSlide1CapTitle',
    capDescKey: 'heroSlide1CapDesc',
  },
  {
    id: 'peaks',
    image: '/images/city-bandarban.jpg',
    destinationId: 'bandarban',
    line1Key: 'heroSlide3Line1',
    line2Key: 'heroSlide3Line2',
    capTitleKey: 'heroSlide3CapTitle',
    capDescKey: 'heroSlide3CapDesc',
  },
];

const FEATURED_SHOWCASE: Array<{
  id: DestinationId;
  gradient: string;
  badgeEn: string;
  badgeBn: string;
}> = [
  {
    id: 'rajshahi',
    gradient: 'from-amber-900/35 via-stone-900/15 to-stone-950/85',
    badgeEn: 'Puthia & Padma',
    badgeBn: 'পুঠিয়া ও পদ্মা',
  },
  {
    id: 'sylhet',
    gradient: 'from-emerald-950/25 via-slate-900/15 to-slate-950/85',
    badgeEn: 'Tea Hills',
    badgeBn: 'চা বাগান',
  },
  {
    id: 'bogura',
    gradient: 'from-orange-950/25 via-stone-900/15 to-stone-950/85',
    badgeEn: 'Mahasthangarh',
    badgeBn: 'মহাস্থানগড়',
  },
  {
    id: 'sajek',
    gradient: 'from-indigo-950/25 via-slate-900/15 to-slate-950/85',
    badgeEn: 'Cloud Ridge',
    badgeBn: 'মেঘের উপত্যকা',
  },
  {
    id: 'coxs-bazar',
    gradient: 'from-rose-950/25 via-stone-900/15 to-stone-950/85',
    badgeEn: 'Marine Drive',
    badgeBn: 'মেরিন ড্রাইভ',
  },
  {
    id: 'bandarban',
    gradient: 'from-teal-950/30 via-slate-900/15 to-slate-950/85',
    badgeEn: 'Nilgiri Peaks',
    badgeBn: 'নীলগিরি পাহাড়',
  },
  {
    id: 'dinajpur',
    gradient: 'from-amber-950/30 via-stone-900/15 to-stone-950/85',
    badgeEn: 'Kantaji Temple',
    badgeBn: 'কান্তজিউ মন্দির',
  },
  {
    id: 'barishal',
    gradient: 'from-cyan-950/30 via-slate-900/15 to-slate-950/85',
    badgeEn: 'Floating Market',
    badgeBn: 'ভাসমান পেয়ারা হাট',
  },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function LandingHero({
  lang,
  defaultDate,
  onExploreMore,
  onOpenHiddenGems,
  onSelectCity,
}: LandingHeroProps) {
  const t = UI_TEXT[lang];

  // Slide + soft misty wipe state
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [wipeProgress, setWipeProgress] = useState(1); // 0..1 during wipe
  const wipeRafRef = useRef<number | null>(null);

  // Subtle parallax state (pointer + scroll)
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);

  // Search bar state
  const [selectedCityId, setSelectedCityId] = useState<DestinationId | null>(null);
  const [cityQuery, setCityQuery] = useState('');
  const [tripDate, setTripDate] = useState(defaultDate);
  const [hasPickedDate, setHasPickedDate] = useState(false);
  const [daysCount, setDaysCount] = useState(2);
  const [nightsCount, setNightsCount] = useState(1);
  const [hasPickedDuration, setHasPickedDuration] = useState(false);
  const [coreOnly, setCoreOnly] = useState(false);
  const [openPopover, setOpenPopover] = useState<'city' | 'date' | 'days' | null>(null);

  // Favorite heart toggles on showcase cards
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  const searchBarRef = useRef<HTMLDivElement | null>(null);

  const startSlideTransition = useCallback(
    (nextIdx: number) => {
      if (nextIdx === activeIndex) return;
      if (wipeRafRef.current) {
        cancelAnimationFrame(wipeRafRef.current);
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      setPrevIndex(activeIndex);
      setActiveIndex(nextIdx);

      if (prefersReduced) {
        setWipeProgress(1);
        setPrevIndex(null);
        return;
      }

      setWipeProgress(0);
      const startTime = performance.now();
      const duration = 1250;

      const step = (now: number) => {
        const elapsed = Math.min((now - startTime) / duration, 1);
        const eased = easeInOutCubic(elapsed);
        setWipeProgress(eased);
        if (elapsed < 1) {
          wipeRafRef.current = requestAnimationFrame(step);
        } else {
          setPrevIndex(null);
          wipeRafRef.current = null;
        }
      };

      wipeRafRef.current = requestAnimationFrame(step);
    },
    [activeIndex]
  );

  // Auto-advance every 5.6s unless user opened a search popover or prefers reduced motion
  useEffect(() => {
    if (openPopover !== null) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      startSlideTransition((activeIndex + 1) % HERO_SLIDES.length);
    }, 5600);

    return () => window.clearInterval(timer);
  }, [activeIndex, openPopover, startSlideTransition]);

  useEffect(() => {
    return () => {
      if (wipeRafRef.current) {
        cancelAnimationFrame(wipeRafRef.current);
      }
    };
  }, []);

  // Scroll parallax for clouds & hero image
  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY || 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close search bar popovers on outside click / Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        searchBarRef.current &&
        !searchBarRef.current.contains(e.target as Node)
      ) {
        setOpenPopover(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPopover(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return DESTINATION_LIST;
    return DESTINATION_LIST.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.banglaName.includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.tagline.toLowerCase().includes(q)
    );
  }, [cityQuery]);

  const selectedCity = selectedCityId ? DESTINATIONS[selectedCityId] : null;
  const selectedCityLabel = selectedCity
    ? lang === 'bn'
      ? selectedCity.banglaName
      : selectedCity.name
    : '';

  const currentSlide = HERO_SLIDES[activeIndex];
  const prevSlide = prevIndex !== null ? HERO_SLIDES[prevIndex] : null;

  // Mask progress for right-to-left soft misty wipe
  const revealPct = wipeProgress * 124;
  const maskStyle: React.CSSProperties =
    prevSlide !== null && wipeProgress < 1
      ? {
          maskImage: `linear-gradient(to left, #000 ${Math.max(
            0,
            revealPct - 24
          ).toFixed(1)}%, rgba(0,0,0,0.45) ${Math.max(
            0,
            revealPct - 10
          ).toFixed(1)}%, transparent ${revealPct.toFixed(1)}%)`,
          WebkitMaskImage: `linear-gradient(to left, #000 ${Math.max(
            0,
            revealPct - 24
          ).toFixed(1)}%, rgba(0,0,0,0.45) ${Math.max(
            0,
            revealPct - 10
          ).toFixed(1)}%, transparent ${revealPct.toFixed(1)}%)`,
        }
      : {};

  // Scroll ratios clamped neatly
  const scrollProgress = Math.min(scrollY / 650, 1);
  const cloudScrollLift = Math.min(scrollY * 0.24, 150);
  const cloudScrollOpacity = 0.56 + scrollProgress * 0.38;

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setMouseOffset({ x: nx * -18, y: ny * -12 });
  };

  const toggleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmitQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setOpenPopover(null);
    if (!selectedCityId) {
      setOpenPopover('city');
      return;
    }
    onSelectCity(selectedCityId, {
      startDate: tripDate,
      days: daysCount,
      nights: nightsCount,
      trimDistant: coreOnly,
    });
  };

  return (
    <div
      className="home-peach-surface relative w-full overflow-x-clip"
      onPointerMove={handleHeroPointerMove}
    >
      {/* ============================================================
          1. FULL-BLEED CINEMATIC HERO STAGE
         ============================================================ */}
      <section className="relative h-[100svh] min-h-[670px] max-h-[960px] w-full overflow-hidden select-none">
        {/* Outgoing Slide Layer (visible under wipe) */}
        {prevSlide && (
          <div className="absolute inset-0 z-[1]">
            <img
              src={prevSlide.image}
              alt=""
              className="h-full w-full object-cover object-center"
              style={{
                transform: `scale(1.06) translate3d(${mouseOffset.x * 0.6}px, ${
                  mouseOffset.y * 0.6 + scrollY * 0.14
                }px, 0)`,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(24,18,22,0.46) 0%, rgba(44,30,36,0.18) 46%, rgba(247,217,198,0.22) 100%)',
              }}
            />
          </div>
        )}

        {/* Active Incoming Slide Layer with Soft Misty Right-to-Left Wipe */}
        <div
          key={`slide-layer-${currentSlide.id}`}
          className="absolute inset-0 z-[2]"
          style={maskStyle}
        >
          <img
            src={currentSlide.image}
            alt={t[currentSlide.capTitleKey]}
            className="animate-ken-burns h-full w-full object-cover object-center will-change-transform"
            style={{
              transform: `translate3d(${mouseOffset.x}px, ${
                mouseOffset.y + scrollY * 0.16
              }px, 0)`,
            }}
          />

          {/* Top atmospheric dark mauve veil + cinematic contrast gradient */}
          <div
            className="absolute inset-0 dark:opacity-90"
            style={{
              background:
                'linear-gradient(180deg, rgba(22,16,20,0.52) 0%, rgba(36,24,30,0.22) 45%, rgba(28,18,22,0.12) 72%, rgba(247,217,198,0.25) 100%)',
            }}
          />

          {/* Giant Gradient-Faded Frosted Typography behind clouds */}
          <div className="pointer-events-none absolute inset-x-0 top-[18%] z-[3] flex flex-col items-center px-4 text-center sm:top-[16%] md:top-[15%]">
            <div className="overflow-hidden">
              <span
                key={`line1-${activeIndex}-${lang}`}
                className="animate-word-rise hero-word-gradient font-editorial-serif block font-normal uppercase tracking-[-0.02em]"
                style={{
                  fontSize: 'clamp(42px, 8.2vw, 126px)',
                  lineHeight: 0.94,
                  textShadow: '0 10px 40px rgba(20, 12, 16, 0.18)',
                }}
              >
                {t[currentSlide.line1Key]}
              </span>
            </div>
            <div className="mt-1 overflow-hidden">
              <span
                key={`line2-${activeIndex}-${lang}`}
                className="animate-word-rise hero-word-gradient font-editorial-serif block font-normal uppercase tracking-[-0.022em]"
                style={{
                  fontSize: 'clamp(46px, 9.4vw, 142px)',
                  lineHeight: 0.94,
                  animationDelay: '130ms',
                  textShadow: '0 10px 44px rgba(20, 12, 16, 0.2)',
                }}
              >
                {t[currentSlide.line2Key]}
              </span>
            </div>
          </div>
        </div>

        {/* Soft Misty Band gliding along the wipe frontier */}
        {prevSlide && wipeProgress > 0.02 && wipeProgress < 0.98 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-[3] w-40 blur-2xl"
            style={{
              right: `${Math.min(Math.max(revealPct - 18, -10), 108)}%`,
              background:
                'radial-gradient(closest-side, rgba(255,244,238,0.52), transparent)',
            }}
          />
        )}

        {/* Drifting Volumetric Screen-Blended Cloud Banks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-[44%] overflow-hidden"
          style={{
            opacity: cloudScrollOpacity,
            transform: `translate3d(0, ${-cloudScrollLift * 0.35}px, 0)`,
            maskImage:
              'linear-gradient(to bottom, transparent 0%, #000 32%, #000 84%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, #000 32%, #000 84%, transparent 100%)',
          }}
        >
          <img
            src="/images/clouds-screen.jpg"
            alt=""
            className="animate-cloud-back absolute -bottom-10 left-[-10%] h-[130%] w-[120%] max-w-none object-cover opacity-65 mix-blend-screen"
          />
          <img
            src="/images/clouds-screen.jpg"
            alt=""
            className="animate-cloud-front absolute -bottom-16 right-[-8%] h-[125%] w-[115%] max-w-none object-cover opacity-80 mix-blend-screen"
          />
        </div>

        {/* Seamless Bottom Fade landing cleanly on #f7d9c6 (light) or #0c1017 (dark) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-44 bg-gradient-to-b from-transparent via-[#f7d9c6]/60 to-[#f7d9c6] dark:via-[#0c1017]/75 dark:to-[#0c1017]"
        />

        {/* Right Rail (Desktop/Tablet) & Bottom Row (Mobile): Concentric Rings + 3 Round Thumbnails */}
        <div className="absolute bottom-24 left-1/2 z-[8] flex -translate-x-1/2 items-center gap-5 sm:bottom-auto sm:left-auto sm:right-[clamp(16px,5.5vw,84px)] sm:top-1/2 sm:translate-x-0 sm:-translate-y-1/2">
          {/* Connector & Animated Caption Block (desktop/tablet) */}
          <div className="hidden items-center gap-4 md:flex">
            <div
              key={`cap-${activeIndex}-${lang}`}
              className="animate-cap-reveal flex max-w-[260px] items-stretch gap-3.5 rounded-2xl border border-white/15 bg-black/25 p-3.5 text-left text-white backdrop-blur-md"
            >
              <span className="w-[2px] shrink-0 rounded-full bg-white/85" />
              <div className="min-w-0">
                <p className="font-editorial-serif text-lg leading-tight text-white">
                  {t[currentSlide.capTitleKey]}
                </p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/85">
                  {t[currentSlide.capDescKey]}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectCity(currentSlide.destinationId)}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300 transition hover:text-amber-200"
                >
                  <span>
                    {lang === 'bn'
                      ? DESTINATIONS[currentSlide.destinationId]?.banglaName
                      : DESTINATIONS[currentSlide.destinationId]?.name}
                  </span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            <span className="h-px w-8 bg-white/45" />
          </div>

          {/* Concentric Rings + 3 Round Destination Thumbnails (Row on Mobile, Column on Desktop) */}
          <div className="relative flex flex-row items-center gap-3.5 sm:flex-col sm:gap-4">
            {/* Two thin concentric rings centered behind the middle circle */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[142px] w-[142px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25 sm:h-[172px] sm:w-[172px]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15 sm:h-[264px] sm:w-[264px]"
            />

            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              const destObj = DESTINATIONS[slide.destinationId];
              const thumbLabel =
                lang === 'bn'
                  ? destObj?.banglaName ?? slide.id
                  : destObj?.name ?? slide.id;

              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => startSlideTransition(idx)}
                  aria-label={thumbLabel}
                  aria-current={isActive ? 'true' : undefined}
                  className={`group relative z-[2] overflow-hidden rounded-full border-2 transition-all duration-500 ${
                    isActive
                      ? 'h-[62px] w-[62px] scale-105 border-white shadow-[0_8px_28px_rgba(0,0,0,0.4)] sm:h-[74px] sm:w-[74px]'
                      : 'h-[48px] w-[48px] border-white/45 opacity-80 hover:scale-105 hover:border-white hover:opacity-100 sm:h-[56px] sm:w-[56px]'
                  }`}
                >
                  <img
                    src={slide.image}
                    alt={thumbLabel}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  {!isActive && (
                    <span className="absolute inset-0 bg-black/20 transition-opacity group-hover:opacity-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          2. FLOATING SEARCH & ROADMAP LAUNCH BAR
         ============================================================ */}
      <div
        ref={searchBarRef}
        className="relative z-20 mx-auto -mt-14 max-w-5xl px-4 sm:-mt-16 sm:px-6"
      >
        <form
          onSubmit={handleSubmitQuickSearch}
          className="flex flex-col divide-y divide-stone-200/80 rounded-[28px] border border-white/75 bg-white/95 p-2.5 shadow-[0_24px_60px_rgba(68,36,24,0.14)] backdrop-blur-xl transition-colors dark:divide-slate-800 dark:border-slate-700/80 dark:bg-slate-900/95 dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] md:flex-row md:items-center md:divide-x md:divide-y-0 md:rounded-full md:px-4 md:py-2"
        >
          {/* Field 1: Destination Picker */}
          <div className="relative flex-1 px-3 py-2 md:py-1.5">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((p) => (p === 'city' ? null : 'city'))
              }
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a7f83] dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-[#f39419]" />
                  {t.heroSearchWhere}
                </span>
                <p
                  className={`mt-0.5 truncate text-sm font-bold sm:text-base ${
                    selectedCity
                      ? 'text-[#1d1a1c] dark:text-white'
                      : 'text-[#8a7f83] dark:text-slate-400'
                  }`}
                >
                  {selectedCity
                    ? lang === 'bn'
                      ? selectedCity.banglaName
                      : selectedCity.name
                    : lang === 'bn'
                      ? 'শহর বেছে নিন'
                      : 'Select destination'}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#8a7f83]" />
            </button>

            {openPopover === 'city' && (
              <div className="absolute left-0 top-[calc(100%+12px)] z-40 w-full min-w-[280px] rounded-2xl border border-stone-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:w-80">
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={t.heroSearchWherePlaceholder}
                  autoFocus
                  className="mb-2.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-[#1d1a1c] outline-none focus:border-[#f39419] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                  {filteredCities.map((dest) => {
                    const bnMeta = DESTINATION_BN[dest.id];
                    const active = dest.id === selectedCityId;
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => {
                          setSelectedCityId(dest.id);
                          setOpenPopover(null);
                          setCityQuery('');
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                          active
                            ? 'bg-amber-50 font-bold text-amber-900 dark:bg-teal-950/70 dark:text-teal-300'
                            : 'text-[#1d1a1c] hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div>
                          <div className="font-semibold">
                            {lang === 'bn' ? dest.banglaName : dest.name}
                          </div>
                          <div className="text-[11px] text-[#8a7f83] dark:text-slate-400">
                            {lang === 'bn'
                              ? bnMeta?.region ?? dest.region
                              : dest.region}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#5c5156] dark:text-slate-400">
                          {formatNumber(dest.spots.length, lang)}{' '}
                          {t.heroSpotsLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Field 2: Trip Date */}
          <div className="relative flex-1 px-3 py-2 md:py-1.5">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((p) => (p === 'date' ? null : 'date'))
              }
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a7f83] dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5 text-[#f39419]" />
                  {t.heroSearchDate}
                </span>
                <p
                  className={`mt-0.5 truncate text-sm font-bold sm:text-base ${
                    hasPickedDate
                      ? 'text-[#1d1a1c] dark:text-white'
                      : 'text-[#8a7f83] dark:text-slate-400'
                  }`}
                >
                  {hasPickedDate
                    ? formatDisplayDate(tripDate, lang)
                    : lang === 'bn'
                      ? 'তারিখ বেছে নিন'
                      : 'Select date'}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#8a7f83]" />
            </button>

            {openPopover === 'date' && (
              <div className="absolute left-0 top-[calc(100%+12px)] z-40 w-full min-w-[240px] rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                <label className="mb-1.5 block text-xs font-bold text-[#5c5156] dark:text-slate-300">
                  {t.heroSearchDate}
                </label>
                <input
                  type="date"
                  value={tripDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setTripDate(e.target.value);
                      setHasPickedDate(true);
                      setOpenPopover(null);
                    }
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-[#1d1a1c] outline-none focus:border-[#f39419] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            )}
          </div>

          {/* Field 3: Days Stepper + City Core Toggle */}
          <div className="relative flex-1 px-3 py-2 md:py-1.5">
            <button
              type="button"
              onClick={() => {
                setHasPickedDuration(true);
                setOpenPopover((p) => (p === 'days' ? null : 'days'));
              }}
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a7f83] dark:text-slate-400">
                  <Compass className="h-3.5 w-3.5 text-[#f39419]" />
                  {t.heroSearchDays}
                </span>
                <p
                  className={`mt-0.5 truncate text-sm font-bold sm:text-base ${
                    hasPickedDuration
                      ? 'text-[#1d1a1c] dark:text-white'
                      : 'text-[#8a7f83] dark:text-slate-400'
                  }`}
                >
                  {hasPickedDuration ? (
                    <>
                      {formatNumber(daysCount, lang)}{' '}
                      {lang === 'bn' ? 'দিন' : daysCount === 1 ? 'Day' : 'Days'} ·{' '}
                      {formatNumber(nightsCount, lang)}{' '}
                      {lang === 'bn' ? 'রাত' : nightsCount === 1 ? 'Night' : 'Nights'}
                      {coreOnly ? ` · ${t.heroCoreOnlyShort}` : ''}
                    </>
                  ) : lang === 'bn' ? (
                    'সময়কাল বেছে নিন'
                  ) : (
                    'Select duration'
                  )}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#8a7f83]" />
            </button>

            {openPopover === 'days' && (
              <div className="absolute right-0 top-[calc(100%+12px)] z-40 w-full min-w-[260px] space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1d1a1c] dark:text-white">
                    {lang === 'bn' ? 'দিন' : 'Days'}
                  </span>
                  <div className="inline-flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const nextD = Math.max(1, daysCount - 1);
                        setDaysCount(nextD);
                        setNightsCount(Math.max(0, nextD - 1));
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 text-[#1d1a1c] hover:bg-stone-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-extrabold text-[#1d1a1c]">
                      {formatNumber(daysCount, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextD = Math.min(5, daysCount + 1);
                        setDaysCount(nextD);
                        setNightsCount(Math.max(0, nextD - 1));
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 text-[#1d1a1c] hover:bg-stone-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1d1a1c]">
                    {lang === 'bn' ? 'রাত' : 'Nights'}
                  </span>
                  <div className="inline-flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setNightsCount((n) => Math.max(0, n - 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 text-[#1d1a1c] hover:bg-stone-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-extrabold text-[#1d1a1c]">
                      {formatNumber(nightsCount, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNightsCount((n) => Math.min(6, n + 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 text-[#1d1a1c] hover:bg-stone-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200/80 bg-stone-50 px-3 py-2 text-xs font-semibold text-[#5c5156] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={coreOnly}
                    onChange={(e) => setCoreOnly(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#f39419]"
                  />
                  <span>{t.cityCoreOnly}</span>
                </label>
              </div>
            )}
          </div>

          {/* Primary Action Button */}
          <div className="pt-2 md:pl-3 md:pt-0">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#f39419] px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(243,148,25,0.34)] transition hover:bg-[#e0820c] active:scale-[0.98] md:w-auto"
            >
              <Send className="h-4 w-4" />
              <span>{t.heroSearchCta}</span>
            </button>
          </div>
        </form>
      </div>

      {/* ============================================================
          3. RECOMMENDED BANGLADESH PLACES SHOWCASE (8 CARDS)
         ============================================================ */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pt-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-editorial-serif text-3xl font-normal tracking-tight text-[#1d1a1c] dark:text-white sm:text-4xl">
              {t.heroRecTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#5c5156] dark:text-slate-300 sm:text-base">
              {t.heroRecSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenHiddenGems}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1d1a1c]/15 bg-white/70 px-4 py-2 text-xs font-bold text-[#1d1a1c] backdrop-blur-sm transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800 sm:text-sm"
            >
              <Gem className="h-3.5 w-3.5 text-[#f39419]" />
              <span>{t.landingCtaSample}</span>
            </button>

            <button
              type="button"
              onClick={onExploreMore}
              className="inline-flex items-center gap-2 rounded-full bg-[#1d1a1c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-black/85 dark:bg-teal-600 dark:hover:bg-teal-500 sm:text-sm"
            >
              <span>{t.heroSeeAll}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 8-Card Photo Grid matching warm sunset editorial styling */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_SHOWCASE.map((item) => {
            const dest = DESTINATIONS[item.id];
            if (!dest) return null;

            const bnMeta = DESTINATION_BN[dest.id];
            const name = lang === 'bn' ? dest.banglaName : dest.name;
            const region = lang === 'bn' ? bnMeta?.region ?? dest.region : dest.region;
            const tagline = lang === 'bn' ? bnMeta?.tagline ?? dest.tagline : dest.tagline;
            const isLiked = Boolean(likedIds[dest.id]);

            return (
              <div
                key={dest.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectCity(dest.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCity(dest.id);
                  }
                }}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[22px] border border-white/60 bg-white/75 shadow-[0_12px_32px_rgba(68,36,24,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(68,36,24,0.15)] dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={getCityImage(item.id)}
                    alt={name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-t ${item.gradient}`}
                  />

                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#1d1a1c] backdrop-blur-sm">
                    {lang === 'bn' ? item.badgeBn : item.badgeEn}
                  </span>

                  <button
                    type="button"
                    aria-label={isLiked ? 'Remove favorite' : 'Save favorite'}
                    onClick={(e) => toggleLike(dest.id, e)}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:scale-110 hover:bg-black/45"
                  >
                    <Heart
                      className={`h-4 w-4 transition ${
                        isLiked
                          ? 'fill-[#ff4d5e] text-[#ff4d5e]'
                          : 'text-white'
                      }`}
                    />
                  </button>

                  <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
                    <h3 className="font-editorial-serif text-2xl leading-none drop-shadow">
                      {name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                      {formatNumber(dest.spots.length, lang)} {t.heroSpotsLabel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center gap-1 text-xs font-semibold text-[#8a7f83] dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-[#f39419]" />
                      <span>{region}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5c5156] dark:text-slate-300">
                      {tagline}
                    </p>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-stone-200/70 pt-2.5 text-xs font-bold text-[#1d1a1c] dark:border-slate-800 dark:text-teal-400">
                    <span>{t.exploreCityAction}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 3 Key Highlights Strip (subtle peach-matched editorial cards) */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex items-start gap-3.5 rounded-2xl border border-white/70 bg-white/65 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1d1a1c] dark:text-white">
                {t.pillar1Title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5c5156] dark:text-slate-400">
                {t.pillar1Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-white/70 bg-white/65 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
              <Gem className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1d1a1c] dark:text-white">
                {t.pillar2Title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5c5156] dark:text-slate-400">
                {t.pillar2Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl border border-white/70 bg-white/65 p-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1d1a1c] dark:text-white">
                {t.pillar3Title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5c5156] dark:text-slate-400">
                {t.pillar3Desc}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
