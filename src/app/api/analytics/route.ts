import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());

  // Last 8 weeks of sessions for heatmap + bar chart
  const eightWeeksAgo = new Date(startOfToday);
  eightWeeksAgo.setDate(startOfToday.getDate() - 56);

  const [allSessions, totalTasks, completedTasks] = await Promise.all([
    prisma.studySession.findMany({
      where: { userId: user.id, date: { gte: eightWeeksAgo } },
      select: { duration: true, date: true, subject: true },
      orderBy: { date: "desc" },
    }),
    prisma.task.count({ where: { userId: user.id } }),
    prisma.task.count({ where: { userId: user.id, completed: true } }),
  ]);

  // Weekly bar chart — last 8 weeks
  const weeklyMap: Record<string, number> = {};
  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(startOfToday);
    weekStart.setDate(startOfToday.getDate() - startOfToday.getDay() - i * 7);
    const label = weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    weeklyMap[label] = 0;
  }
  for (const s of allSessions) {
    const weekStart = new Date(s.date);
    weekStart.setDate(s.date.getDate() - s.date.getDay());
    const label = weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    if (label in weeklyMap) {
      weeklyMap[label] = +(weeklyMap[label] + s.duration / 60).toFixed(1);
    }
  }
  const weeklyData = Object.entries(weeklyMap).map(([week, hours]) => ({ week, hours }));

  // Subject pie chart
  const subjectMap: Record<string, number> = {};
  for (const s of allSessions) {
    const key = s.subject.trim();
    subjectMap[key] = +((subjectMap[key] ?? 0) + s.duration / 60).toFixed(1);
  }
  const subjectData = Object.entries(subjectMap)
    .map(([subject, hours]) => ({ subject, hours }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 8);

  // Heatmap — last 56 days, minutes per day
  const heatmapMap: Record<string, number> = {};
  for (let i = 0; i < 56; i++) {
    const d = new Date(startOfToday);
    d.setDate(startOfToday.getDate() - i);
    heatmapMap[d.toLocaleDateString("en-CA")] = 0;
  }
  for (const s of allSessions) {
    const key = s.date.toLocaleDateString("en-CA");
    if (key in heatmapMap) {
      heatmapMap[key] = heatmapMap[key] + s.duration;
    }
  }
  const heatmapData = Object.entries(heatmapMap)
    .map(([date, minutes]) => ({ date, minutes }))
    .sort((a, b) => (a.date > b.date ? 1 : -1));

  // Summary stats
  const todayMinutes = allSessions
    .filter((s) => s.date >= startOfToday)
    .reduce((sum, s) => sum + s.duration, 0);
  const weekMinutes = allSessions
    .filter((s) => s.date >= startOfWeek)
    .reduce((sum, s) => sum + s.duration, 0);

  return NextResponse.json({
    summary: {
      studyHoursToday: +(todayMinutes / 60).toFixed(1),
      studyHoursWeek: +(weekMinutes / 60).toFixed(1),
      streak: computeStreak(allSessions),
      taskCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    },
    weeklyData,
    subjectData,
    heatmapData,
  });
}