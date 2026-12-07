'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  Maximize2,
  Navigation,
  X,
} from 'lucide-react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { UI_TEXT, formatNumber, translateSlot } from '@/lib/i18n';
import { getGoogleMapsPlaceUrl, getGoogleMapsRouteUrl } from '@/lib/maps';
import { DayPlan, ItineraryStop, Language, ThemeMode } from '@/types/planner';

interface RouteMapProps {
  center: [number, number];
  defaultZoom: number;
  days: DayPlan[];
  selectedDay: number | 'all';
  focusedStopId: string | null;
  lang: Language;
  theme: ThemeMode;
  onSelectStop: (stopId: string) => void;
}

type MapStyleId = 'clean' | 'street' | 'satellite' | 'google';

const DAY_COLORS = [
  '#0f766e',
  '#1d4ed8',
  '#b45309',
  '#6d28d9',
  '#be123c',
  '#0369a1',
  '#3f6212',
];

function createNumberedIcon(
  numLabel: string,
  color: string,
  isFocused: boolean,
  isClosed: boolean,
): L.DivIcon {
  const size = isFocused ? 38 : 32;
  const bg = isClosed ? '#dc2626' : color;
  const shadow = isFocused
    ? '0 0 0 5px rgba(15, 118, 110, 0.28), 0 6px 14px rgba(15, 23, 42, 0.32)'
    : '0 3px 8px rgba(15, 23, 42, 0.28)';

  return L.divIcon({
    className: 'custom-numbered-marker',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${bg};
      color:#ffffff;
      border:2.5px solid #ffffff;
      box-shadow:${shadow};
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:700;
      font-size:${isFocused ? '14px' : '13px'};
      transition:all 0.2s ease;
    ">${numLabel}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 4],
  });
}

function MapController({
  stops,
  center,
  defaultZoom,
  focusedStop,
  fitTrigger,
  markerRefs,
}: {
  stops: ItineraryStop[];
  center: [number, number];
  defaultZoom: number;
  focusedStop: ItineraryStop | null;
  fitTrigger: number;
  markerRefs: React.MutableRefObject<Record<string, L.Marker | null>>;
}) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const refreshSize = () => {
      map.invalidateSize({ animate: false });
    };

    const initialTimer = setTimeout(refreshSize, 80);
    const observer = new ResizeObserver(() => {
      refreshSize();
    });
    observer.observe(container);

    return () => {
      clearTimeout(initialTimer);
      observer.disconnect();
    };
  }, [map]);

  useEffect(() => {
    const container = map.getContainer();
    if (!container || container.clientWidth === 0 || container.clientHeight === 0) {
      return;
    }

    map.invalidateSize({ animate: false });

    const validStops = stops.filter(
      (s) => Number.isFinite(s.lat) && Number.isFinite(s.lng),
    );

    if (
      focusedStop &&
      fitTrigger === 0 &&
      Number.isFinite(focusedStop.lat) &&
      Number.isFinite(focusedStop.lng)
    ) {
      try {
        map.flyTo([focusedStop.lat, focusedStop.lng], Math.max(map.getZoom(), 14), {
          duration: 0.5,
        });
      } catch {
        map.setView([focusedStop.lat, focusedStop.lng], 14);
      }
      const marker = markerRefs.current[focusedStop.id];
      if (marker) {
        setTimeout(() => marker.openPopup(), 240);
      }
      return;
    }

    if (validStops.length === 0) {
      map.setView(center, defaultZoom);
      return;
    }

    if (validStops.length === 1) {
      map.setView([validStops[0].lat, validStops[0].lng], 13);
      return;
    }

    const bounds = L.latLngBounds(
      validStops.map((s) => [s.lat, s.lng] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
  }, [map, stops, center, defaultZoom, focusedStop, fitTrigger, markerRefs]);

  return null;
}

export default function RouteMap({
  center,
  defaultZoom,
  days,
  selectedDay,
  focusedStopId,
  lang,
  theme,
  onSelectStop,
}: RouteMapProps) {
  const t = UI_TEXT[lang];
  const [mapStyle, setMapStyle] = useState<MapStyleId>('clean');
  const [fitTrigger, setFitTrigger] = useState(0);
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  // Crisp, high-zoom (up to z20) tile layers with clear Bangla/English labels and sharp satellite imagery
  const leafletLayers: Record<
    'clean' | 'street' | 'satellite',
    {
      label: string;
      url: string;
      subdomains?: string[];
      attribution: string;
      maxNativeZoom?: number;
    }
  > = useMemo(
    () => ({
      clean: {
        label: t.mapView,
        url: `https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=${lang}`,
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Maps',
        maxNativeZoom: 20,
      },
      street: {
        label: t.detailedMap,
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors',
        maxNativeZoom: 19,
      },
      satellite: {
        label: t.satelliteMap,
        url: `https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}&hl=${lang}`,
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Hybrid Satellite',
        maxNativeZoom: 20,
      },
    }),
    [t, lang],
  );

  const visibleDays = useMemo(
    () => (selectedDay === 'all' ? days : days.filter((d) => d.dayNumber === selectedDay)),
    [days, selectedDay],
  );

  const visibleStops = useMemo(
    () => visibleDays.flatMap((d) => d.stops),
    [visibleDays],
  );

  const focusedStop = useMemo(
    () => visibleStops.find((s) => s.id === focusedStopId) ?? null,
    [visibleStops, focusedStopId],
  );

  const activeFitTrigger = focusedStopId ? 0 : fitTrigger;
  const googleRouteUrl = useMemo(() => getGoogleMapsRouteUrl(visibleStops), [visibleStops]);

  const googleEmbedTarget = focusedStop ?? visibleStops[0] ?? null;
  const googleEmbedLat = googleEmbedTarget ? googleEmbedTarget.lat : center[0];
  const googleEmbedLng = googleEmbedTarget ? googleEmbedTarget.lng : center[1];
  const googleEmbedZoom = focusedStop ? 15 : Math.max(11, defaultZoom);
  const googleEmbedUrl = `https://maps.google.com/maps?q=${googleEmbedLat},${googleEmbedLng}&z=${googleEmbedZoom}&hl=${lang}&output=embed`;

  const applyDarkFilter = theme === 'dark' && mapStyle !== 'satellite';
  const activeLayer =
    mapStyle === 'google' ? leafletLayers.clean : leafletLayers[mapStyle];

  return (
    <div className="editorial-card relative flex h-full w-full flex-col overflow-hidden transition-colors duration-200">
      {/* Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d1a1c]/10 bg-white/70 px-3.5 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1 rounded-full bg-[#f7d9c6]/50 p-1 dark:bg-slate-800">
          <Layers className="ml-1.5 h-3.5 w-3.5 text-zinc-500 dark:text-slate-400" />
          {(['clean', 'street', 'satellite'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMapStyle(id);
                setTileErrorCount(0);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
                mapStyle === id
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {leafletLayers[id].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMapStyle('google')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
              mapStyle === 'google'
                ? 'bg-white text-teal-800 shadow-xs dark:bg-slate-700 dark:text-teal-300'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {t.googleEmbedMap}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {mapStyle !== 'google' && (
            <button
              type="button"
              onClick={() => {
                onSelectStop('');
                setFitTrigger((c) => c + 1);
              }}
              title={t.fitAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {t.fitAll}
            </button>
          )}

          {googleRouteUrl && (
            <a
              href={googleRouteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-900 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {t.googleMapsRoute}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Map Viewport */}
      <div className={`relative flex-1 ${applyDarkFilter ? 'map-dark-tiles' : ''}`}>
        {mapStyle === 'google' ? (
          <div className="flex h-full w-full flex-col">
            <iframe
              key={googleEmbedUrl}
              title="Google Maps View"
              src={googleEmbedUrl}
              className="h-full min-h-[420px] w-full flex-1 border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            {visibleStops.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto border-t border-stone-200 bg-stone-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                {visibleStops.map((stop) => {
                  const isFocused = stop.id === (focusedStop?.id ?? visibleStops[0]?.id);
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() => onSelectStop(stop.id)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        isFocused
                          ? 'bg-teal-800 text-white dark:bg-teal-600'
                          : 'border border-stone-200 bg-white text-zinc-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      #{formatNumber(stop.orderNumber, lang)} {stop.title}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <MapContainer
            center={center}
            zoom={defaultZoom}
            scrollWheelZoom={true}
            className="h-full w-full"
          >
            <TileLayer
              key={`${mapStyle}-${lang}`}
              attribution={activeLayer.attribution}
              url={activeLayer.url}
              subdomains={activeLayer.subdomains ?? ['a', 'b', 'c']}
              maxNativeZoom={activeLayer.maxNativeZoom ?? 19}
              maxZoom={20}
              eventHandlers={{
                tileerror: () => {
                  setTileErrorCount((c) => c + 1);
                  if (mapStyle === 'clean') {
                    setMapStyle('street');
                  }
                },
              }}
            />

            <MapController
              stops={visibleStops}
              center={center}
              defaultZoom={defaultZoom}
              focusedStop={focusedStop}
              fitTrigger={activeFitTrigger}
              markerRefs={markerRefs}
            />

            {visibleDays.map((day) => {
              const dayColor = DAY_COLORS[(day.dayNumber - 1) % DAY_COLORS.length];
              const positions = day.stops.map((s) => [s.lat, s.lng] as [number, number]);

              return (
                <React.Fragment key={day.dayNumber}>
                  {positions.length >= 2 && (
                    <Polyline
                      positions={positions}
                      pathOptions={{
                        color: dayColor,
                        weight: 4,
                        opacity: 0.85,
                        dashArray: '8, 6',
                      }}
                    />
                  )}

                  {day.stops.map((stop) => {
                    const isFocused = stop.id === focusedStopId;
                    const icon = createNumberedIcon(
                      formatNumber(stop.orderNumber, lang),
                      dayColor,
                      isFocused,
                      Boolean(stop.isClosedOnVisitDay),
                    );

                    return (
                      <Marker
                        key={stop.id}
                        position={[stop.lat, stop.lng]}
                        icon={icon}
                        ref={(ref) => {
                          markerRefs.current[stop.id] = ref;
                        }}
                        eventHandlers={{
                          click: () => onSelectStop(stop.id),
                        }}
                      >
                        <Popup>
                          <div className="min-w-[230px] space-y-2.5 text-sm">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="rounded-md px-2 py-0.5 text-xs font-bold text-white"
                                style={{ backgroundColor: dayColor }}
                              >
                                {t.dayPrefix} {formatNumber(stop.dayNumber, lang)} •{' '}
                                {t.stopLabel} #{formatNumber(stop.orderNumber, lang)}
                              </span>
                              <span
                                className={`text-xs font-semibold ${
                                  stop.isClosedOnVisitDay
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {stop.isClosedOnVisitDay ? t.closedToday : t.openStatus}
                              </span>
                            </div>

                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                                  {stop.title}
                                </div>
                                {stop.isHiddenGem && (
                                  <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                                    {t.hiddenGemBadge}
                                  </span>
                                )}
                              </div>
                              {stop.subtitle && (
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {stop.subtitle}
                                </div>
                              )}
                            </div>

                            {stop.openingHours && (
                              <div className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span>{stop.openingHours}</span>
                              </div>
                            )}

                            <a
                              href={getGoogleMapsPlaceUrl(stop)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                            >
                              <Navigation className="h-3.5 w-3.5" />
                              {t.directionsInGoogle}
                            </a>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </MapContainer>
        )}

        {mapStyle !== 'google' && tileErrorCount > 3 && (
          <div className="pointer-events-auto absolute left-3 right-3 top-3 z-[400] flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white/95 px-3.5 py-2.5 text-xs text-slate-700 shadow-md dark:border-amber-800 dark:bg-slate-900/95 dark:text-slate-200">
            <span>{t.tilesSlow}</span>
            {googleRouteUrl && (
              <a
                href={googleRouteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-semibold text-teal-700 underline dark:text-teal-400"
              >
                {t.openInGoogleMaps}
              </a>
            )}
          </div>
        )}

        {/* Selected Spot Quick Floating Card */}
        {mapStyle !== 'google' &&
          (focusedStop ? (
            <div className="animate-fade-slide-up absolute bottom-3 left-3 right-3 z-[400] flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {t.dayPrefix} {formatNumber(focusedStop.dayNumber, lang)} · #
                    {formatNumber(focusedStop.orderNumber, lang)} (
                    {translateSlot(focusedStop.slot, lang)})
                  </span>
                </div>
                <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                  {focusedStop.title}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={getGoogleMapsPlaceUrl(focusedStop)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  {t.navigate}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  aria-label="Clear selected stop"
                  onClick={() => onSelectStop('')}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300">
              {visibleDays.map((day) => (
                <span key={day.dayNumber} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: DAY_COLORS[(day.dayNumber - 1) % DAY_COLORS.length] }}
                  />
                  {t.dayPrefix} {formatNumber(day.dayNumber, lang)}
                </span>
              ))}
              <span className="text-slate-400 dark:text-slate-500">{t.zeroApiMap}</span>
            </div>
          ))}
      </div>
    </div>
  );
}
