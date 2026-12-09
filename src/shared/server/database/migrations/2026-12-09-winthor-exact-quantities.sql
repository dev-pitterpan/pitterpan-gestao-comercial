-- PostgreSQL da Gestao Comercial. Nunca executar no Oracle/WinThor.
-- Preserva os valores existentes e permite representar ausencia sem inventar zero.
ALTER TABLE pitterpan_winthor_stock
  ALTER COLUMN balance DROP NOT NULL,
  ALTER COLUMN balance TYPE numeric USING balance::numeric,
  ALTER COLUMN reserved TYPE numeric USING reserved::numeric;
