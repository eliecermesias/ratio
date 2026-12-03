UPDATE ai_provider_definitions
SET enabled = TRUE
WHERE kind IN ('GOOGLE_GEMINI', 'OPENAI', 'ANTHROPIC_CLAUDE', 'DEEPSEEK');
