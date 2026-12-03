-- These tokens are only used for identity login and the application does not
-- call provider APIs with them. Keep the account linkage, discard unused secrets.
UPDATE "accounts"
SET "access_token" = NULL,
    "refresh_token" = NULL,
    "id_token" = NULL,
    "session_state" = NULL;
