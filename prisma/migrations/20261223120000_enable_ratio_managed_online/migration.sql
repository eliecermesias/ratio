UPDATE "ai_provider_definitions"
SET
  "display_name" = 'RATIO Online central',
  "enabled" = true,
  "supported_auth_methods" = ARRAY[]::TEXT[],
  "capabilities" = '{"implemented":true,"textGeneration":true,"managedByRatio":true,"serverCredentialOnly":true,"freeTierCompatible":true}'::jsonb,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "kind" = 'RATIO_MANAGED';
