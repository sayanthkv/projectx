import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateDDMMYYYY, parseLocalDate, toISODate } from '../utils/format';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/**
 * Interactive mobile-first calendar picker for Monthly Cycle Dates.
 * Supports:
 * - mode="recurring": tap any day 1..31 on a visual month grid to set the recurring cycle start day.
 * - mode="custom": tap start date then end date on a navigable month calendar.
 */
export default function CycleCalendarPicker({
  mode = 'recurring',
  startDay = 14,
  onSelectStartDay,
  customStart,
  customEnd,
  onSelectCustomRange,
}) {
  const initialDate = useMemo(
    () => (customStart ? parseLocalDate(customStart) : new Date()),
    [customStart]
  );
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [pickingEnd, setPickingEnd] = useState(false);

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toISODate(new Date(viewYear, viewMonth, day));
      cells.push({ day, iso });
    }
    return cells;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleDayClick(cell) {
    if (!cell) return;
    if (mode === 'recurring') {
      onSelectStartDay?.(cell.day);
      return;
    }

    if (!pickingEnd || !customStart || cell.iso < customStart) {
      onSelectCustomRange?.(cell.iso, cell.iso);
      setPickingEnd(true);
    } else {
      onSelectCustomRange?.(customStart, cell.iso);
      setPickingEnd(false);
    }
  }

  return (
    <div className="p-3 rounded-2xl bg-[#F3F4F2] border border-slate-200/80/80 space-y-2.5">
      {mode === 'custom' ? (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="w-7 h-7 rounded-lg bg-[#FBFBF9] border border-slate-200/80 flex items-center justify-center text-slate-600 hover:bg-[#F3F4F2]"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-700">{monthLabel}</span>
          <button
            type="button"
            onClick={nextMonth}
            className="w-7 h-7 rounded-lg bg-[#FBFBF9] border border-slate-200/80 flex items-center justify-center text-slate-600 hover:bg-[#F3F4F2]"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold text-slate-700">
            Tap cycle start day (every month)
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
            Day {startDay}
          </span>
        </div>
      )}

      {mode === 'custom' && (
        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((wd) => (
            <span key={wd} className="text-[10px] font-semibold text-slate-400 py-0.5">
              {wd}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-7 gap-1">
        {(mode === 'recurring'
          ? Array.from({ length: 31 }, (_, i) => ({ day: i + 1, iso: String(i + 1) }))
          : calendarCells
        ).map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className="h-8" />;

          const isSelectedRecurring = mode === 'recurring' && cell.day === Number(startDay);
          const isStart = mode === 'custom' && cell.iso === customStart;
          const isEnd = mode === 'custom' && cell.iso === customEnd;
          const isInRange =
            mode === 'custom' &&
            customStart &&
            customEnd &&
            cell.iso > customStart &&
            cell.iso < customEnd;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => handleDayClick(cell)}
              className={`h-8 rounded-xl text-xs font-semibold transition ${
                isSelectedRecurring || isStart || isEnd
                  ? 'bg-[#5B7083] text-[#FBFBF9] shadow-2xs'
                  : isInRange
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-[#FBFBF9] border border-slate-200/70 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-500 text-center">
        {mode === 'recurring'
          ? `Cycle repeats from day ${startDay} of each month.`
          : pickingEnd
            ? `Start: ${formatDateDDMMYYYY(customStart)} — now tap End Date`
            : `Selected: ${formatDateDDMMYYYY(customStart)} – ${formatDateDDMMYYYY(customEnd)}`}
      </p>
    </div>
  );
}
