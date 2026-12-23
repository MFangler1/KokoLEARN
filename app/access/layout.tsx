import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Access code — KokoLearn.org",
  robots: { index: false, follow: false },
};

export default function AccessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
