-- Apenas PostgreSQL da Gestao Comercial; nenhuma alteracao no WinThor/Oracle.
ALTER TABLE pitterpan_winthor_stock ADD COLUMN attributes jsonb NOT NULL DEFAULT '{}';
ALTER TABLE pitterpan_winthor_imports
  ADD COLUMN connector_version text,
  ADD COLUMN metadata_fields jsonb NOT NULL DEFAULT '[]';
