"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  data: { date: string; minutes: number }[];
}

function getColor(minutes: number): string {
  if (minutes === 0)  return "bg-gray-100";
  if (minutes < 30)   return "bg-indigo-100";
  if (minutes < 60)   return "bg-indigo-300";
  if (minutes < 120)  return "bg-indigo-500";
  return "bg-indigo-700";
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Keep these in sync with the cell/gap classes used below (w-7/h-7 = 28px, gap-1 = 4px).
const CELL_SIZE = 28;
const CELL_GAP = 4;
const DAY_LABEL_WIDTH = 32;

export default function StudyHeatmap({ data }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [maxWeeks, setMaxWeeks] = useState(8);

  // Pad the front so first cell aligns to correct day of week
  const firstDayOfWeek = data.length > 0 ? new Date(data[0].date).getDay() : 0;
  const padded = [
    ...Array(firstDayOfWeek).fill(null),
    ...data,
  ];

  // Split into weeks (columns) — each column is 7 stacked days, Sun at top
  const weeks: (typeof data[0] | null)[][] = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }

  // Measure available width and show as many week-columns as will fit
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateMaxWeeks = () => {
      const perWeek = CELL_SIZE + CELL_GAP;
      const available = el.clientWidth - DAY_LABEL_WIDTH;
      const fit = Math.floor(available / perWeek);
      setMaxWeeks(Math.max(4, fit));
    };

    updateMaxWeeks();
    const observer = new ResizeObserver(updateMaxWeeks);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (data.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-8">No data yet.</p>;
  }

  // Most recent weeks go on the right, like GitHub's graph
  const visibleWeeks = weeks.slice(-Math.min(maxWeeks, weeks.length));

  return (
    <div ref={containerRef} className="flex flex-col gap-3 w-full">
      <div className="flex gap-1">
        {/* Day labels — one row per day of week, aligned down the left side */}
        <div className="flex flex-col gap-1 shrink-0" style={{ width: DAY_LABEL_WIDTH }}>
          {DAY_LABELS.map((d) => (
            <div key={d} className="h-7 flex items-center text-xs text-gray-400">
              {d}
            </div>
          ))}
        </div>

        {/* Grid — columns = weeks (oldest → newest, left to right), rows = day of week */}
        <div className="flex gap-1 overflow-hidden">
          {visibleWeeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1 shrink-0">
              {week.map((cell, di) =>
                cell === null ? (
                  <div key={di} className="w-7 h-7 rounded-sm bg-transparent" />
                ) : (
                  <div
                    key={di}
                    title={`${cell.date}: ${cell.minutes}m`}
                    className={`w-7 h-7 rounded-sm ${getColor(cell.minutes)} transition-colors`}
                  />
                )
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-1">
        <span className="text-xs text-gray-400">Less</span>
        {["bg-gray-100", "bg-indigo-100", "bg-indigo-300", "bg-indigo-500", "bg-indigo-700"].map((c) => (
          <div key={c} className={`w-5 h-5 rounded-sm ${c}`} />
        ))}
        <span className="text-xs text-gray-400">More</span>
      </div>
    </div>
  );
}