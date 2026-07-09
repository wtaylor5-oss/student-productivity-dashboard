import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const sessions = await prisma.studySession.findMany({
    where: { userId: user.id },
    orderBy: { date: "desc" },
    take: 50,
  });

  return NextResponse.json(sessions);
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const { duration, subject, date } = await req.json();

  if (!duration || duration < 1) {
    return NextResponse.json({ error: "Duration must be at least 1 minute" }, { status: 400 });
  }
  if (!subject || subject.trim() === "") {
    return NextResponse.json({ error: "Subject is required" }, { status: 400 });
  }

  const session = await prisma.studySession.create({
    data: {
      duration: Math.round(duration),
      subject: subject.trim(),
      date: date ? new Date(date) : new Date(),
      userId: user.id,
    },
  });

  return NextResponse.json(session, { status: 201 });
}