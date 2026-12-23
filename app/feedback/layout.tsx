import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How did the trial go? — KokoLearn.org",
  robots: { index: false, follow: false },
};

export default function FeedbackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
