"use client";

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

export default function StudyHeatmap({ data }: Props) {
  if (data.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-8">No data yet.</p>;
  }

  // Pad the front so first cell aligns to correct day of week
  const firstDayOfWeek = new Date(data[0].date).getDay();
  const padded = [
    ...Array(firstDayOfWeek).fill(null),
    ...data,
  ];

  // Split into weeks (columns)
  const weeks: (typeof data[0] | null)[][] = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Day labels */}
      <div className="flex gap-1 ml-0">
        {DAY_LABELS.map((d) => (
          <div key={d} className="w-7 text-center text-xs text-gray-400">{d}</div>
        ))}
      </div>

      {/* Grid — rows = days of week, cols = weeks */}
      <div className="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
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