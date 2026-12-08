CREATE TABLE pitterpan_winthor_connectors (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text NOT NULL,
  last_seen_at timestamptz,
  health text NOT NULL DEFAULT 'waiting'
    CHECK (health IN ('waiting','online','oracle_unavailable','schema_unavailable','sync_failed'))
);
CREATE UNIQUE INDEX pitterpan_winthor_one_connector ON pitterpan_winthor_connectors(active) WHERE active;
CREATE TABLE pitterpan_winthor_imports (
  id uuid PRIMARY KEY,
  connector_id uuid NOT NULL REFERENCES pitterpan_winthor_connectors(id),
  status text NOT NULL DEFAULT 'loading' CHECK(status IN ('loading','active','retired','failed')),
  observed_at timestamptz NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  expected_rows integer NOT NULL CHECK(expected_rows BETWEEN 1 AND 200000),
  received_rows integer NOT NULL DEFAULT 0 CHECK(received_rows >= 0),
  next_batch integer NOT NULL DEFAULT 0,
  branches jsonb NOT NULL
);
CREATE TABLE pitterpan_winthor_stock (
  import_id uuid NOT NULL REFERENCES pitterpan_winthor_imports(id) ON DELETE CASCADE,
  branch_code text NOT NULL,
  product_code text NOT NULL,
  name text NOT NULL,
  barcode text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  balance numeric(22,6) NOT NULL,
  reserved numeric(22,6),
  PRIMARY KEY(import_id,branch_code,product_code)
);
CREATE INDEX pitterpan_winthor_stock_product ON pitterpan_winthor_stock(import_id,product_code);
CREATE TABLE pitterpan_winthor_batches (
  import_id uuid NOT NULL REFERENCES pitterpan_winthor_imports(id) ON DELETE CASCADE,
  batch integer NOT NULL,
  hash text NOT NULL,
  PRIMARY KEY(import_id,batch)
);
CREATE TABLE pitterpan_winthor_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  active_import uuid REFERENCES pitterpan_winthor_imports(id)
);
INSERT INTO pitterpan_winthor_state(singleton) VALUES(true);
