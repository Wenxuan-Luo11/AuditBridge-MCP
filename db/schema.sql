CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS cases (
  id text PRIMARY KEY, revision integer NOT NULL, facts jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS clauses (
  id text PRIMARY KEY, version text NOT NULL, effective date NOT NULL,
  page integer NOT NULL, body text NOT NULL, embedding vector(3) NOT NULL
);
CREATE TABLE IF NOT EXISTS runs (
  id uuid PRIMARY KEY, case_id text NOT NULL REFERENCES cases(id), revision integer NOT NULL,
  mode text NOT NULL, status text NOT NULL CHECK (status IN ('running','awaiting review','reviewed','failed')),
  evidence jsonb, error text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE clauses ADD COLUMN IF NOT EXISTS semantic_embedding vector(1024);
ALTER TABLE clauses ADD COLUMN IF NOT EXISTS embedding_model text;
CREATE TABLE IF NOT EXISTS reviews (
  run_id uuid PRIMARY KEY REFERENCES runs(id), actor text NOT NULL,
  decision text NOT NULL, reason text NOT NULL, reviewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, run_id uuid NOT NULL REFERENCES runs(id),
  action text NOT NULL, actor text NOT NULL, occurred_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS acknowledged_findings jsonb NOT NULL DEFAULT '[]';
CREATE TABLE IF NOT EXISTS real_payment_postings (
  source_hash text NOT NULL, check_number text NOT NULL, supplier_key text NOT NULL,
  facts jsonb NOT NULL, PRIMARY KEY(source_hash, check_number, supplier_key)
);
CREATE TABLE IF NOT EXISTS real_invoice_reconciliations (
  id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), report jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS real_invoice_reviews (
  snapshot_id uuid NOT NULL REFERENCES real_invoice_reconciliations(id), invoice_reference text NOT NULL,
  invoice_hash text NOT NULL, ledger_hash text NOT NULL, supplier_key text NOT NULL,
  selected_check text, decision text NOT NULL CHECK(decision IN ('Sign off invoice','Request evidence')),
  reason text NOT NULL, acknowledged_findings jsonb NOT NULL, findings jsonb NOT NULL,
  actor text NOT NULL, reviewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(snapshot_id,invoice_reference),
  CHECK(decision <> 'Sign off invoice' OR selected_check IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS real_payment_allocation ON real_invoice_reviews
  (ledger_hash,selected_check,supplier_key) WHERE decision='Sign off invoice';
CREATE UNIQUE INDEX IF NOT EXISTS real_invoice_final_review ON real_invoice_reviews
  (invoice_hash,invoice_reference) WHERE decision='Sign off invoice';
ALTER TABLE real_invoice_reviews ADD COLUMN IF NOT EXISTS allocation_key text;
CREATE UNIQUE INDEX IF NOT EXISTS real_payment_identity_allocation ON real_invoice_reviews
  (allocation_key) WHERE decision='Sign off invoice';
ALTER TABLE real_invoice_reviews ADD COLUMN IF NOT EXISTS workflow_sync_pending boolean NOT NULL DEFAULT true;
ALTER TABLE real_invoice_reviews ADD COLUMN IF NOT EXISTS workflow_retry_after timestamptz NOT NULL DEFAULT now();
ALTER TABLE real_invoice_reviews ADD COLUMN IF NOT EXISTS workflow_last_error text;
CREATE TABLE IF NOT EXISTS evidence_index_runs (
  id uuid PRIMARY KEY, snapshot_id uuid NOT NULL REFERENCES real_invoice_reconciliations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), summary jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS evidence_regions (
  id uuid PRIMARY KEY, index_id uuid NOT NULL REFERENCES evidence_index_runs(id) ON DELETE CASCADE,
  invoice_reference text NOT NULL, field text NOT NULL, metadata jsonb NOT NULL, image_png bytea NOT NULL
);
CREATE INDEX IF NOT EXISTS evidence_regions_field ON evidence_regions(index_id,invoice_reference,field);
CREATE TABLE IF NOT EXISTS camden_source_snapshots (
  id text PRIMARY KEY, content_hash text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), data jsonb NOT NULL
);
