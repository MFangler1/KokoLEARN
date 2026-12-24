import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Confirm your plan — KokoLearn.org",
  robots: { index: false, follow: false },
};

export default function SubscribeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
