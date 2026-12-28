UPDATE "ai_provider_definitions"
SET
  "display_name" = 'RATIO Online experimental (MLVoca)',
  "capabilities" = '{"implemented":true,"textGeneration":true,"managedByRatio":true,"noAuthentication":true,"freeTierCompatible":true,"nonCommercialDevelopmentOnly":true}'::jsonb,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "kind" = 'RATIO_MANAGED';
