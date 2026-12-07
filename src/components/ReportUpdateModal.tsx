'use client';

import React, { useState } from 'react';
import { AlertCircle, Check, X } from 'lucide-react';
import { UI_TEXT, translateWeekday } from '@/lib/i18n';
import { ItineraryStop, Language, SpotOverride, Weekday } from '@/types/planner';

interface ReportUpdateModalProps {
  stop: ItineraryStop;
  lang: Language;
  onClose: () => void;
  onSubmit: (override: SpotOverride) => void;
}

const WEEKDAYS: Weekday[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function ReportUpdateModal({
  stop,
  lang,
  onClose,
  onSubmit,
}: ReportUpdateModalProps) {
  const t = UI_TEXT[lang];
  const [offDays, setOffDays] = useState<Weekday[]>(stop.offDays ?? []);
  const [statusNote, setStatusNote] = useState<string>(
    stop.userReportedNote ?? '',
  );

  const toggleOffDay = (day: Weekday) => {
    setOffDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stop.spotId) return;
    const today = new Date().toISOString().slice(0, 10);
    const offDayNames = offDays.map((d) => translateWeekday(d, lang, false)).join(', ');

    onSubmit({
      spotId: stop.spotId,
      offDays,
      statusNote:
        statusNote.trim() ||
        (offDays.length
          ? lang === 'bn'
            ? `সাপ্তাহিক বন্ধের দিন আপডেট: ${offDayNames}`
            : `Updated weekly off-days: ${offDayNames}`
          : lang === 'bn'
            ? 'প্রতিদিন খোলা থাকে'
            : 'Verified open with no weekly off-days'),
      reportedAt: today,
    });
  };

  return (
    <div
      className="no-print animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs dark:bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="animate-fade-slide-up w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              <AlertCircle className="h-3.5 w-3.5" />
              {t.modalBadge}
            </span>
            <h3
              id="report-modal-title"
              className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              {t.modalTitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">{stop.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.modalOffDaysLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const selected = offDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleOffDay(day)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                      selected
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {translateWeekday(day, lang, true)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.modalNoteLabel}
            </label>
            <textarea
              rows={3}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder={t.modalNotePlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-800"
            >
              <Check className="h-4 w-4" />
              {t.saveUpdate}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
