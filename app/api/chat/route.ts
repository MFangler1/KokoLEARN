// ── Prof. Koko AI Tutor Chat API ──
// Child-friendly Q&A using DeepSeek with a warm, encouraging persona

import { NextResponse } from "next/server";
import { initAuth } from "@/lib/auth/server";
import { canUsePremiumFeatures } from "@/lib/entitlements";

import { prepareTutorQuestion, tutorReply } from "@/lib/tutor/safety";

export async function POST(req: Request) {
  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({
      headers: new Headers(req.headers),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Tutor chat is a paid feature (free trial gets lessons, not unlimited chat).
    const allowed = await canUsePremiumFeatures(session.user.id, session.user.email);
    if (!allowed) {
      return NextResponse.json(
        { error: "The learning support chat is part of Premium. Upgrade to continue.", code: "premium_required" },
        { status: 403 }
      );
    }

    const question = prepareTutorQuestion(await req.json().catch(() => null));
    if (question.kind === "invalid") {
      return NextResponse.json({ error: "Enter a question up to 600 characters for ages 5–11." }, { status: 400 });
    }
    if (question.kind === "local") {
      return NextResponse.json({ reply: question.reply, character: "Professor Koko", emoji: "🦉" });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "AI API key not configured" }, { status: 500 });
    }

    const aiResponse = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: question.messages,
        temperature: 0.3,
        max_tokens: 500,
      }),
    });

    if (!aiResponse.ok) {
      console.error("DeepSeek chat error:", aiResponse.status);
      return NextResponse.json({ error: "AI chat failed" }, { status: 502 });
    }

    const aiData = await aiResponse.json();
    const reply = tutorReply(aiData.choices?.[0]?.message?.content);

    return NextResponse.json({
      reply,
      character: "Professor Koko",
      emoji: "🦉",
    });
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
