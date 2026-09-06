import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import WeeklyBarChart from "@/components/analytics/WeeklyBarChart";
import SubjectPieChart from "@/components/analytics/SubjectPieChart";
import StudyHeatmap from "@/components/analytics/StudyHeatmap";

export default async function AnalyticsSection() {
  const { userId } = await auth();
  if (!userId) redirect("/auth/sign-in");

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) redirect("/dashboard");

  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const eightWeeksAgo = new Date(startOfToday);
  eightWeeksAgo.setUTCDate(startOfToday.getUTCDate() - 56);

  // The heatmap can display many more weeks than the other 8-week widgets
  // (it fits as many as the available width allows), so it needs a much
  // longer lookback. 53 weeks comfortably covers a full year of columns.
  const heatmapWeeks = 53;
  const heatmapStart = new Date(startOfToday);
  heatmapStart.setUTCDate(startOfToday.getUTCDate() - (heatmapWeeks * 7 - 1));

  const [allSessions, heatmapSessions] = await Promise.all([
    prisma.studySession.findMany({
      where: { userId: user.id, date: { gte: eightWeeksAgo } },
      select: { duration: true, date: true, subject: true },
      orderBy: { date: "desc" },
    }),
    prisma.studySession.findMany({
      where: { userId: user.id, date: { gte: heatmapStart } },
      select: { duration: true, date: true },
    }),
  ]);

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
  for (let i = 0; i < heatmapWeeks * 7; i++) {
    const d = new Date(startOfToday);
    d.setUTCDate(startOfToday.getUTCDate() - i);
    heatmapMap[d.toISOString().split("T")[0]] = 0;
  }
  for (const s of heatmapSessions) {
    const key = s.date.toISOString().split("T")[0];
    if (key in heatmapMap) heatmapMap[key] += s.duration;
  }
  const heatmapData = Object.entries(heatmapMap)
    .map(([date, minutes]) => ({ date, minutes }))
    .sort((a, b) => (a.date > b.date ? 1 : -1));

  return (
    <div className="p-8 max-w-6xl mx-auto flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-500 mt-1">Your productivity at a glance.</p>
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