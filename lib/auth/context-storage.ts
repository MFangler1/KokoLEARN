// Better Auth creates these on first use, after an await. When a page makes two
// requests to a server that has just started, the second replaces the first
// one's storage and the first fails with "No request state found". Parents saw
// a blank dashboard. Creating them here, before any request, removes the race.
import { AsyncLocalStorage } from "node:async_hooks";

// The same shared object that Better Auth looks up. It fills in the version.
const shared = globalThis as unknown as Record<
  symbol,
  { version: string; epoch: number; context: Record<string, unknown> } | undefined
>;
const { context } = (shared[Symbol.for("better-auth:global")] ??= { version: "", epoch: 0, context: {} });

context.requestStateAsyncStorage ??= new AsyncLocalStorage();
context.endpointContextAsyncStorage ??= new AsyncLocalStorage();
context.adapterAsyncStorage ??= new AsyncLocalStorage();
