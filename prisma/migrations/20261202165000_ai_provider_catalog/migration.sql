INSERT INTO "ai_provider_definitions" ("id", "kind", "display_name", "enabled", "supported_auth_methods", "capabilities", "updated_at") VALUES
  ('provider-microsoft-copilot', 'MICROSOFT_COPILOT', 'Microsoft 365 Copilot', false, ARRAY['OAUTH_DELEGATED'], '{"implemented":false,"requiresUserLicense":true,"consentMayBeAdminBlocked":true}'::jsonb, CURRENT_TIMESTAMP),
  ('provider-google-gemini', 'GOOGLE_GEMINI', 'Gemini API', false, ARRAY['API_KEY'], '{"implemented":false,"signInIsNotAuthorization":true}'::jsonb, CURRENT_TIMESTAMP),
  ('provider-openai', 'OPENAI', 'OpenAI API (ChatGPT no incluye API)', false, ARRAY['API_KEY'], '{"implemented":false,"webSubscriptionIsNotApi":true}'::jsonb, CURRENT_TIMESTAMP),
  ('provider-anthropic-claude', 'ANTHROPIC_CLAUDE', 'Claude API', false, ARRAY['API_KEY'], '{"implemented":false,"webSubscriptionIsNotApi":true}'::jsonb, CURRENT_TIMESTAMP),
  ('provider-deepseek', 'DEEPSEEK', 'DeepSeek API', false, ARRAY['API_KEY'], '{"implemented":false,"webSubscriptionIsNotApi":true}'::jsonb, CURRENT_TIMESTAMP),
  ('provider-ratio-managed', 'RATIO_MANAGED', 'RATIO Managed (futuro)', false, ARRAY[]::TEXT[], '{"implemented":false,"reserved":true}'::jsonb, CURRENT_TIMESTAMP)
ON CONFLICT ("kind") DO NOTHING;
