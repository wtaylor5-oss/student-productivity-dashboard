import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import WeeklyBarChart from "@/components/analytics/WeeklyBarChart";
import SubjectPieChart from "@/components/analytics/SubjectPieChart";
import StudyHeatmap from "@/components/analytics/StudyHeatmap";

function computeStreak(sessions: { date: Date }[]): number {
  if (sessions.length === 0) return 0;
  const uniqueDates = [
    ...new Set(sessions.map((s) => s.date.toLocaleDateString("en-CA")))
  ].sort((a, b) => (a > b ? -1 : 1));
  const today = new Date().toLocaleDateString("en-CA");
  const yesterday = new Date(Date.now() - 86400000).toLocaleDateString("en-CA");
  if (uniqueDates[0] !== today && uniqueDates[0] !== yesterday) return 0;
  let streak = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(uniqueDates[i - 1]);
    const curr = new Date(uniqueDates[i]);
    const diff = Math.round((prev.getTime() - curr.getTime()) / 86400000);
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

export default async function AnalyticsPage() {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) redirect("/dashboard");

  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setUTCDate(startOfToday.getUTCDate() - startOfToday.getUTCDay());
  const eightWeeksAgo = new Date(startOfToday);
  eightWeeksAgo.setUTCDate(startOfToday.getUTCDate() - 56);

  const [allSessions, totalTasks, completedTasks] = await Promise.all([
    prisma.studySession.findMany({
      where: { userId: user.id, date: { gte: eightWeeksAgo } },
      select: { duration: true, date: true, subject: true },
      orderBy: { date: "desc" },
    }),
    prisma.task.count({ where: { userId: user.id } }),
    prisma.task.count({ where: { userId: user.id, completed: true } }),
  ]);

  const todayMinutes = allSessions
    .filter((s) => s.date >= startOfToday)
    .reduce((sum, s) => sum + s.duration, 0);
  const weekMinutes = allSessions
    .filter((s) => s.date >= startOfWeek)
    .reduce((sum, s) => sum + s.duration, 0);
  const streak = computeStreak(allSessions);
  const taskCompletionRate = totalTasks > 0
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  // Weekly bar chart
  const weeklyMap: Record<string, number> = {};
  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(startOfToday);
    weekStart.setUTCDate(startOfToday.getUTCDate() - startOfToday.getUTCDay() - (i - 1) * 7);
    const label = weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    weeklyMap[label] = 0;
  }
  for (const s of allSessions) {
    const weekStart = new Date(s.date);
    weekStart.setUTCDate(s.date.getUTCDate() - s.date.getUTCDay());
    const label = weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    if (label in weeklyMap) {
      weeklyMap[label] = +(weeklyMap[label] + s.duration / 60).toFixed(1);
    }
  }
  const weeklyData = Object.entries(weeklyMap).map(([week, hours]) => ({ week, hours }));

  // Subject pie
  const subjectMap: Record<string, number> = {};
  for (const s of allSessions) {
    const key = s.subject.trim();
    subjectMap[key] = (subjectMap[key] ?? 0) + s.duration / 60;
  }
  // Round only at the end
  const subjectData = Object.entries(subjectMap)
    .map(([subject, hours]) => ({ subject, hours: +hours.toFixed(2) }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 8);
  // Heatmap
  const heatmapMap: Record<string, number> = {};
  for (let i = 0; i < 56; i++) {
    const d = new Date(startOfToday);
    d.setUTCDate(startOfToday.getUTCDate() - i);
    heatmapMap[d.toISOString().split("T")[0]] = 0;
  }
  for (const s of allSessions) {
    const key = s.date.toISOString().split("T")[0];
    if (key in heatmapMap) heatmapMap[key] += s.duration;
  }
  const heatmapData = Object.entries(heatmapMap)
    .map(([date, minutes]) => ({ date, minutes }))
    .sort((a, b) => (a.date > b.date ? 1 : -1));

  const summary = [
    { label: "Study Today",     value: `${+(todayMinutes / 60).toFixed(1)}h`, icon: "⏱️" },
    { label: "This Week",       value: `${+(weekMinutes / 60).toFixed(1)}h`,  icon: "📚" },
    { label: "Streak",          value: `${streak}d`,                           icon: "🔥" },
    { label: "Tasks Completed", value: `${taskCompletionRate}%`,               icon: "✅" },
  ];

  console.log("weeklyMap", weeklyMap);
  console.log("weeklyData", weeklyData);

  return (
    <div className="p-8 max-w-6xl mx-auto flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-500 mt-1">Your productivity at a glance.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {summary.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="text-2xl font-bold text-gray-900">{s.value}</div>
            <div className="text-sm text-gray-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Study Activity</h2>
        <StudyHeatmap data={heatmapData} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Weekly Study Hours</h2>
          <WeeklyBarChart data={weeklyData} />
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Hours by Subject</h2>
          <SubjectPieChart data={subjectData} />
        </div>
      </div>
    </div>
  );
}