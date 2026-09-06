import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import StudyWidget from "@/components/dashboard/StudyWidget";
import TaskManager from "@/components/tasks/TaskManager";
import AnalyticsSection from "@/components/analytics/AnalyticsSection";

function computeDashboardStreak(sessions: { date: Date }[]): number {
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

export default async function FullDashboardPage() {
  const { userId } = await auth();
  const user = await currentUser();

  let taskCount = 0;
  let completedCount = 0;
  let recentTasks: { id: string; title: string; completed: boolean; priority: string; dueDate: Date | null }[] = [];
  let dbUserExists = false;
  let todayHours = 0;
  let weekHours = 0;
  let streak = 0;

  try {
    let dbUser = await prisma.user.findUnique({ where: { clerkId: userId! } });

    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: {
          clerkId: userId!,
          email: user?.emailAddresses[0].emailAddress ?? "",
          name: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || null,
        },
      });
    }

    dbUserExists = true;

    const now = new Date();
    const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setUTCDate(startOfToday.getUTCDate() - startOfToday.getUTCDay());

    const [allSessions, count, completed, tasks] = await Promise.all([
      prisma.studySession.findMany({
        where: { userId: dbUser.id },
        select: { duration: true, date: true },
        orderBy: { date: "desc" },
      }),
      prisma.task.count({ where: { userId: dbUser.id } }),
      prisma.task.count({ where: { userId: dbUser.id, completed: true } }),
      prisma.task.findMany({
        where: { userId: dbUser.id, completed: false },
        orderBy: { dueDate: "asc" },
        take: 5,
      }),
    ]);

    taskCount = count;
    completedCount = completed;
    recentTasks = tasks;

    todayHours = +(
      allSessions
        .filter((s) => s.date >= startOfToday)
        .reduce((sum, s) => sum + s.duration, 0) / 60
    ).toFixed(1);

    weekHours = +(
      allSessions
        .filter((s) => s.date >= startOfWeek)
        .reduce((sum, s) => sum + s.duration, 0) / 60
    ).toFixed(1);

    streak = computeDashboardStreak(allSessions);

  } catch {
    // DB not connected
  }

  const firstName = user?.firstName ?? "there";
  const completionRate = taskCount > 0 ? Math.round((completedCount / taskCount) * 100) : 0;

  return (
    <div className="flex flex-col">
      {/* Dashboard section */}
      <section id="dashboard" className="p-8 max-w-5xl mx-auto w-full scroll-mt-4">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Good morning, {firstName} 👋</h1>
          <p className="text-gray-500 mt-1">Here&apos;s what&apos;s on your plate today.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-4 mb-8">
          <StatCard label="Total Tasks"     value={taskCount}            icon="📋" color="gray"   />
          <StatCard label="Completed"       value={completedCount}       icon="✅" color="green"  />
          <StatCard label="Completion Rate" value={`${completionRate}%`} icon="📈" color="indigo" />
          <StatCard label="Study Today"     value={`${todayHours}h`}     icon="⏱️" color="gray"   />
          <StatCard label="This Week"       value={`${weekHours}h`}      icon="📚" color="indigo" />
          <StatCard label="Streak"          value={`${streak}d`}         icon="🔥" color="green"  />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StudyWidget />

          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900">Upcoming Tasks</h2>
              <a href="#tasks" className="text-sm text-indigo-600 hover:text-indigo-700">
                View all →
              </a>
            </div>

            {!dbUserExists ? (
              <p className="text-sm text-gray-400 text-center py-8">Database not connected yet.</p>
            ) : recentTasks.length === 0 ? (
              <div className="text-center py-10 text-gray-400">
                <div className="text-4xl mb-3">📭</div>
                <p className="text-sm">No tasks yet.</p>
                <a href="#tasks" className="text-sm text-indigo-500 hover:underline mt-1 inline-block">
                  Add your first task →
                </a>
              </div>
            ) : (
              <ul className="space-y-3">
                {recentTasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                      task.priority === "HIGH"   ? "bg-red-400" :
                      task.priority === "MEDIUM" ? "bg-yellow-400" : "bg-gray-300"
                    }`} />
                    <span className="flex-1 text-sm text-gray-800">{task.title}</span>
                    {task.dueDate && (
                      <span className="text-xs text-gray-400">
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Tasks section */}
      <section id="tasks" className="border-t border-gray-100 scroll-mt-4">
        <TaskManager />
      </section>

      {/* Analytics section */}
      <section id="analytics" className="border-t border-gray-100 scroll-mt-4">
        <AnalyticsSection />
      </section>
    </div>
  );
}

function StatCard({ label, value, icon, color }: {
  label: string;
  value: string | number;
  icon: string;
  color: "gray" | "green" | "indigo";
}) {
  const bg = { gray: "bg-gray-50", green: "bg-green-50", indigo: "bg-indigo-50" }[color];
  return (
    <div className={`${bg} rounded-2xl p-5 border border-gray-100`}>
      <div className="text-2xl mb-2">{icon}</div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
    </div>
  );
}