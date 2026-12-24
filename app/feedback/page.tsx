"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import TurnstileWidget from "@/components/TurnstileWidget";

const EMPTY = {
  siteEasy: "", lessonEasy: "", technical: "", device: "", childLesson: "",
  childOpinion: "", recommend: "", workedWell: "", fixFirst: "", email: "",
};
type Key = keyof typeof EMPTY;

const QUESTIONS: { key: Key; label: string; help: string; options: string[] }[] = [
  { key: "siteEasy", label: "Was our website easy to understand?", help: "A quick check on whether the site felt clear and straightforward.", options: ["Yes", "Mostly", "No"] },
  { key: "lessonEasy", label: "Was it easy to create a lesson?", help: "How smoothly could you set a lesson up during the trial?", options: ["Yes", "It was fiddly", "No"] },
  { key: "technical", label: "Did anything technical get in the way?", help: "This is the most useful answer we can get. Please say if something broke.", options: ["No, it all worked", "I could not sign in", "Lessons would not load", "The site was hard to use", "Something else"] },
  { key: "device", label: "What were you using?", help: "The device you mostly used during the trial.", options: ["Laptop or desktop", "iPad or tablet", "Phone"] },
  { key: "childLesson", label: "Did your child get to do a lesson?", help: "How far did your child get during the trial?", options: ["Yes", "No, it would not work", "No, we ran out of time"] },
  { key: "childOpinion", label: "What did your child think of the lessons?", help: "Their reaction, in your words.", options: ["They loved them", "They were fine", "Not for them", "We did not get that far"] },
  { key: "recommend", label: "Would you recommend KokoLearn.org to another parent?", help: "Be honest. A no is useful, not rude.", options: ["Yes", "Maybe", "No"] },
];

const card = "rounded-2xl border border-gray-200 bg-white p-5";
const field = "mt-3 w-full rounded-xl border border-gray-300 p-3 text-sm text-gray-900";

export default function FeedbackPage() {
  const [answers, setAnswers] = useState(EMPTY);
  const [captchaToken, setCaptchaToken] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (key: Key, value: string) => setAnswers((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const missing = QUESTIONS.find((q) => !answers[q.key]);
    if (missing) return setError(`Please answer: ${missing.label}`);
    if (!answers.email.includes("@")) return setError("Please add an email address so we can reply.");
    if (!captchaToken) return setError("Please complete the quick verification just above the button.");
    setSending(true);
    try {
      const res = await fetch("/api/feedback/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-captcha-response": captchaToken },
        body: JSON.stringify(answers),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not send that just now.");
      setSent(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send that just now.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-16">
        <div className="mx-auto max-w-xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-gray-900">Thank you</h1>
          <p className="mt-3 text-gray-600">We have your answers. Every reply is read by a person, and it shapes what we build next.</p>
          <Link href="/" className="mt-6 inline-block rounded-xl bg-primary-800 px-5 py-3 font-semibold text-white hover:bg-primary-900">Back to KokoLearn.org</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-900">How did the trial go?</h1>
        <p className="mt-3 text-gray-600">Ten short questions, mostly tick boxes. If something did not work, that is the answer we most need, so please say so.</p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {QUESTIONS.map((q, i) => (
            <fieldset key={q.key} className={card}>
              <legend className="text-base font-semibold text-gray-900">{i + 1}. {q.label}</legend>
              <p className="mt-1 text-sm text-gray-600">{q.help}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {q.options.map((option) => {
                  const selected = answers[q.key] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => update(q.key, option)}
                      aria-pressed={selected}
                      className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${selected ? "border-primary-800 bg-primary-50 text-primary-800" : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className={card}>
            <label className="text-base font-semibold text-gray-900" htmlFor="workedWell">8. What worked well?</label>
            <p className="mt-1 text-sm text-gray-600">A sentence or two is plenty.</p>
            <textarea id="workedWell" rows={3} maxLength={2000} value={answers.workedWell} onChange={(e) => update("workedWell", e.target.value)} className={field} />
          </div>
          <div className={card}>
            <label className="text-base font-semibold text-gray-900" htmlFor="fixFirst">9. What should we fix first?</label>
            <p className="mt-1 text-sm text-gray-600">If something got in the way, name it here. This is the one we act on.</p>
            <textarea id="fixFirst" rows={3} maxLength={2000} value={answers.fixFirst} onChange={(e) => update("fixFirst", e.target.value)} className={field} />
          </div>
          <div className={card}>
            <label className="text-base font-semibold text-gray-900" htmlFor="email">10. Your email, so we can reply</label>
            <p className="mt-1 text-sm text-gray-600">We only use this to follow up on your feedback.</p>
            <input id="email" type="email" value={answers.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" className={field} />
          </div>
          <TurnstileWidget onToken={setCaptchaToken} className="flex justify-center" />
          {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={sending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-800 px-5 py-4 font-semibold text-white hover:bg-primary-900 disabled:opacity-60">
            {sending && <Loader2 className="h-5 w-5 animate-spin" />}
            Send my feedback
          </button>
          <p className="pb-8 text-center text-xs text-gray-600">KokoLearn.org — your answers stay with us and are never sold.</p>
        </form>
      </div>
    </main>
  );
}
