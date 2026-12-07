'use client';

import React, { useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Info, ShieldCheck } from 'lucide-react';
import { UI_TEXT, formatNumber } from '@/lib/i18n';
import { Language, LocalAlert, SpotOverride } from '@/types/planner';

interface AlertsStripProps {
  destinationName: string;
  alerts: LocalAlert[];
  spotOverrides: Record<string, SpotOverride>;
  lang: Language;
}

export function AlertsStrip({
  destinationName,
  alerts,
  spotOverrides,
  lang,
}: AlertsStripProps) {
  const t = UI_TEXT[lang];
  const [expanded, setExpanded] = useState(false);
  const overrideList = Object.values(spotOverrides);
  const totalCount = alerts.length + overrideList.length;

  const primaryAlert = alerts.find((a) => a.severity === 'closed') ?? alerts[0];

  if (totalCount === 0) return null;

  return (
    <div className="editorial-card no-print px-5 py-4 transition-colors duration-200">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-amber-100/80 px-3 py-1 text-xs font-semibold text-[#1d1a1c] ring-1 ring-amber-300/60 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#f39419]" />
            <span className="truncate">
              {destinationName} {t.updatesLabel} ({formatNumber(totalCount, lang)})
            </span>
          </span>
          {primaryAlert && !expanded && (
            <p className="hidden truncate text-sm text-[#5c5156] dark:text-slate-300 md:block">
              <strong className="font-semibold text-[#1d1a1c] dark:text-slate-100">
                {primaryAlert.title}:
              </strong>{' '}
              {primaryAlert.detail}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[#1d1a1c] transition hover:bg-white/80 dark:text-teal-400 dark:hover:bg-teal-950/60 sm:px-3 sm:text-sm"
        >
          {expanded ? t.hideUpdates : t.viewAllUpdates}
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="animate-fade-slide-up mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 md:grid-cols-3">
          {alerts.map((alert) => {
            const cardStyle =
              alert.severity === 'closed'
                ? 'border-rose-200 bg-rose-50/50 dark:border-rose-900/70 dark:bg-rose-950/30'
                : alert.severity === 'warning'
                  ? 'border-amber-200 bg-amber-50/50 dark:border-amber-900/70 dark:bg-amber-950/30'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/70';

            const iconColor =
              alert.severity === 'closed'
                ? 'text-rose-600 dark:text-rose-400'
                : alert.severity === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-teal-700 dark:text-teal-400';

            const Icon =
              alert.severity === 'closed' || alert.severity === 'warning'
                ? AlertCircle
                : Info;

            return (
              <div
                key={alert.id}
                className={`rounded-xl border p-3.5 text-sm ${cardStyle}`}
              >
                <div className="flex items-start gap-2.5">
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {alert.title}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {alert.detail}
                    </p>
                    <div className="mt-2 text-xs font-medium text-slate-400 dark:text-slate-500">
                      {t.verified}: {formatNumber(alert.lastVerified, lang)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {overrideList.map((ov) => (
            <div
              key={ov.spotId}
              className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5 text-sm dark:border-teal-800 dark:bg-teal-950/40"
            >
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {t.yourLocalUpdate}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {ov.statusNote || ''}
                  </p>
                  <div className="mt-2 text-xs font-medium text-slate-400 dark:text-slate-500">
                    {t.added} {formatNumber(ov.reportedAt, lang)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
