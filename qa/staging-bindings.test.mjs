import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const config = name => JSON.parse(readFileSync(new URL("../" + name, import.meta.url), "utf8"));
test("checked-in staging Worker, D1 and KV are distinct from production", () => {
  const prod = config("wrangler.jsonc"), stage = config("wrangler.staging.jsonc");
  assert.equal(stage.name, "kokolearn-staging");
  assert.notEqual(stage.name, prod.name);
  assert.equal(stage.vars.KOKOLEARN_ENV, "staging");
  for (const [resources, id] of [["d1_databases", "database_id"], ["kv_namespaces", "id"]]) {
    const prodIds = new Set(prod[resources].map(resource => resource[id]));
    for (const resource of stage[resources]) {
      assert.ok(resource[id]);
      assert.equal(prodIds.has(resource[id]), false);
    }
  }
  assert.ok(!stage.routes?.length, "staging config must not route the production domain");
});
