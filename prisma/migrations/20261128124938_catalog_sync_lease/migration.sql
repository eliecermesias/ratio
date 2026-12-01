-- CreateTable
CREATE TABLE "catalog_sync_leases" (
    "id" TEXT NOT NULL DEFAULT 'catalog',
    "owner_id" TEXT NOT NULL,
    "acquired_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "catalog_sync_leases_pkey" PRIMARY KEY ("id")
);
