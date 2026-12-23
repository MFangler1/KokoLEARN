// All DeepSeek calls go through here, so the model name is set in one place.
// "deepseek-chat" is an old name that DeepSeek said it would switch off in July
// 2026. It still answered on 23 December 2026, but may stop at any time.
export const DEEPSEEK_MODEL = "deepseek-flash";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function deepseekBody(options: {
  messages: readonly ChatMessage[];
  temperature: number;
  maxTokens: number;
  json?: boolean;
}) {
  return {
    model: DEEPSEEK_MODEL,
    messages: options.messages,
    // Thinking is on by default. It is slower, ignores temperature and adds
    // paid output, so keep the behaviour the old model had.
    thinking: { type: "disabled" },
    temperature: options.temperature,
    max_tokens: options.maxTokens,
    ...(options.json ? { response_format: { type: "json_object" } } : {}),
  };
}

export function askDeepSeek(apiKey: string, options: Parameters<typeof deepseekBody>[0]) {
  return fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(deepseekBody(options)),
  });
}
