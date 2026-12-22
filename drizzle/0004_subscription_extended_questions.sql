-- For existing databases, check PRAGMA table_info(subscriptions) first.
-- If extended_questions already exists with INTEGER affinity and DEFAULT 0,
-- preserve its values and skip this single-statement file. Continue with 0005.
-- If its definition differs, reconcile the schema before continuing.
ALTER TABLE subscriptions ADD COLUMN extended_questions INTEGER DEFAULT 0;
