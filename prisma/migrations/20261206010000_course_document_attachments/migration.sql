CREATE TABLE "course_document_attachments" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "AcademicCourseCatalog_Id" INTEGER NOT NULL,
    "original_name" TEXT NOT NULL,
    "stored_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "storage_path" TEXT NOT NULL,
    "pdf_path" TEXT,
    "CreatedBy_User_Id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_document_attachments_pkey" PRIMARY KEY ("Id")
);

CREATE UNIQUE INDEX "course_document_attachments_AcademicCourseCatalog_Id_key" ON "course_document_attachments"("AcademicCourseCatalog_Id");
CREATE INDEX "course_document_attachments_Institution_Id_idx" ON "course_document_attachments"("Institution_Id");

ALTER TABLE "course_document_attachments" ADD CONSTRAINT "course_document_attachments_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "course_document_attachments" ADD CONSTRAINT "course_document_attachments_AcademicCourseCatalog_Id_fkey" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_document_attachments" ADD CONSTRAINT "course_document_attachments_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
