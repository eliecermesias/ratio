INSERT INTO "ai_provider_definitions" ("kind", "display_name", "enabled", "supported_auth_methods", "capabilities", "updated_at")
VALUES (
  'OLLAMA_LOCAL',
  'Ollama local (fallback de Ratio)',
  TRUE,
  ARRAY['LOCAL'],
  '{"implemented":true,"textGeneration":true,"managedByRatio":true,"noSubscription":true}'::jsonb,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("kind") DO UPDATE SET
  "display_name" = EXCLUDED."display_name",
  "enabled" = EXCLUDED."enabled",
  "supported_auth_methods" = EXCLUDED."supported_auth_methods",
  "capabilities" = EXCLUDED."capabilities",
  "updated_at" = CURRENT_TIMESTAMP;
