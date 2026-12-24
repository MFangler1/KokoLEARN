// ── Progress report ──
// Builds a child's report from their saved lessons, for the reports page and email.

import { getSupabase } from "@/lib/supabase/server";

export type ReportChild = { id: string; name: string; age: number; avatar: string };
export type ReportData = {
  child: ReportChild;
  stats: { lessonsCompleted: number; learningHours: string; avgProgress: number; currentStreak: number };
  subjectProgress: { subject: string; progress: number; lessons: number; color: string }[];
  weeklyProgress: { week: string; progress: number }[];
  monthlyProgress: { month: string; progress: number }[];
  curriculumObjectives: { stage: string; subject: string; total: number; completed: number }[];
  recentLessons: { topic: string; emoji: string; subject: string; timeAgo: string; score: number }[];
  daysSinceLastLesson: number | null;
};

type LessonRow = {
  title: string | null; subject: string | null; score: number | null;
  created_at: string | null; duration_seconds: number | null; objective: string | null;
};
type ChildRow = { id: string | number; name: string | null; age: number | null };
type ProgressRow = { subject: string | null; completed: boolean | null };

const SUBJECT_EMOJI: Record<string, string> = {
  Maths: "🔢", English: "📚", Science: "🔬", Geography: "🌍", History: "🏰",
  "Art & Design": "🎨", Computing: "💻", Art: "🎨",
};
const COLORS = ["#F97316", "#EA580C", "#F59E0B", "#3B82F6", "#10B981", "#8B5CF6"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const average = (lessons: LessonRow[]) =>
  lessons.length ? Math.round(lessons.reduce((sum, l) => sum + (l.score || 0), 0) / lessons.length) : 0;
const dayOf = (l: LessonRow) => (l.created_at || "").slice(0, 10);
const daysAgo = (n: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - n);
  return date;
};

function timeAgo(value: string | null): string {
  const then = value ? new Date(value).getTime() : NaN;
  if (!Number.isFinite(then)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 60) return minutes <= 1 ? "just now" : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.round(days / 7);
  return weeks <= 1 ? "1 week ago" : `${weeks} weeks ago`;
}

/** Days in a row with a lesson. Today not being done yet doesn't break it. */
function currentStreak(lessons: LessonRow[]): number {
  const days = new Set(lessons.map(dayOf));
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    if (days.has(daysAgo(i).toISOString().slice(0, 10))) streak += 1;
    else if (i > 0) break;
  }
  return streak;
}

export async function buildReport(
  userId: string,
  childName?: string
): Promise<{ children: ReportChild[]; report: ReportData | null; storage: "ok" | "unavailable" }> {
  const supabase = getSupabase();
  if (!supabase) return { children: [], report: null, storage: "unavailable" };

  const { data: childRows, error } = await supabase
    .from("children").select("id,name,age,created_at").eq("user_id", userId).order("created_at", { ascending: true });
  if (error) throw error;
  const children = ((childRows ?? []) as ChildRow[]).map((c) => ({
    id: String(c.id),
    name: String(c.name ?? "Your child"),
    age: Number(c.age ?? 0),
    avatar: c.age == null ? "🐣" : c.age <= 7 ? "👦" : "👧",
  }));
  if (!children.length) return { children, report: null, storage: "ok" };
  const child = children.find((c) => c.name === childName) ?? children[0];

  const { data: lessonRows, error: lessonError } = await supabase
    .from("lessons").select("title,subject,score,created_at,duration_seconds,objective")
    .eq("user_id", userId).eq("child_name", child.name).eq("completed", true)
    .order("created_at", { ascending: false }).limit(500);
  if (lessonError) throw lessonError;
  const lessons = (lessonRows ?? []) as LessonRow[];

  const { data: progressRows } = await supabase
    .from("curriculum_progress").select("subject,completed").eq("user_id", userId).eq("child_name", child.name);

  const bySubject = new Map<string, LessonRow[]>();
  for (const lesson of lessons) {
    const subject = lesson.subject || "Other";
    bySubject.set(subject, [...(bySubject.get(subject) ?? []), lesson]);
  }
  const objectives = new Map<string, { total: number; completed: number }>();
  for (const row of (progressRows ?? []) as ProgressRow[]) {
    const entry = objectives.get(row.subject || "Other") ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (row.completed) entry.completed += 1;
    objectives.set(row.subject || "Other", entry);
  }

  const seconds = lessons.reduce((sum, l) => sum + (l.duration_seconds || 0), 0);
  const minutes = Math.round(seconds / 60);
  const now = new Date();

  return {
    children,
    storage: "ok",
    report: {
      child,
      stats: {
        lessonsCompleted: lessons.length,
        learningHours: `${Math.floor(minutes / 60)}h ${minutes % 60}m`,
        avgProgress: average(lessons),
        currentStreak: currentStreak(lessons),
      },
      subjectProgress: [...bySubject].map(([subject, rows], i) => ({
        subject, progress: average(rows), lessons: rows.length, color: COLORS[i % COLORS.length],
      })),
      weeklyProgress: [6, 5, 4, 3, 2, 1, 0].map((n) => {
        const date = daysAgo(n);
        const day = date.toISOString().slice(0, 10);
        return { week: DAYS[date.getUTCDay()], progress: average(lessons.filter((l) => dayOf(l) === day)) };
      }),
      monthlyProgress: [4, 3, 2, 1, 0].map((n) => {
        const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, 1));
        const month = date.toISOString().slice(0, 7);
        return { month: MONTHS[date.getUTCMonth()], progress: average(lessons.filter((l) => dayOf(l).startsWith(month))) };
      }),
      curriculumObjectives: [...objectives].map(([subject, o]) => ({
        stage: child.age <= 7 ? "KS1" : "KS2", subject, ...o,
      })),
      recentLessons: lessons.slice(0, 10).map((l) => ({
        topic: l.title || l.objective || "Lesson",
        emoji: SUBJECT_EMOJI[l.subject || ""] ?? "📘",
        subject: l.subject || "",
        timeAgo: timeAgo(l.created_at),
        score: l.score || 0,
      })),
      daysSinceLastLesson: lessons[0]?.created_at
        ? Math.max(0, Math.floor((Date.now() - new Date(lessons[0].created_at).getTime()) / 86400000))
        : null,
    },
  };
}
