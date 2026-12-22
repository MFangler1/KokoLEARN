import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

const migrations = new URL("../drizzle/", import.meta.url);
const files = readdirSync(migrations).filter(name => name.endsWith(".sql")).sort();
const sql = name => readFileSync(new URL(name, migrations), "utf8");

for (const initialized of [false, true]) {
  test(initialized ? "retain existing add-ons and referral records" : "complete a fresh subscription schema", () => {
    const db = new DatabaseSync(":memory:");
    try {
      for (const name of files.filter(name => name < "0004")) db.exec(sql(name));
      db.exec("INSERT INTO subscriptions (id,user_id,created_at,updated_at) VALUES ('s','u',1,1)");
      if (initialized) {
        db.exec("ALTER TABLE subscriptions ADD COLUMN extended_questions INTEGER DEFAULT 0");
        db.exec("UPDATE subscriptions SET extended_questions=1 WHERE id='s'");
        db.exec(sql("0005_achievements_and_referrals.sql"));
        db.exec("INSERT INTO referrals (id,referrer_user_id,referred_email,referral_code,created_at) VALUES ('r','u','','CODE',1)");
      }
      const column = db.prepare("PRAGMA table_info(subscriptions)").all().find(row => row.name === "extended_questions");
      if (!column) db.exec(sql("0004_subscription_extended_questions.sql"));
      else {
        assert.equal(column.type, "INTEGER");
        assert.equal(column.dflt_value, "0");
      }
      db.exec(sql("0005_achievements_and_referrals.sql"));
      assert.equal(db.prepare("SELECT extended_questions FROM subscriptions WHERE id='s'").get().extended_questions, Number(initialized));
      assert.equal(db.prepare("SELECT count(*) AS n FROM referrals").get().n, Number(initialized));
      db.exec("INSERT INTO achievements (id,user_id,type,label,description,earned_at) VALUES ('a','u','lesson','Lesson','Completed',1)");
    } finally {
      db.close();
    }
  });
}
