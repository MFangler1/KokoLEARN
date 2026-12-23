// ── Report insights ──
// Every sentence comes from the child's saved lessons. If there isn't enough
// evidence yet, the report says what is needed instead of guessing.

import type { ReportData } from "./build-report";

export type ReportInsights = { strengths: string[]; focus: string[]; nextSteps: string[] };

/** One lesson is too little to call a subject strong or weak. */
const MIN_LESSONS = 2;
const STRONG = 80;
const NEEDS_PRACTICE = 60;
const STREAK_DAYS = 3;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export function buildInsights(report: ReportData): ReportInsights {
  const { child, stats, subjectProgress, curriculumObjectives, recentLessons, daysSinceLastLesson } = report;
  if (stats.lessonsCompleted === 0) {
    return {
      strengths: [`We'll show what ${child.name} is good at after a few lessons.`],
      focus: [`We'll show what needs more practice after a few lessons.`],
      nextSteps: [`Start ${child.name}'s first lesson.`],
    };
  }

  const strengths: string[] = [];
  const focus: string[] = [];
  const nextSteps: string[] = [];

  const measured = subjectProgress
    .filter((s) => s.lessons >= MIN_LESSONS)
    .sort((a, b) => b.progress - a.progress);
  const strong = measured.filter((s) => s.progress >= STRONG);
  const weak = measured.filter((s) => s.progress < NEEDS_PRACTICE).reverse();
  const average = (s: { progress: number; lessons: number }) =>
    `an average score of ${s.progress}% across ${plural(s.lessons, "lesson")}`;

  for (const s of strong.slice(0, 2)) strengths.push(`${s.subject} is going well, with ${average(s)}.`);
  if (stats.currentStreak >= STREAK_DAYS) {
    strengths.push(`${child.name} has completed lessons ${stats.currentStreak} days in a row.`);
  }
  const met = curriculumObjectives.reduce((sum, o) => sum + o.completed, 0);
  if (met > 0) strengths.push(`${child.name} has met ${plural(met, "curriculum objective")} so far.`);

  for (const s of weak.slice(0, 2)) focus.push(`${s.subject} needs more practice, with ${average(s)}.`);
  const unmet = curriculumObjectives.filter((o) => o.total > o.completed);
  for (const o of unmet.slice(0, 2)) {
    focus.push(`${plural(o.total - o.completed, `${o.subject} objective`)} tried but not met yet.`);
  }
  if (daysSinceLastLesson !== null && daysSinceLastLesson >= 7) {
    focus.push(`The last completed lesson was ${daysSinceLastLesson} days ago.`);
  }

  const hardest = [...recentLessons].sort((a, b) => a.score - b.score)[0];
  if (hardest && hardest.score < NEEDS_PRACTICE) {
    nextSteps.push(`Go back over "${hardest.topic}", where ${child.name} scored ${hardest.score}%.`);
  }
  if (weak[0]) nextSteps.push(`Try another short ${weak[0].subject} lesson to build confidence.`);
  if (strong[0]) nextSteps.push(`Move on to a new ${strong[0].subject} topic, as this is a strong subject.`);
  if (measured.length === 0) {
    nextSteps.push(`Do ${MIN_LESSONS} lessons in the same subject so we can show how it is going.`);
  } else if (nextSteps.length === 0) {
    nextSteps.push("Keep going with short lessons across the same subjects.");
  }

  if (strengths.length === 0) {
    strengths.push(
      measured.length === 0
        ? `It's too early to say. We need ${MIN_LESSONS} lessons in the same subject first.`
        : `No subject has reached an average of ${STRONG}% yet. Regular short lessons will help.`
    );
  }
  if (focus.length === 0) {
    focus.push(
      measured.length === 0
        ? `It's too early to say. We need ${MIN_LESSONS} lessons in the same subject first.`
        : "Nothing stands out as a problem at the moment."
    );
  }

  return { strengths, focus, nextSteps };
}
