import type { GeneratedLesson } from "./prompts";

export const LESSON_SYSTEM_PROMPT =
  "You are an expert UK primary school teacher. You create personalised, curriculum-aligned lessons. Always respond with valid JSON only.";

export function validateAndShuffleLesson(lesson: GeneratedLesson, expectedQuestions: number): GeneratedLesson | null {
  if (!lesson.title || !lesson.subject || !lesson.objective || !lesson.explanation) return null;
  if (!Array.isArray(lesson.questions) || lesson.questions.length !== expectedQuestions) return null;

  const questions = lesson.questions.map((question) => {
    if (!question.question || !question.explanation || !Array.isArray(question.options) || question.options.length !== 4) {
      return null;
    }
    if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex > 3) {
      return null;
    }

    const options = question.options.map((option, index) => ({
      text: String(option).replace(/^[A-D][).:]\s*/i, "").trim(),
      correct: index === question.correctIndex,
    }));
    for (let index = options.length - 1; index > 0; index--) {
      const swapIndex = crypto.getRandomValues(new Uint32Array(1))[0] % (index + 1);
      [options[index], options[swapIndex]] = [options[swapIndex], options[index]];
    }
    const correctIndex = options.findIndex((option) => option.correct);
    return {
      ...question,
      options: options.map((option, index) => `${String.fromCharCode(65 + index)}) ${option.text}`),
      correctIndex,
    };
  });

  if (questions.some((question) => question === null)) return null;
  return { ...lesson, questions: questions as GeneratedLesson["questions"] };
}
