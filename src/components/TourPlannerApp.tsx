'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { jsPDF } from 'jspdf';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CalendarCheck,
  Check,
  Compass,
  Gem,
  Home,
  Languages,
  ListChecks,
  Map as MapIcon,
  MapPin,
  Menu,
  Printer,
  RotateCcw,
  Share2,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { DESTINATIONS } from '@/data/destinations';
import { getCityImage } from '@/lib/cityImages';
import { UI_TEXT, formatNumber } from '@/lib/i18n';
import { generateTripPlan, getWeekdayFromIsoDate } from '@/lib/planner';
import {
  AppSection,
  DEFAULT_START_DATE,
  DEFAULT_TRIP_INPUT,
  decodeTripFromSearchParams,
  encodeTripToSearchParams,
} from '@/lib/urlState';
import {
  DestinationId,
  ItineraryStop,
  Language,
  SpotOverride,
  TripInput,
} from '@/types/planner';
import { AlertsStrip } from './AlertsStrip';
import { CitySpotsPreview } from './CitySpotsPreview';
import { ExploreDestinationsGrid } from './ExploreDestinationsGrid';
import { FoodGuideDirectory } from './FoodGuideDirectory';
import { FoodRecommendations } from './FoodRecommendations';
import { HiddenGemsDirectory } from './HiddenGemsDirectory';
import { ItineraryTimeline } from './ItineraryTimeline';
import { LandingHero } from './LandingHero';
import { PlannerForm } from './PlannerForm';
import { PrintableSummary } from './PrintableSummary';
import { ReportUpdateModal } from './ReportUpdateModal';
import { SectionAtmosphereBanner } from './SectionAtmosphereBanner';

const RouteMap = dynamic(() => import('./RouteMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[480px] items-center justify-center rounded-2xl border border-stone-200 bg-white text-sm font-semibold text-zinc-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      Loading Interactive Map...
    </div>
  ),
});

interface TourPlannerAppProps {
  initialInput: TripInput;
  initialTrimDistant: boolean;
  initialSection?: AppSection;
  defaultStartDate?: string;
}

interface SavedPlanEntry {
  destinationId: DestinationId;
  startDate: string;
  days: number;
  nights: number;
  trimDistant: boolean;
  visitedStopIds: string[];
  savedAt: string;
}

const SAVED_PLANS_KEY = 'tourplanner-saved-plans-v1';
const SAVED_PLANS_EVENT = 'tourplanner-saved-plans-change';
const EMPTY_SAVED_PLANS: SavedPlanEntry[] = [];
let cachedSavedRaw: string | null = null;
let cachedSavedParsed: SavedPlanEntry[] = EMPTY_SAVED_PLANS;

interface LastTripActivity {
  destinationId: DestinationId;
  startDate: string;
  days: number;
  nights: number;
  trimDistant: boolean;
  updatedAt: string;
}

const LAST_TRIP_KEY = 'tourplanner-last-trip-v2';
const LAST_TRIP_EVENT = 'tourplanner-last-trip-change';
let cachedLastTripRaw: string | null = null;
let cachedLastTripParsed: LastTripActivity | null = null;

function subscribeLastTrip(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(LAST_TRIP_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(LAST_TRIP_EVENT, callback);
  };
}

function getLastTripSnapshot(): LastTripActivity | null {
  try {
    const raw = window.localStorage.getItem(LAST_TRIP_KEY);
    if (raw === cachedLastTripRaw) return cachedLastTripParsed;
    cachedLastTripRaw = raw;
    cachedLastTripParsed = raw ? (JSON.parse(raw) as LastTripActivity) : null;
    return cachedLastTripParsed;
  } catch {
    return null;
  }
}

function getServerLastTripSnapshot(): LastTripActivity | null {
  return null;
}

function subscribeSavedPlans(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(SAVED_PLANS_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(SAVED_PLANS_EVENT, callback);
  };
}

function getSavedPlansSnapshot(): SavedPlanEntry[] {
  try {
    const raw = window.localStorage.getItem(SAVED_PLANS_KEY);
    if (raw === cachedSavedRaw) return cachedSavedParsed;
    cachedSavedRaw = raw;
    if (!raw) {
      cachedSavedParsed = EMPTY_SAVED_PLANS;
      return cachedSavedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedSavedParsed = Array.isArray(parsed) ? parsed : EMPTY_SAVED_PLANS;
    return cachedSavedParsed;
  } catch {
    return cachedSavedParsed;
  }
}

function getServerSavedPlansSnapshot(): SavedPlanEntry[] {
  return EMPTY_SAVED_PLANS;
}

export function TourPlannerApp({
  initialInput,
  initialTrimDistant,
  initialSection = 'home',
  defaultStartDate = DEFAULT_START_DATE,
}: TourPlannerAppProps) {
  const [input, setInput] = useState<TripInput>(initialInput);
  const [trimDistant, setTrimDistant] = useState<boolean>(initialTrimDistant);
  const [lang, setLang] = useState<Language>(initialInput.lang ?? 'en');
  const [activeSection, setActiveSection] = useState<AppSection>(initialSection);
  const [resetCount, setResetCount] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [focusedStopId, setFocusedStopId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'roadmap' | 'map'>('roadmap');
  const [spotOverrides, setSpotOverrides] = useState<Record<string, SpotOverride>>({});
  const [reportingStop, setReportingStop] = useState<ItineraryStop | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [sectionHistory, setSectionHistory] = useState<AppSection[]>([]);
  const savedPlans = useSyncExternalStore(
    subscribeSavedPlans,
    getSavedPlansSnapshot,
    getServerSavedPlansSnapshot,
  );
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [exploreCityPreviewId, setExploreCityPreviewId] =
    useState<DestinationId | null>(null);
  const [isExploreBuilder, setIsExploreBuilder] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [dismissedResume, setDismissedResume] = useState(false);
  const lastTrip = useSyncExternalStore(
    subscribeLastTrip,
    getLastTripSnapshot,
    getServerLastTripSnapshot,
  );
  const [checkingVisitSpotId, setCheckingVisitSpotId] = useState<string | null>(
    null,
  );
  const [visitCheckNotice, setVisitCheckNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const t = UI_TEXT[lang];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleScroll = () => {
      const threshold = activeSection === 'home' ? window.innerHeight * 0.25 : 95;
      setScrolledPastHero(window.scrollY > threshold);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeSection]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const decoded = decodeTripFromSearchParams(
        new URLSearchParams(window.location.search),
        defaultStartDate,
      );
      setInput(decoded.input);
      setTrimDistant(decoded.trimDistant);
      setLang(decoded.input.lang ?? 'en');
      setActiveSection(decoded.initialSection);
      setFocusedStopId(null);
      setSelectedDay('all');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [defaultStartDate]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const syncUrl = (
    nextInput: TripInput,
    nextTrim: boolean,
    nextLang: Language,
    nextSection: AppSection,
    pushHistory = false,
  ) => {
    if (typeof window === 'undefined') return;
    const qs = encodeTripToSearchParams(
      { ...nextInput, lang: nextLang },
      nextTrim,
      nextSection,
    ).toString();
    const targetUrl = qs ? `?${qs}` : window.location.pathname;
    if (pushHistory) {
      window.history.pushState(null, '', targetUrl);
    } else {
      window.history.replaceState(null, '', targetUrl);
    }
  };

  const navigateSection = (section: AppSection) => {
    if (section !== activeSection) {
      setSectionHistory((prev) => [...prev.slice(-12), activeSection]);
    }
    setActiveSection(section);
    syncUrl(input, trimDistant, lang, section, section !== activeSection);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleGoBack = () => {
    const prevSection = sectionHistory[sectionHistory.length - 1];
    if (prevSection) {
      setSectionHistory((prev) => prev.slice(0, -1));
      setActiveSection(prevSection);
      syncUrl(input, trimDistant, lang, prevSection, false);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    const fallbackSection: AppSection =
      activeSection === 'roadmap' ? 'explore' : 'home';
    setActiveSection(fallbackSection);
    syncUrl(input, trimDistant, lang, fallbackSection, false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleInputChange = (next: TripInput) => {
    setInput(next);
    setFocusedStopId(null);
    if (selectedDay !== 'all' && selectedDay > next.days) {
      setSelectedDay('all');
    }
    syncUrl(next, trimDistant, lang, activeSection);
  };

  const handleSelectCity = (
    destinationId: DestinationId,
    overrides?: {
      startDate?: string;
      days?: number;
      nights?: number;
      trimDistant?: boolean;
    },
  ) => {
    const nextStartDate =
      overrides?.startDate ?? input.startDate ?? defaultStartDate;
    const nextDays = overrides?.days ?? input.days;
    const nextNights =
      typeof overrides?.nights === 'number'
        ? overrides.nights
        : Math.max(0, nextDays - 1);
    const nextTrim =
      typeof overrides?.trimDistant === 'boolean'
        ? overrides.trimDistant
        : trimDistant;
    const nextInput: TripInput = {
      ...input,
      destinationId,
      startDate: nextStartDate,
      startWeekday: getWeekdayFromIsoDate(nextStartDate),
      days: nextDays,
      nights: nextNights,
    };
    if (activeSection !== 'roadmap') {
      setSectionHistory((prev) => [...prev.slice(-12), activeSection]);
    }
    setExploreCityPreviewId(null);
    setInput(nextInput);
    setTrimDistant(nextTrim);
    setFocusedStopId(null);
    setSelectedDay('all');
    setMobileView('roadmap');
    setActiveSection('roadmap');
    syncUrl(nextInput, nextTrim, lang, 'roadmap', true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenCityPreview = (destinationId: DestinationId) => {
    setExploreCityPreviewId(destinationId);
    setInput((prev) => ({ ...prev, destinationId }));
    if (activeSection !== 'explore') {
      setSectionHistory((prev) => [...prev.slice(-12), activeSection]);
      setActiveSection('explore');
      syncUrl({ ...input, destinationId }, trimDistant, lang, 'explore', true);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLangChange = (nextLang: Language) => {
    setLang(nextLang);
    const updatedInput = { ...input, lang: nextLang };
    setInput(updatedInput);
    syncUrl(updatedInput, trimDistant, nextLang, activeSection);
  };

  const handleToggleTrimDistant = (trim: boolean) => {
    setTrimDistant(trim);
    setFocusedStopId(null);
    syncUrl(input, trim, lang, activeSection);
  };

  const plan = useMemo(() => {
    if (!input.destinationId) return null;
    return generateTripPlan(
      { ...input, destinationId: input.destinationId },
      {
        trimDistant,
        spotOverrides,
        includeFoodStops: false,
        lang,
      },
    );
  }, [input, trimDistant, spotOverrides, lang]);

  const totalPlacesCount = useMemo(
    () => (plan ? plan.days.reduce((sum, d) => sum + d.stops.length, 0) : 0),
    [plan],
  );

  const handleShareLink = async () => {
    const qs = encodeTripToSearchParams(
      { ...input, lang },
      trimDistant,
      activeSection,
    ).toString();
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ''}`
        : qs
          ? `?${qs}`
          : '/';

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      showToast(t.toastCopied);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast(t.toastLinkUpdated);
    }
  };

  const handlePrintPdf = () => {
    if (typeof window === 'undefined' || !plan) return;

    const isMobileDevice =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

    if (isMobileDevice) {
      try {
        const doc = new jsPDF({ unit: 'pt', format: 'a4' });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 40;
        const maxWidth = pageWidth - margin * 2;
        let y = 48;

        const addLine = (
          text: string,
          fontSize: number,
          bold = false,
          gapAfter = 6,
        ) => {
          doc.setFont('helvetica', bold ? 'bold' : 'normal');
          doc.setFontSize(fontSize);
          const lines = doc.splitTextToSize(text, maxWidth) as string[];
          for (const line of lines) {
            if (y > pageHeight - 48) {
              doc.addPage();
              y = 48;
            }
            doc.text(line, margin, y);
            y += fontSize * 1.35;
          }
          y += gapAfter;
        };

        addLine(`GhureBerai - ${plan.destination.name}`, 18, true, 4);
        addLine(
          `${plan.days.length} ${plan.days.length === 1 ? 'Day' : 'Days'} · ${plan.destination.region}`,
          11,
          false,
          14,
        );

        for (const day of plan.days) {
          addLine(`Day ${day.dayNumber} - ${day.title}`, 13, true, 4);
          day.stops.forEach((s, idx) => {
            addLine(`${idx + 1}. ${s.title} (${s.timeRange})`, 11, true, 2);
            if (s.description) {
              addLine(s.description, 10, false, 6);
            }
          });
          y += 6;
        }

        const pdfBlob = doc.output('blob');
        const blobUrl = URL.createObjectURL(pdfBlob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `ghureberai-${plan.destination.id}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.open(blobUrl, '_blank');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        showToast(
          lang === 'bn'
            ? 'পিডিএফ ডাউনলোড সম্পন্ন হয়েছে!'
            : 'PDF downloaded!',
        );
        return;
      } catch {
        // Fallback to print if PDF generation fails
      }
    }

    try {
      window.print();
    } catch {
      // Ignore if WebView blocks window.print
    }
  };

  useEffect(() => {
    if (activeSection !== 'roadmap' || !input.destinationId) return;
    try {
      const payload: LastTripActivity = {
        destinationId: input.destinationId,
        startDate: input.startDate ?? defaultStartDate,
        days: input.days,
        nights: input.nights,
        trimDistant,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      window.localStorage.setItem(LAST_TRIP_KEY, JSON.stringify(payload));
      window.dispatchEvent(new Event(LAST_TRIP_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    activeSection,
    input.destinationId,
    input.startDate,
    input.days,
    input.nights,
    trimDistant,
    defaultStartDate,
  ]);

  const handleReset = () => {
    const resetInput: TripInput = {
      ...DEFAULT_TRIP_INPUT,
      destinationId: null,
      startDate: defaultStartDate,
      startWeekday: getWeekdayFromIsoDate(defaultStartDate),
      lang,
    };
    setInput(resetInput);
    setTrimDistant(false);
    setSelectedDay('all');
    setFocusedStopId(null);
    setMobileView('roadmap');
    setSpotOverrides({});
    setActiveSection('home');
    setResetCount((c) => c + 1);
    try {
      window.localStorage.removeItem(LAST_TRIP_KEY);
      window.dispatchEvent(new Event(LAST_TRIP_EVENT));
    } catch {
      // Ignore storage errors
    }
    syncUrl(resetInput, false, lang, 'home');
    showToast(t.toastReset);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const persistSavedPlans = (next: SavedPlanEntry[]) => {
    const serialized = JSON.stringify(next);
    cachedSavedRaw = serialized;
    cachedSavedParsed = next;
    try {
      window.localStorage.setItem(SAVED_PLANS_KEY, serialized);
    } catch {
      // Fallback to in-memory cache if storage is restricted
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(SAVED_PLANS_EVENT));
    }
  };

  const activeSavedPlan = input.destinationId
    ? savedPlans.find((p) => p.destinationId === input.destinationId) ?? null
    : null;

  const handleSaveCurrentPlan = () => {
    if (!input.destinationId) return;
    const entry: SavedPlanEntry = {
      destinationId: input.destinationId,
      startDate: input.startDate ?? defaultStartDate,
      days: input.days,
      nights: input.nights,
      trimDistant,
      visitedStopIds: activeSavedPlan?.visitedStopIds ?? [],
      savedAt: new Date().toISOString().slice(0, 10),
    };
    const next = [
      entry,
      ...savedPlans.filter((p) => p.destinationId !== input.destinationId),
    ];
    persistSavedPlans(next);
    showToast(t.toastPlanSaved);
  };

  const getDistanceMeters = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number => {
    const R = 6371000;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const commitVisitedToggle = (spotId: string) => {
    if (!input.destinationId) return;
    const currentVisited = activeSavedPlan?.visitedStopIds ?? [];
    const nextVisited = currentVisited.includes(spotId)
      ? currentVisited.filter((id) => id !== spotId)
      : [...currentVisited, spotId];
    const entry: SavedPlanEntry = {
      destinationId: input.destinationId,
      startDate: input.startDate ?? defaultStartDate,
      days: input.days,
      nights: input.nights,
      trimDistant,
      visitedStopIds: nextVisited,
      savedAt: activeSavedPlan?.savedAt ?? new Date().toISOString().slice(0, 10),
    };
    const next = [
      entry,
      ...savedPlans.filter((p) => p.destinationId !== input.destinationId),
    ];
    persistSavedPlans(next);
  };

  const handleToggleVisitedStop = (spotId: string) => {
    if (!input.destinationId || !plan) return;
    const currentVisited = activeSavedPlan?.visitedStopIds ?? [];

    // Allow unmarking without GPS check
    if (currentVisited.includes(spotId)) {
      commitVisitedToggle(spotId);
      return;
    }

    const targetSpot = plan.destination.spots.find((s) => s.id === spotId);
    if (!targetSpot) return;

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast(
        lang === 'bn'
          ? 'আপনার ডিভাইসে লোকেশন (GPS) সাপোর্ট পাওয়া যায়নি।'
          : 'Geolocation is not supported on this device.',
      );
      return;
    }

    setCheckingVisitSpotId(spotId);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCheckingVisitSpotId(null);
        const dist = Math.round(
          getDistanceMeters(
            pos.coords.latitude,
            pos.coords.longitude,
            targetSpot.lat,
            targetSpot.lng,
          ),
        );
        if (dist <= 100) {
          commitVisitedToggle(spotId);
          showToast(
            lang === 'bn'
              ? `লোকেশন যাচাই সম্পন্ন (${formatNumber(dist, lang)} মিটার)! ভিজিটেড হিসেবে সেভ হয়েছে।`
              : `Location verified (${dist}m away)! Marked as visited.`,
          );
        } else {
          showToast(
            lang === 'bn'
              ? `আপনি স্পট থেকে প্রায় ${formatNumber(dist, lang)} মিটার দূরে আছেন। মার্ক ভিজিটেড করতে ১০০ মিটারের মধ্যে থাকতে হবে।`
              : `You are ~${dist}m away. Move within 100m to mark it visited.`,
          );
        }
      },
      () => {
        setCheckingVisitSpotId(null);
        showToast(
          lang === 'bn'
            ? 'ভিজিটেড মার্ক করতে আপনার ফোনের লোকেশন (GPS) অন করুন এবং পারমিশন দিন।'
            : 'Turn on your device location (GPS) and allow permission to mark this spot as visited.',
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  const handleOpenSavedPlan = (entry: SavedPlanEntry) => {
    setIsSavedDrawerOpen(false);
    handleSelectCity(entry.destinationId, {
      startDate: entry.startDate,
      days: entry.days,
      trimDistant: entry.trimDistant,
    });
  };

  const handleRemoveSavedPlan = (destinationId: DestinationId) => {
    persistSavedPlans(savedPlans.filter((p) => p.destinationId !== destinationId));
    if (lastTrip?.destinationId === destinationId) {
      try {
        window.localStorage.removeItem(LAST_TRIP_KEY);
        window.dispatchEvent(new Event(LAST_TRIP_EVENT));
      } catch {
        // Ignore storage errors
      }
    }
    if (activeSection === 'roadmap' && input.destinationId === destinationId) {
      setIsSavedDrawerOpen(false);
      navigateSection('home');
    }
  };

  const handleReportSubmit = (override: SpotOverride) => {
    setSpotOverrides((prev) => ({
      ...prev,
      [override.spotId]: override,
    }));
    setReportingStop(null);
    showToast(t.toastUpdateSaved);
  };

  const heroPrimaryName = plan
    ? lang === 'bn'
      ? plan.destination.banglaName
      : plan.destination.name
    : '';
  const heroSecondaryName = plan
    ? lang === 'bn'
      ? plan.destination.name
      : plan.destination.banglaName
    : '';

  const navItems: Array<{
    id: AppSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'home', label: t.navHome, icon: Home, visible: true },
    {
      id: 'explore',
      label: t.navExplore,
      icon: Compass,
      visible: activeSection !== 'roadmap',
    },
    { id: 'hidden-gems', label: t.navHiddenGems, icon: Gem, visible: true },
    { id: 'food-guide', label: t.navFoodGuide, icon: UtensilsCrossed, visible: true },
    {
      id: 'roadmap',
      label: plan ? `${t.navRoadmap}: ${heroPrimaryName}` : t.navRoadmap,
      icon: MapPin,
      visible: Boolean(plan),
    },
  ];

  const isHeroTransparentNav = !scrolledPastHero;

  const roadmapHeroImage = plan
    ? getCityImage(plan.destination.id)
    : '/images/hero-river.jpg';

  return (
    <>
      <div
        className={`no-print app-peach-surface min-h-screen transition-colors duration-300 ${
          activeSection === 'home' ? 'pb-0' : 'pb-16'
        }`}
      >

        {/* Unified Atmospheric Navbar (Scrolls naturally with the page, never fixed) */}
        <header
          className={`${
            isHeroTransparentNav
              ? 'absolute inset-x-0 top-0 z-30 border-b border-white/25 bg-black/15 text-white backdrop-blur-[2px]'
              : 'relative z-30 border-b border-[#1d1a1c]/10 bg-[#f7d9c6]/95 text-[#1d1a1c] shadow-xs dark:border-slate-800 dark:bg-slate-900/95 dark:text-white'
          } transition-colors duration-300`}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2.5 sm:px-6 lg:grid lg:grid-cols-3 lg:items-center">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3 lg:justify-self-start">
              {activeSection !== 'home' && (
                <button
                  type="button"
                  onClick={handleGoBack}
                  aria-label={t.navBack}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition active:scale-95 sm:h-9 sm:gap-1.5 sm:px-3 ${
                    isHeroTransparentNav
                      ? 'border-white/30 bg-white/15 text-white backdrop-blur-sm hover:bg-white/25'
                      : 'border-[#1d1a1c]/15 bg-white/80 text-[#1d1a1c] shadow-2xs hover:bg-white'
                  }`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline sm:inline">{t.navBack}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateSection('home')}
                className="flex min-w-0 items-center gap-2 text-left transition hover:opacity-85 sm:gap-3"
              >
                <img
                  src="/images/ghureberai-logo.svg"
                  alt="GhureBerai Logo"
                  className="h-8 w-8 shrink-0 rounded-xl shadow-xs sm:h-10 sm:w-10"
                />
                <div className="min-w-0">
                  <h1
                    className={`truncate text-lg font-normal tracking-tight sm:text-2xl ${
                      isHeroTransparentNav ? 'text-white' : 'text-[#1d1a1c]'
                    }`}
                  >
                    {lang === 'bn' ? 'ঘুরেবেড়াই' : 'GhureBerai'}
                  </h1>
                  <p
                    className={`hidden text-[11px] font-medium 2xl:block ${
                      isHeroTransparentNav ? 'text-white/80' : 'text-zinc-500'
                    }`}
                  >
                    {t.appSubtitle}
                  </p>
                </div>
              </button>
            </div>

            {/* Primary Menu Navigation Tabs */}
            <nav
              aria-label="Primary sections"
              className={`order-3 flex w-full items-center justify-center gap-1 overflow-x-auto border-t pt-2 lg:order-2 lg:w-auto lg:justify-self-center lg:border-t-0 lg:pt-0 ${
                isHeroTransparentNav
                  ? 'border-white/15'
                  : 'border-stone-100 dark:border-slate-800'
              }`}
            >
              {navItems
                .filter(
                  (item) =>
                    item.visible &&
                    (item.id === 'home' ||
                      item.id === 'explore' ||
                      (item.id === 'roadmap' &&
                        (activeSection === 'roadmap' || Boolean(lastTrip)))),
                )
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateSection(item.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                        active
                          ? isHeroTransparentNav
                            ? 'bg-white/25 text-white ring-1 ring-white/40 backdrop-blur-xs'
                            : 'bg-[#1d1a1c] text-white shadow-xs dark:bg-teal-600'
                          : isHeroTransparentNav
                            ? 'text-white/90 hover:bg-white/15 hover:text-white'
                            : 'text-[#5c5156] hover:bg-white/60 hover:text-[#1d1a1c] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
            </nav>

            {/* Right Actions: Roadmap-only (Saved, Share, PDF) + 3-line Menu */}
            <div className="relative order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:order-3 lg:ml-0 lg:justify-self-end">
              {activeSection === 'roadmap' && plan && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsSavedDrawerOpen(true)}
                    className="hidden h-9 items-center gap-1.5 rounded-xl border border-amber-300/70 bg-amber-50/90 px-2.5 text-xs font-semibold text-[#1d1a1c] transition hover:bg-amber-100 active:scale-95 sm:inline-flex"
                  >
                    <Bookmark className="h-3.5 w-3.5 text-[#f39419]" />
                    <span>{t.savedPlansTitle}</span>
                    {savedPlans.length > 0 && (
                      <span className="rounded-full bg-[#f39419] px-1.5 py-0.2 text-[10px] font-bold text-white">
                        {formatNumber(savedPlans.length, lang)}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleShareLink}
                    className="hidden h-9 items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-2.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 active:scale-95 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60 sm:inline-flex"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedLink ? t.copied : t.share}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintPdf}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-zinc-900 px-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-zinc-800 active:scale-95 dark:bg-teal-600 dark:hover:bg-teal-500 sm:h-9 sm:px-3"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.savePdf}</span>
                  </button>
                </>
              )}

              {/* 3-line Menu Button for Secondary Sections & Utilities */}
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                aria-expanded={isMoreMenuOpen}
                aria-label={lang === 'bn' ? 'মেনু' : 'Menu'}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95 ${
                  isHeroTransparentNav
                    ? 'border-white/25 bg-white/15 text-white backdrop-blur-sm hover:bg-white/25'
                    : 'border-stone-200 bg-white text-zinc-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {isMoreMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>

              {isMoreMenuOpen && (
                <div className="absolute right-0 top-11 z-50 w-60 rounded-2xl border border-stone-200 bg-white p-2 text-zinc-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                  {lastTrip && DESTINATIONS[lastTrip.destinationId] && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        handleSelectCity(lastTrip.destinationId, {
                          startDate: lastTrip.startDate,
                          days: lastTrip.days,
                          nights: lastTrip.nights,
                          trimDistant: lastTrip.trimDistant,
                        });
                      }}
                      className="mb-1 flex w-full items-center justify-between rounded-xl bg-amber-50 px-3 py-2 text-left text-xs font-semibold text-amber-950 transition hover:bg-amber-100 dark:bg-teal-950/50 dark:text-teal-200"
                    >
                      <span className="truncate">
                        {lang === 'bn' ? 'আগের ট্রিপ:' : 'Resume:'}{' '}
                        {lang === 'bn'
                          ? DESTINATIONS[lastTrip.destinationId].banglaName
                          : DESTINATIONS[lastTrip.destinationId].name}
                      </span>
                      <span className="ml-1 shrink-0 font-bold">→</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      setIsSavedDrawerOpen(true);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-stone-100 dark:hover:bg-slate-800"
                  >
                    <span className="flex items-center gap-2.5">
                      <Bookmark className="h-4 w-4 text-[#f39419]" />
                      <span>{t.savedPlansTitle}</span>
                    </span>
                    {savedPlans.length > 0 && (
                      <span className="rounded-full bg-[#f39419] px-1.5 py-0.2 text-[10px] font-bold text-white">
                        {formatNumber(savedPlans.length, lang)}
                      </span>
                    )}
                  </button>

                  {plan && (activeSection === 'roadmap' || Boolean(lastTrip)) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        handleShareLink();
                      }}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-stone-100 dark:hover:bg-slate-800"
                    >
                      {copiedLink ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Share2 className="h-4 w-4 text-teal-600" />
                      )}
                      <span>{copiedLink ? t.copied : t.share}</span>
                    </button>
                  )}

                  <div className="my-1.5 border-t border-stone-100 dark:border-slate-800" />

                  <div className="flex items-center justify-between px-3 py-1.5">
                    <span className="flex items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-slate-300">
                      <Languages className="h-3.5 w-3.5" />
                      {lang === 'bn' ? 'ভাষা' : 'Language'}
                    </span>
                    <div className="inline-flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => handleLangChange('en')}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                          lang === 'en'
                            ? 'bg-white text-zinc-900 shadow-2xs dark:bg-teal-600 dark:text-white'
                            : 'text-zinc-600 dark:text-slate-400'
                        }`}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLangChange('bn')}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                          lang === 'bn'
                            ? 'bg-white text-zinc-900 shadow-2xs dark:bg-teal-600 dark:text-white'
                            : 'text-zinc-600 dark:text-slate-400'
                        }`}
                      >
                        বাংলা
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMoreMenuOpen(false);
                      handleReset();
                    }}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{t.reset}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* 1. HOME / FULL-BLEED CINEMATIC LANDING HERO SECTION */}
        {activeSection === 'home' && (
          <div key="section-home">
            <LandingHero
              lang={lang}
              defaultDate={input.startDate ?? defaultStartDate}
              onExploreMore={() => {
                setExploreCityPreviewId(null);
                navigateSection('explore');
              }}
              onOpenHiddenGems={() => navigateSection('hidden-gems')}
              onSelectCity={(destId, overrides) => {
                if (overrides) {
                  handleSelectCity(destId, overrides);
                } else {
                  handleOpenCityPreview(destId);
                }
              }}
            />
            {lastTrip && !dismissedResume && DESTINATIONS[lastTrip.destinationId] && (
              <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/95 px-4 py-2.5 text-xs text-[#1d1a1c] shadow-sm dark:border-teal-800/60 dark:bg-slate-900/95 dark:text-white">
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-4 w-4 shrink-0 text-[#f39419]" />
                    <span>
                      {lang === 'bn' ? 'আগের ট্রিপ থেকে শুরু করুন:' : 'Resume your last trip:'}{' '}
                      <strong className="font-bold">
                        {lang === 'bn'
                          ? DESTINATIONS[lastTrip.destinationId].banglaName
                          : DESTINATIONS[lastTrip.destinationId].name}
                      </strong>{' '}
                      ({formatNumber(lastTrip.days, lang)}
                      {lang === 'bn' ? ' দিন' : 'D'} · {formatNumber(lastTrip.nights, lang)}
                      {lang === 'bn' ? ' রাত' : 'N'})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectCity(lastTrip.destinationId, {
                          startDate: lastTrip.startDate,
                          days: lastTrip.days,
                          nights: lastTrip.nights,
                          trimDistant: lastTrip.trimDistant,
                        })
                      }
                      className="rounded-full bg-[#1d1a1c] px-3 py-1 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-teal-600"
                    >
                      {lang === 'bn' ? 'চালিয়ে যান →' : 'Resume →'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDismissedResume(true);
                        try {
                          window.localStorage.removeItem(LAST_TRIP_KEY);
                          window.dispatchEvent(new Event(LAST_TRIP_EVENT));
                        } catch {
                          // Ignore storage errors
                        }
                      }}
                      aria-label="Dismiss"
                      className="rounded-full p-1 text-zinc-500 transition hover:bg-black/5 hover:text-zinc-900 dark:text-slate-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dedicated Inner Sections: Full-bleed Atmospheric Banner + Floating Peach Editorial Content */}
        {activeSection !== 'home' && (
          <div
            key={
              activeSection === 'roadmap'
                ? `section-wrap-roadmap-${plan?.destination.id ?? 'none'}`
                : `section-wrap-${activeSection}`
            }
            className="animate-section-enter"
          >
            {activeSection === 'explore' && (
              <SectionAtmosphereBanner
                image="/images/hills-tea.jpg"
                watermark={lang === 'bn' ? 'অন্বেষণ করুন' : 'EXPLORE CITIES'}
                eyebrow={t.landingEyebrow}
                badgeIcon={Compass}
                title={t.exploreSectionTitle}
                subtitle={t.exploreSectionSubtitle}
                topActions={
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/45"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {t.navBack}
                  </button>
                }
              />
            )}

            {activeSection === 'hidden-gems' && (
              <SectionAtmosphereBanner
                image="/images/hero-river.jpg"
                watermark={lang === 'bn' ? 'অচেনা বাংলা' : 'HIDDEN GEMS'}
                eyebrow={t.navHiddenGems}
                badgeIcon={Gem}
                title={t.hiddenDirectoryTitle}
                subtitle={t.hiddenDirectorySubtitle}
                topActions={
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/45"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {t.navBack}
                  </button>
                }
              />
            )}

            {activeSection === 'food-guide' && (
              <SectionAtmosphereBanner
                image="/images/bengal-heritage.jpg"
                watermark={lang === 'bn' ? 'স্বাদের ঐতিহ্য' : 'FOOD GUIDE'}
                eyebrow={t.navFoodGuide}
                badgeIcon={UtensilsCrossed}
                title={t.foodDirectoryTitle}
                subtitle={t.foodDirectorySubtitle}
                topActions={
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/45"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {t.navBack}
                  </button>
                }
              />
            )}

            {activeSection === 'roadmap' && plan && (
              <SectionAtmosphereBanner
                image={roadmapHeroImage}
                watermark={heroPrimaryName}
                eyebrow={plan.destination.region}
                badgeIcon={MapPin}
                title={
                  heroSecondaryName
                    ? `${heroPrimaryName} (${heroSecondaryName})`
                    : heroPrimaryName
                }
                subtitle={`${plan.destination.tagline} · ${t.bestTime}: ${plan.destination.bestSeason}`}
                topActions={
                  <>
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/45"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      {t.navBack}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateSection('explore')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/45"
                    >
                      {t.backToExplore}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCurrentPlan}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold backdrop-blur-md transition ${
                        activeSavedPlan
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#f39419] text-white hover:bg-[#e0820c]'
                      }`}
                    >
                      {activeSavedPlan ? (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                      {activeSavedPlan ? t.planSaved : t.savePlan}
                    </button>
                  </>
                }
                rightMeta={
                  <>
                    <div className="rounded-2xl border border-white/25 bg-black/30 px-4 py-2 text-white backdrop-blur-md">
                      <div className="text-[11px] uppercase tracking-wider text-white/75">
                        {t.duration}
                      </div>
                      <div className="text-base font-semibold tabular-nums">
                        {formatNumber(input.days, lang)}{' '}
                        {input.days === 1 ? t.daySingular : t.dayPlural} ·{' '}
                        {formatNumber(input.nights, lang)}{' '}
                        {input.nights === 1 ? t.nightSingular : t.nightPlural}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/25 bg-black/30 px-4 py-2 text-white backdrop-blur-md">
                      <div className="text-[11px] uppercase tracking-wider text-white/75">
                        {t.placesCovered}
                      </div>
                      <div className="flex items-center gap-1.5 text-base font-semibold tabular-nums">
                        <CalendarCheck className="h-4 w-4 text-amber-300" />
                        {formatNumber(totalPlacesCount, lang)} {t.spots}
                      </div>
                    </div>
                  </>
                }
              />
            )}

            <main className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 sm:-mt-10 sm:px-6">
              {/* 2. EXPLORE CITIES & SEARCH SECTION */}
              {activeSection === 'explore' && (
                <div className="space-y-6">
                  {exploreCityPreviewId && DESTINATIONS[exploreCityPreviewId] ? (
                    <CitySpotsPreview
                      destination={DESTINATIONS[exploreCityPreviewId]}
                      lang={lang}
                      onBackToAllCities={() => {
                        setExploreCityPreviewId(null);
                        setIsExploreBuilder(false);
                      }}
                      onBuildRoadmap={() => {
                        setExploreCityPreviewId(null);
                        setIsExploreBuilder(true);
                        if (typeof window !== 'undefined') {
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                    />
                  ) : (
                    <>
                      <PlannerForm
                        key={resetCount}
                        input={input}
                        trimDistant={trimDistant}
                        lang={lang}
                        hideCityPicker={isExploreBuilder}
                        onBackToSpots={
                          isExploreBuilder && input.destinationId
                            ? () => {
                                setIsExploreBuilder(false);
                                setExploreCityPreviewId(input.destinationId);
                              }
                            : undefined
                        }
                        onChange={handleInputChange}
                        onToggleTrimDistant={handleToggleTrimDistant}
                        onGoToRoadmap={() => {
                          if (input.destinationId) {
                            setIsExploreBuilder(false);
                            navigateSection('roadmap');
                          }
                        }}
                      />

                      {!isExploreBuilder && (
                        <ExploreDestinationsGrid
                          lang={lang}
                          onSelectDestination={(destId) => {
                            setIsExploreBuilder(false);
                            handleOpenCityPreview(destId);
                          }}
                        />
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 3. HIDDEN GEMS DIRECTORY SECTION */}
              {activeSection === 'hidden-gems' && (
                <HiddenGemsDirectory
                  key={input.destinationId ?? 'all'}
                  lang={lang}
                  activeDestinationId={input.destinationId}
                  onSelectDestination={handleSelectCity}
                />
              )}

              {/* 4. FOOD GUIDE DIRECTORY SECTION */}
              {activeSection === 'food-guide' && (
                <FoodGuideDirectory
                  key={input.destinationId ?? 'all'}
                  lang={lang}
                  activeDestinationId={input.destinationId}
                  onSelectDestination={handleSelectCity}
                />
              )}

              {/* 5. SELECTED CITY ROADMAP + MAP SECTION */}
              {activeSection === 'roadmap' && plan && (
                <div className="space-y-6">
                  <AlertsStrip
                    destinationName={heroPrimaryName}
                    alerts={plan.activeAlerts}
                    spotOverrides={spotOverrides}
                    lang={lang}
                  />

                  {/* City-specific Quick Links: Hidden Gems, Food Guide & City-core Only */}
                  <div className="no-print grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <button
                      type="button"
                      onClick={() => navigateSection('hidden-gems')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50/90 px-3 py-2 text-xs font-semibold text-[#1d1a1c] transition hover:bg-amber-100 active:scale-95 sm:px-3.5 sm:py-1.5"
                    >
                      <Gem className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span className="truncate">
                        {heroPrimaryName} · {t.navHiddenGems}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateSection('food-guide')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-orange-300/70 bg-orange-50/90 px-3 py-2 text-xs font-semibold text-[#1d1a1c] transition hover:bg-orange-100 active:scale-95 sm:px-3.5 sm:py-1.5"
                    >
                      <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                      <span className="truncate">
                        {heroPrimaryName} · {t.navFoodGuide}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleTrimDistant(!trimDistant)}
                      className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition active:scale-95 sm:col-span-1 sm:px-3.5 sm:py-1.5 ${
                        trimDistant
                          ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                          : 'border-stone-300/80 bg-white/85 text-[#1d1a1c] hover:bg-white'
                      }`}
                    >
                      <Check className={`h-3.5 w-3.5 shrink-0 ${trimDistant ? 'opacity-100' : 'opacity-40'}`} />
                      <span>{t.cityCoreOnly}</span>
                    </button>
                  </div>

                  {/* Mobile View Switcher */}
                  <div className="editorial-card flex p-1.5 lg:hidden">
                    <button
                      type="button"
                      onClick={() => setMobileView('roadmap')}
                      className={`flex flex-1 touch-manipulation items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-semibold transition ${
                        mobileView === 'roadmap'
                          ? 'bg-[#1d1a1c] text-white shadow-xs'
                          : 'text-[#5c5156] hover:bg-white/60'
                      }`}
                    >
                      <ListChecks className="h-4 w-4" />
                      {t.placeRoadmap}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileView('map');
                        if (typeof window !== 'undefined') {
                          setTimeout(() => {
                            window.dispatchEvent(new Event('resize'));
                          }, 120);
                        }
                      }}
                      className={`flex flex-1 touch-manipulation items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-semibold transition ${
                        mobileView === 'map'
                          ? 'bg-[#1d1a1c] text-white shadow-xs'
                          : 'text-[#5c5156] hover:bg-white/60'
                      }`}
                    >
                      <MapIcon className="h-4 w-4" />
                      {t.routeMap}
                    </button>
                  </div>

              {/* Split-Screen Place Roadmap (Left) + Interactive Map (Right) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                <div
                  className={`space-y-6 lg:col-span-7 ${
                    mobileView === 'map' ? 'hidden lg:block' : 'block'
                  }`}
                >
                  <ItineraryTimeline
                    days={plan.days}
                    skippedSpots={plan.skippedSpots}
                    selectedDay={selectedDay}
                    focusedStopId={focusedStopId}
                    lang={lang}
                    visitedStopIds={activeSavedPlan?.visitedStopIds ?? []}
                    onToggleVisited={handleToggleVisitedStop}
                    onSelectDay={(day) => {
                      setSelectedDay(day);
                      setFocusedStopId(null);
                    }}
                    onSelectStop={(stopId) => {
                      setFocusedStopId(stopId);
                      setMobileView('map');
                      if (typeof window !== 'undefined') {
                        setTimeout(() => {
                          window.dispatchEvent(new Event('resize'));
                        }, 120);
                      }
                    }}
                    onReportSpot={(stop) => setReportingStop(stop)}
                    onExpandDuration={
                      input.days < 3 || trimDistant
                        ? () => {
                            setTrimDistant(false);
                            handleInputChange({ ...input, days: 3, nights: 2 });
                          }
                        : undefined
                    }
                  />

                  <FoodRecommendations
                    recommendations={plan.foodRecommendations}
                    destinationName={heroPrimaryName}
                    lang={lang}
                  />
                </div>

                <div
                  className={`h-[480px] sm:h-[540px] lg:sticky lg:top-6 lg:col-span-5 lg:h-[calc(100vh-3rem)] lg:min-h-[600px] ${
                    mobileView === 'roadmap' ? 'hidden lg:block' : 'block'
                  }`}
                >
                  <RouteMap
                    center={plan.destination.center}
                    defaultZoom={plan.destination.defaultZoom}
                    days={plan.days}
                    selectedDay={selectedDay}
                    focusedStopId={focusedStopId}
                    lang={lang}
                    theme="light"
                    onSelectStop={(stopId) => setFocusedStopId(stopId || null)}
                  />
                </div>
              </div>
                </div>
              )}
            </main>
          </div>
        )}
      </div>

      {/* Clean Printable View */}
      {plan && <PrintableSummary plan={plan} lang={lang} />}

      {/* Report Update Modal */}
      {reportingStop && (
        <ReportUpdateModal
          stop={reportingStop}
          lang={lang}
          onClose={() => setReportingStop(null)}
          onSubmit={handleReportSubmit}
        />
      )}

      {/* Saved Plans Modal */}
      {isSavedDrawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setIsSavedDrawerOpen(false)}
        >
          <div
            className="editorial-card w-full max-w-lg p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#1d1a1c]/10 pb-3">
              <div className="flex items-center gap-2">
                <BookmarkCheck className="h-5 w-5 text-[#f39419]" />
                <h3 className="text-xl font-normal text-[#1d1a1c]">
                  {t.savedPlansTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSavedDrawerOpen(false)}
                className="rounded-full p-1.5 text-[#5c5156] hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {plan &&
              !activeSavedPlan &&
              (activeSection === 'roadmap' || Boolean(lastTrip)) && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/90 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1d1a1c]">
                    {heroPrimaryName} ({formatNumber(input.days, lang)}{' '}
                    {input.days === 1 ? t.daySingular : t.dayPlural})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveCurrentPlan}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f39419] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#e0820c]"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {t.savePlan}
                </button>
              </div>
            )}

            {savedPlans.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#5c5156]">
                {t.savedPlansEmpty}
              </p>
            ) : (
              <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
                {savedPlans.map((entry) => {
                  const dest = DESTINATIONS[entry.destinationId];
                  if (!dest) return null;
                  const title = lang === 'bn' ? dest.banglaName : dest.name;
                  return (
                    <div
                      key={entry.destinationId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/80 bg-[#fffaf6]/90 p-3.5 shadow-2xs"
                    >
                      <div className="min-w-0">
                        <h4 className="truncate text-base font-normal text-[#1d1a1c]">
                          {title}
                        </h4>
                        <p className="text-xs text-[#5c5156]">
                          {formatNumber(entry.days, lang)}{' '}
                          {entry.days === 1 ? t.daySingular : t.dayPlural} ·{' '}
                          {formatNumber(entry.visitedStopIds.length, lang)}/{formatNumber(dest.spots.length, lang)}{' '}
                          {t.visitedLabel}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenSavedPlan(entry)}
                          className="rounded-full bg-[#1d1a1c] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-black/85"
                        >
                          {t.openSavedPlan}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSavedPlan(entry.destinationId)}
                          aria-label={t.removeSavedPlan}
                          className="rounded-full border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="no-print animate-fade-slide-up fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white shadow-xl dark:bg-slate-800 dark:ring-1 dark:ring-slate-700"
        >
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
