import type { Prisma } from "@/generated/prisma/client";

export type AcademicDataScope = {
  userId: string;
  institutionId: string;
  programId?: string;
};

export type AcademicModuleHandler = {
  hasData: (
  transaction: Prisma.TransactionClient,
  scope: AcademicDataScope,
  ) => Promise<boolean>;
  deleteData: (
    transaction: Prisma.TransactionClient,
    scope: AcademicDataScope,
  ) => Promise<number | void>;
};

// New modules must register scoped deletion with their existence check so permanent
// affiliation removal can cascade through current and future academic records.
export const academicModuleHandlers: AcademicModuleHandler[] = [];

export async function hasAcademicData(
  transaction: Prisma.TransactionClient,
  scope: AcademicDataScope,
  handlers: AcademicModuleHandler[] = academicModuleHandlers,
): Promise<boolean> {
  for (const handler of handlers) {
    if (await handler.hasData(transaction, scope)) return true;
  }
  return false;
}

export async function deleteAcademicData(
  transaction: Prisma.TransactionClient,
  scope: AcademicDataScope,
  handlers: AcademicModuleHandler[] = academicModuleHandlers,
): Promise<number> {
  let deletedCount = 0;
  for (const handler of handlers) {
    deletedCount += (await handler.deleteData(transaction, scope)) ?? 0;
  }
  return deletedCount;
}
