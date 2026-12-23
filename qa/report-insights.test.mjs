import assert from "node:assert/strict";
import test from "node:test";
import { buildInsights } from "../lib/report/insights.ts";

const report = (changes = {}) => ({
  child: { id: "1", name: "Rowan", age: 8, avatar: "" },
  stats: { lessonsCompleted: 5, learningHours: "1h 0m", avgProgress: 70, currentStreak: 1 },
  subjectProgress: [], weeklyProgress: [], monthlyProgress: [], curriculumObjectives: [], recentLessons: [],
  daysSinceLastLesson: 0,
  ...changes,
});
const subject = (name, progress, lessons) => ({ subject: name, progress, lessons, color: "#000" });

test("says nothing when no lessons are complete", () => {
  const empty = report({ stats: { lessonsCompleted: 0, learningHours: "0h 0m", avgProgress: 0, currentStreak: 0 } });
  assert.deepEqual(buildInsights(empty), { strengths: [], focus: [], nextSteps: [] });
});

test("only names subjects the child has studied enough", () => {
  const { strengths, focus, nextSteps } = buildInsights(
    report({ subjectProgress: [subject("Maths", 90, 3), subject("English", 45, 2), subject("History", 20, 1)] })
  );
  assert.deepEqual(strengths, ["Maths is going well, with an average score of 90% across 3 lessons."]);
  assert.deepEqual(focus, ["English needs more practice, with an average score of 45% across 2 lessons."]);
  assert.doesNotMatch(JSON.stringify({ strengths, focus, nextSteps }), /History|Art|Science|dinosaur/i);
});

test("two children with different lessons get different reports", () => {
  const a = buildInsights(report({ subjectProgress: [subject("Maths", 95, 4)] }));
  const b = buildInsights(report({ subjectProgress: [subject("Maths", 30, 4)] }));
  assert.equal(a.focus.length, 0);
  assert.equal(b.strengths.length, 0);
  assert.notDeepEqual(a.nextSteps, b.nextSteps);
});

test("points to the lesson that went worst, and to a long gap", () => {
  const { focus, nextSteps } = buildInsights(
    report({
      recentLessons: [
        { topic: "Star Sums", emoji: "", subject: "Maths", timeAgo: "", score: 90 },
        { topic: "River Words", emoji: "", subject: "English", timeAgo: "", score: 40 },
      ],
      daysSinceLastLesson: 12,
    })
  );
  assert.match(nextSteps[0], /River Words.*40%/);
  assert.ok(focus.includes("The last completed lesson was 12 days ago."));
});
