-- Official source records may not report an institution's NIT.
ALTER TABLE "institutions" ALTER COLUMN "nit" DROP NOT NULL;
