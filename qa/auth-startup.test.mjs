import assert from "node:assert/strict";
import { test } from "node:test";
import "../lib/auth/context-storage.ts";
import { getCurrentRequestState, runWithRequestState } from "@better-auth/core/context";

test("requests that arrive together on a new server all keep their sign-in state", async () => {
  const request = () => {
    const store = new WeakMap();
    return runWithRequestState(store, async () => {
      await null;
      assert.equal(await getCurrentRequestState(), store);
    });
  };
  await Promise.all([request(), request(), request()]);
});
