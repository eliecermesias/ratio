CREATE TYPE "UserColorScheme" AS ENUM ('SYSTEM', 'LIGHT', 'DARK');

ALTER TABLE "user_preferences"
ADD COLUMN "color_scheme" "UserColorScheme" NOT NULL DEFAULT 'SYSTEM';
