import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/sign-up" },
  title: "Start with 2 free lessons — KokoLearn.org",
  description: "Create a KokoLearn account and try 2 free personalised, curriculum-aligned lessons for UK children aged 5-11.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
