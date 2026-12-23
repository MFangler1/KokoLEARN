import assert from "node:assert/strict";
import { test } from "node:test";
import { referralCodeForUser } from "../lib/referrals/code.ts";
test("repeated requests compute the same code; accounts sharing an old prefix differ", async () => {
  const [a,b,c] = await Promise.all(["ABCDEFGH-first", "ABCDEFGH-first", "ABCDEFGH-second"].map(referralCodeForUser));
  assert.equal(a,b);
  assert.notEqual(a,c);
  assert.match(a, /^[0-9A-F]{20}$/);
  assert.ok(!a.startsWith("ABCDEFGH"));
});
