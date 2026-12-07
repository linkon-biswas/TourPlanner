'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Zap } from 'lucide-react';
import { formatBdt } from '@/lib/planner';
import { CostSavingSuggestion, GeneratedTripPlan } from '@/types/planner';

interface BudgetBreakdownProps {
  plan: GeneratedTripPlan;
  onApplySuggestion: (suggestion: CostSavingSuggestion) => void;
}

export function BudgetBreakdown({ plan, onApplySuggestion }: BudgetBreakdownProps) {
  const { budget, health, healthMessage, suggestions, input } = plan;
  const totalEst = Math.max(1, budget.estimatedTotalPerPerson);

  const categories = [
    {
      key: 'transport',
      label: 'Transit',
      sub: plan.transportModeLabel,
      amount: budget.mainTransport,
      color: 'bg-zinc-800',
    },
    {
      key: 'stay',
      label: 'Stay',
      sub:
        plan.nightsCount === 0
          ? 'No overnight stay'
          : `${plan.nightsCount}N · ${plan.roomsNeeded} room(s)`,
      amount: budget.stay,
      color: 'bg-teal-700',
    },
    {
      key: 'food',
      label: 'Meals',
      sub: `${plan.daysCount} day(s) dining`,
      amount: budget.food,
      color: 'bg-amber-600',
    },
    {
      key: 'local',
      label: 'Local Rides',
      sub: 'Auto / Rickshaw / CNG',
      amount: budget.localTransport,
      color: 'bg-sky-600',
    },
    {
      key: 'entry',
      label: 'Tickets',
      sub: 'Museum & spot entry',
      amount: budget.entryFees,
      color: 'bg-indigo-600',
    },
    {
      key: 'buffer',
      label: 'Buffer (10%)',
      sub: 'Emergency reserve',
      amount: budget.emergencyBuffer,
      color: 'bg-emerald-600',
    },
  ];

  const healthMeta = {
    comfortable: {
      accent: 'border-l-emerald-600',
      badge: 'text-emerald-700 bg-emerald-50',
      title: 'On Budget',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
    },
    tight: {
      accent: 'border-l-amber-500',
      badge: 'text-amber-700 bg-amber-50',
      title: 'Tight Budget',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
    },
    insufficient: {
      accent: 'border-l-rose-600',
      badge: 'text-rose-700 bg-rose-50',
      title: 'Over Budget',
      icon: AlertTriangle,
      iconColor: 'text-rose-600',
    },
  }[health];

  const StatusIcon = healthMeta.icon;

  return (
    <div className="space-y-4">
      {/* Minimal Status & Totals Card */}
      <div
        className={`rounded-2xl border border-zinc-200/90 border-l-4 ${healthMeta.accent} bg-white p-4 shadow-2xs sm:p-5`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${healthMeta.badge}`}
              >
                <StatusIcon className={`h-3.5 w-3.5 ${healthMeta.iconColor}`} />
                {healthMeta.title}
              </span>
              <span className="text-xs font-medium text-zinc-500">
                {plan.origin.name} → {plan.destination.name} · {plan.daysCount}D /{' '}
                {plan.nightsCount}N
              </span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">{healthMessage}</p>
          </div>

          <div className="flex shrink-0 items-center gap-4 border-t border-zinc-100 pt-3 tabular-nums sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Est. / Person
              </div>
              <div className="text-xl font-bold tracking-tight text-zinc-900">
                {formatBdt(budget.estimatedTotalPerPerson)}
              </div>
            </div>
            <div className="h-8 w-px bg-zinc-200" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Group ({input.groupSize})
              </div>
              <div className="text-sm font-semibold text-zinc-800">
                {formatBdt(budget.estimatedTotalGroup)}
              </div>
            </div>
            <div className="h-8 w-px bg-zinc-200" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {budget.differencePerPerson >= 0 ? 'Buffer Left' : 'Shortfall'}
              </div>
              <div
                className={`text-sm font-bold ${
                  budget.differencePerPerson >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {budget.differencePerPerson >= 0 ? '+' : '-'}
                {formatBdt(Math.abs(budget.differencePerPerson))}
              </div>
            </div>
          </div>
        </div>

        {/* Cost-Saving Suggestions */}
        {suggestions.length > 0 && health !== 'comfortable' && (
          <div className="no-print mt-4 border-t border-zinc-100 pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <Zap className="h-3.5 w-3.5 text-amber-600" />
              Ways to Fit Your Budget
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {suggestions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-zinc-900">
                      {s.title}
                    </div>
                    <div className="line-clamp-1 text-[11px] text-zinc-500">
                      {s.description}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[11px] font-semibold tabular-nums text-emerald-700">
                      -{formatBdt(s.estimatedSavingPerPerson)}
                    </span>
                    {s.action && (
                      <button
                        type="button"
                        onClick={() => onApplySuggestion(s)}
                        className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-zinc-800"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Clean Cost Allocation Card */}
      <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-2xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-zinc-900">Cost Breakdown</h3>
          <span className="text-xs tabular-nums text-zinc-500">
            Target budget:{' '}
            <strong className="font-semibold text-zinc-900">
              {formatBdt(budget.userBudgetPerPerson)}
            </strong>{' '}
            / person
          </span>
        </div>

        {/* Thin Proportional Allocation Bar */}
        <div className="mb-4 flex h-2 w-full overflow-hidden rounded-full bg-zinc-100">
          {categories.map((cat) => {
            const pct = (cat.amount / totalEst) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={cat.key}
                style={{ width: `${pct}%` }}
                className={`${cat.color} transition-all duration-300`}
                title={`${cat.label}: ${formatBdt(cat.amount)} (${Math.round(pct)}%)`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {categories.map((cat) => {
            const pct = Math.round((cat.amount / totalEst) * 100);
            return (
              <div
                key={cat.key}
                className="rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${cat.color}`} />
                    <span className="text-xs font-medium text-zinc-600">{cat.label}</span>
                  </div>
                  <span className="text-[10px] font-medium tabular-nums text-zinc-400">
                    {pct}%
                  </span>
                </div>
                <div className="mt-1 text-base font-bold tabular-nums text-zinc-900">
                  {formatBdt(cat.amount)}
                </div>
                <div className="line-clamp-1 text-[11px] text-zinc-500" title={cat.sub}>
                  {cat.sub}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-zinc-100 pt-3 text-[11px] text-zinc-600 sm:grid-cols-2">
          <div>
            <span className="font-semibold text-zinc-800">Transit:</span>{' '}
            {plan.transportModeNote}
          </div>
          <div>
            <span className="font-semibold text-zinc-800">Stay Area:</span>{' '}
            {plan.stayAreaNote}
          </div>
        </div>
      </div>
    </div>
  );
}
