"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * Date question picker. It uses the chatbot's theme from the dashboard (main colour, text on it,
 * corners, font — all via the --kc-* variables on the widget root), and opens as a panel above
 * the chat input across the chat's width, so it fits the small window and phones alike.
 * The panel anchors to the nearest positioned ancestor (the chat input bar).
 */

export type DateRange = { from: Date | null; to: Date | null };

type Props =
  | { mode?: "single"; placeholder?: string; onChange: (value: Date | null) => void }
  | { mode: "range"; placeholder?: string; onChange: (value: DateRange) => void };

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date | null, b: Date | null) => !!a && !!b && a.getTime() === b.getTime();
const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** The 6×7 grid of a month, weeks starting on Monday. */
function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - offset + i));
}

export default function ChatDatePicker(props: Props) {
  const range = props.mode === "range";
  const today = useMemo(() => startOfDay(new Date()), []);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<DateRange>({ from: null, to: null });
  const [hover, setHover] = useState<Date | null>(null);
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on a click outside or Escape (Escape here must not close the whole chat).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !panelRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const emit = (next: DateRange) => {
    setValue(next);
    if (props.mode === "range") props.onChange(next);
    else props.onChange(next.from);
  };

  const pick = (day: Date) => {
    if (!range) {
      emit({ from: day, to: null });
      setOpen(false);
      return;
    }
    if (!value.from || value.to) return emit({ from: day, to: null });
    const next = day < value.from ? { from: day, to: value.from } : { from: value.from, to: day };
    emit(next);
    setOpen(false);
  };

  const quick: { label: string; value: DateRange }[] = range
    ? [
        (() => {
          const sat = addDays(today, (6 - today.getDay() + 7) % 7);
          return { label: "This weekend", value: { from: sat, to: addDays(sat, 1) } };
        })(),
        { label: "Next 7 days", value: { from: today, to: addDays(today, 6) } },
      ]
    : [
        { label: "Today", value: { from: today, to: null } },
        { label: "Tomorrow", value: { from: addDays(today, 1), to: null } },
        { label: "Next week", value: { from: addDays(today, 7), to: null } },
      ];

  const label = value.from
    ? value.to && !sameDay(value.from, value.to)
      ? `${fmt(value.from)} – ${fmt(value.to)}`
      : fmt(value.from)
    : props.placeholder || (range ? "Pick dates" : "Pick a date");

  const days = monthGrid(view.year, view.month);
  const isPastMonth = view.year < today.getFullYear() || (view.year === today.getFullYear() && view.month <= today.getMonth());
  const shift = (n: number) =>
    setView((v) => {
      const d = new Date(v.year, v.month + n, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const end = value.to || (range && value.from && hover && hover > value.from ? hover : null);

  return (
    <div ref={rootRef} className="min-w-0 flex-1">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex w-full min-w-0 cursor-pointer items-center text-left text-[length:var(--kc-font-size)] outline-none ${
          value.from ? "text-slate-900" : "text-slate-400"
        }`}
      >
        <span className="truncate">{label}</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={range ? "Choose dates" : "Choose a date"}
          className="kc-date-panel kyra-chat-datepicker absolute inset-x-3 bottom-full z-20 mb-2 bg-white p-3 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.25),0_0_0_1px_rgba(15,23,42,0.06)]"
          style={{ borderRadius: "var(--kc-radius)" }}
        >
          {/* Quick picks */}
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  emit(q.value);
                  setOpen(false);
                }}
                className="cursor-pointer rounded-full border px-2.5 py-1 text-[12px] font-medium transition hover:bg-[color-mix(in_srgb,var(--kc-main)_10%,white)]"
                style={{ borderColor: "color-mix(in srgb, var(--kc-main) 35%, transparent)", color: "var(--kc-main)" }}
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Month */}
          <div className="mb-1.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shift(-1)}
              disabled={isPastMonth}
              aria-label="Previous month"
              className="grid size-7 cursor-pointer place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <span className="text-[13px] font-semibold text-slate-800" aria-live="polite">
              {new Date(view.year, view.month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </span>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="Next month"
              className="grid size-7 cursor-pointer place-items-center rounded-full text-slate-500 transition hover:bg-slate-100"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[11px] font-medium text-slate-400">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-0.5" onMouseLeave={() => setHover(null)}>
            {days.map((day) => {
              const outside = day.getMonth() !== view.month;
              const past = day < today;
              const isStart = sameDay(day, value.from);
              const isEnd = sameDay(day, end);
              const selected = isStart || isEnd;
              const inRange = !!value.from && !!end && day > value.from && day < end;
              return (
                <div
                  key={day.getTime()}
                  className="flex justify-center"
                  style={
                    inRange || (selected && value.from && end && !sameDay(value.from, end))
                      ? {
                          background: "color-mix(in srgb, var(--kc-main) 12%, white)",
                          borderTopLeftRadius: isStart ? 999 : 0,
                          borderBottomLeftRadius: isStart ? 999 : 0,
                          borderTopRightRadius: isEnd ? 999 : 0,
                          borderBottomRightRadius: isEnd ? 999 : 0,
                        }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    disabled={past}
                    onClick={() => pick(day)}
                    onMouseEnter={() => setHover(day)}
                    aria-label={day.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
                    aria-pressed={selected}
                    className={`grid size-8 cursor-pointer place-items-center rounded-full text-[13px] transition disabled:cursor-default disabled:text-slate-300 ${
                      selected ? "font-semibold" : outside ? "text-slate-400 enabled:hover:bg-slate-100" : "text-slate-700 enabled:hover:bg-slate-100"
                    }`}
                    style={
                      selected
                        ? { background: "var(--kc-main)", color: "var(--kc-on-main)" }
                        : sameDay(day, today)
                          ? { boxShadow: "inset 0 0 0 1px var(--kc-main)", color: "var(--kc-main)", fontWeight: 600 }
                          : undefined
                    }
                  >
                    {day.getDate()}
                  </button>
                </div>
              );
            })}
          </div>

          {range && value.from && !value.to && (
            <p className="mt-2 text-center text-[11px] text-slate-500">Now pick the last day</p>
          )}
        </div>
      )}
    </div>
  );
}

