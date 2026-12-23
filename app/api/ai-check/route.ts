// TEMPORARY, test site only. Runs one fixed AI check, keeps the result and
// never runs again, so the cost is capped. Takes no input. Not for merging.
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { askDeepSeek, deepseekBody } from "@/lib/ai/deepseek";
import { LESSON_SYSTEM_PROMPT, validateAndShuffleLesson } from "@/lib/curriculum/validate-lesson";
import { buildLessonPrompt, parseLessonResponse } from "@/lib/curriculum/prompts";
import { getKeyStage, getNextObjective } from "@/lib/curriculum/data";
import { prepareTutorQuestion, tutorReply } from "@/lib/tutor/safety";

export const dynamic = "force-dynamic";

export async function GET() {
  const { env } = await getCloudflareContext({ async: true });
  const e = env as unknown as { KOKOLEARN_ENV?: string; KV?: { get(k: string): Promise<string | null>; put(k: string, v: string): Promise<void> } };
  if (e.KOKOLEARN_ENV !== "staging" || !e.KV) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const saved = await e.KV.get("ai-check-1");
  if (saved) return NextResponse.json(JSON.parse(saved));
  await e.KV.put("ai-check-1", JSON.stringify({ state: "running" }));

  const key = process.env.DEEPSEEK_API_KEY ?? "";
  const out: Record<string, unknown> = { state: "done" };
  try {
    const objective = getNextObjective([], 8, "Maths")!;
    const started = Date.now();
    const res = await askDeepSeek(key, {
      messages: [
        { role: "system", content: LESSON_SYSTEM_PROMPT },
        { role: "user", content: buildLessonPrompt({ childName: "Rowan", childAge: 8, interests: ["dinosaurs"], subject: "Maths", objective: objective.objective, objectiveId: objective.id, keyStage: getKeyStage(8), questionCount: 5, difficulty: "medium", avoidQuestions: [] }) },
      ],
      temperature: 0.7, maxTokens: 4000, json: true,
    });
    const data = await res.json();
    const parsed = parseLessonResponse(data.choices?.[0]?.message?.content ?? "");
    out.lesson = { status: res.status, ms: Date.now() - started, model: data.model, usage: data.usage, error: data.error?.message, finish: data.choices?.[0]?.finish_reason, valid: Boolean(parsed && validateAndShuffleLesson(parsed, 5)), content: parsed };

    if (res.ok) {
      const q = prepareTutorQuestion({ message: "How do I share six apples equally between two people?", childAge: 8, subject: "Maths" });
      if (q.kind === "model") {
        const r = await askDeepSeek(key, { messages: q.messages, temperature: 0.3, maxTokens: 500 });
        const d = await r.json();
        out.tutor = { status: r.status, model: d.model, usage: d.usage, error: d.error?.message, reply: tutorReply(d.choices?.[0]?.message?.content) };
      }
    }
    const old = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ ...deepseekBody({ messages: [{ role: "user", content: "Say hi" }], temperature: 0, maxTokens: 5 }), model: "deepseek-chat", thinking: undefined }),
    });
    const od = await old.json();
    out.oldModel = { status: old.status, model: od.model, error: od.error?.message };
  } catch (err) {
    out.failed = String(err).slice(0, 200);
  }
  await e.KV.put("ai-check-1", JSON.stringify(out));
  return NextResponse.json(out);
}
