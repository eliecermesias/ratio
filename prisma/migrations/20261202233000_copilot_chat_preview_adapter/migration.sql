UPDATE "ai_provider_definitions"
SET "display_name" = 'Microsoft 365 Copilot (beta de pruebas)',
    "enabled" = false,
    "capabilities" = COALESCE("capabilities", '{}'::jsonb) || '{"implemented":true,"previewOnly":true,"requiresUserLicense":true,"consentMayBeAdminBlocked":true}'::jsonb,
    "updated_at" = CURRENT_TIMESTAMP
WHERE "kind" = 'MICROSOFT_COPILOT';
