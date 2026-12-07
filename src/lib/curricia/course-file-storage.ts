import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";

const execFileAsync = promisify(execFile);
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const allowedTypes = new Map([
  ["application/pdf", ".pdf"],
  ["application/msword", ".doc"],
  ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"],
  ["application/vnd.ms-excel", ".xls"],
  ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xlsx"],
]);

function safeName(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "curso";
}

export async function storeCourseAttachment({ institutionId, courseId, courseCode, userId, file }: { institutionId: number; courseId: number; courseCode: string | null; userId: number; file: File }) {
  const extension = allowedTypes.get(file.type);
  if (!extension) throw new Error("Adjunta un archivo PDF, Word o Excel.");
  if (file.size < 1 || file.size > MAX_FILE_SIZE) throw new Error("El documento debe pesar entre 1 byte y 20 MB.");
  const baseName = safeName(courseCode || `curso-${courseId}`);
  const folder = path.join(process.cwd(), "storage", "curricia", String(institutionId), String(courseId));
  await mkdir(folder, { recursive: true });
  const storedName = `${baseName}${extension}`;
  const storedPath = path.join(folder, storedName);
  await writeFile(storedPath, Buffer.from(await file.arrayBuffer()));
  let pdfPath: string | null = extension === ".pdf" ? storedPath : null;
  if (!pdfPath) {
    try {
      await execFileAsync("libreoffice", ["--headless", "--convert-to", "pdf", "--outdir", folder, storedPath], { timeout: 60_000 });
      const convertedPath = path.join(folder, `${baseName}.pdf`);
      pdfPath = convertedPath;
    } catch {
      pdfPath = null;
    }
  }
  const relativePath = path.relative(process.cwd(), storedPath);
  const relativePdfPath = pdfPath ? path.relative(process.cwd(), pdfPath) : null;
  const attachment = await prisma.courseDocumentAttachment.upsert({
    where: { courseId },
    create: { institutionId, courseId, originalName: file.name, storedName, mimeType: file.type, size: file.size, storagePath: relativePath, pdfPath: relativePdfPath, createdById: userId },
    update: { institutionId, originalName: file.name, storedName, mimeType: file.type, size: file.size, storagePath: relativePath, pdfPath: relativePdfPath, createdById: userId },
    select: { id: true, originalName: true, mimeType: true, pdfPath: true },
  });
  return attachment;
}

export function isAllowedCourseFile(file: FormDataEntryValue | null): file is File {
  return typeof File !== "undefined" && file instanceof File && allowedTypes.has(file.type);
}

export async function removeCourseAttachmentFiles(attachment: { storagePath: string; pdfPath: string | null }) {
  await Promise.all([rm(path.join(process.cwd(), attachment.storagePath), { force: true }), attachment.pdfPath ? rm(path.join(process.cwd(), attachment.pdfPath), { force: true }) : Promise.resolve()]);
}
