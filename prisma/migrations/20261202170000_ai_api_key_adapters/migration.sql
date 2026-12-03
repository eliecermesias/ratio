UPDATE "ai_provider_definitions"
SET "capabilities" = CASE "kind"
  WHEN 'GOOGLE_GEMINI' THEN '{"implemented":true,"textGeneration":true,"signInIsNotAuthorization":true}'::jsonb
  WHEN 'OPENAI' THEN '{"implemented":true,"textGeneration":true,"webSubscriptionIsNotApi":true}'::jsonb
  WHEN 'ANTHROPIC_CLAUDE' THEN '{"implemented":true,"textGeneration":true,"webSubscriptionIsNotApi":true}'::jsonb
  WHEN 'DEEPSEEK' THEN '{"implemented":true,"textGeneration":true,"webSubscriptionIsNotApi":true}'::jsonb
  ELSE "capabilities"
END,
"updated_at" = CURRENT_TIMESTAMP
WHERE "kind" IN ('GOOGLE_GEMINI', 'OPENAI', 'ANTHROPIC_CLAUDE', 'DEEPSEEK');
