// The lesson UI records a revealed answer as -1. It counts towards the total.
export function scoreAnswer(selectedAnswer: unknown, correctAnswer: number, optionCount: number) {
  if (typeof selectedAnswer !== "number" || !Number.isInteger(selectedAnswer) ||
      selectedAnswer < -1 || selectedAnswer >= optionCount) {
    return null;
  }
  return { selectedAnswer, correctAnswer, isCorrect: selectedAnswer >= 0 && selectedAnswer === correctAnswer };
}
