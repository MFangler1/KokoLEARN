import assert from "node:assert/strict";
import { test } from "node:test";
import { deepseekBody } from "../lib/ai/deepseek.ts";

const messages = [{ role: "user", content: "Hello" }];

test("uses a current DeepSeek model with paid thinking turned off", () => {
  const body = deepseekBody({ messages, temperature: 0.7, maxTokens: 4000, json: true });
  assert.equal(body.model, "deepseek-flash");
  assert.deepEqual(body.thinking, { type: "disabled" });
  assert.equal(body.max_tokens, 4000);
  assert.deepEqual(body.response_format, { type: "json_object" });
});

test("only asks for JSON when a lesson needs it", () => {
  assert.equal("response_format" in deepseekBody({ messages, temperature: 0.3, maxTokens: 500 }), false);
});
