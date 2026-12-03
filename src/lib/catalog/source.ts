export type SourceMetadata = {
  source: string;
  version: string;
  publishedAt?: string;
  fetchedAt: string;
  complete: boolean;
  warnings?: Array<{ resourceType: string; externalKey?: string; code: string; message: string }>;
};

export type InstitutionSourceRecord = {
  sourceRecordId: string;
  sniesCode: string;
  nit?: string;
  officialName: string;
  shortName?: string;
  parentSniesCode?: string;
  campusType: string;
  sector: string;
  academicCharacter: string;
  legalNature: string;
  officialStatus: string;
  departmentCode?: string;
  departmentName: string;
  municipalityCode?: string;
  municipalityName: string;
  address?: string;
  websiteUrl?: string;
  legalActType?: string;
  legalActNumber?: string;
  legalActDate?: string;
  sourceUpdatedAt?: string;
  accreditation?: { accredited: boolean; resolutionNumber?: string; issuedAt?: string; validityYears?: number };
};

export type ProgramOfferingSourceRecord = {
  departmentCode?: string;
  departmentName: string;
  municipalityCode?: string;
  municipalityName: string;
};

export type ProgramSourceRecord = {
  sourceRecordId: string;
  institutionSniesCode: string;
  sniesCode: string;
  uniqueRegistration?: string;
  officialName: string;
  officialStatus: string;
  academicLevel: string;
  educationLevel: string;
  modality: string;
  menRecognition?: string;
  cineBroadField?: string;
  cineNarrowField?: string;
  cineDetailedField?: string;
  sourceUpdatedAt?: string;
  offerings: ProgramOfferingSourceRecord[];
};

export type CatalogSourceSnapshot = {
  metadata: SourceMetadata;
  institutions: InstitutionSourceRecord[];
  programs: ProgramSourceRecord[];
  institutionalContactEmails?: Array<{
    institutionSniesCode: string;
    email: string;
    sourceId: string;
    sourceVersion?: string;
  }>;
};

export type CatalogFetchOptions = {
  signal?: AbortSignal;
  onProgress?: (event: { datasetId: string; rowsProcessed: number; totalRows: number | null; isInitial: boolean }) => void | Promise<void>;
};

export interface CatalogSource {
  readonly id: string;
  readonly domainEvidenceSourceIds?: { website: string; contactEmails?: string };
  fetchSnapshot(options?: CatalogFetchOptions): Promise<CatalogSourceSnapshot>;
  fetchSupplementaryInstitutionalContacts?(institutions: InstitutionSourceRecord[], options?: CatalogFetchOptions): Promise<NonNullable<CatalogSourceSnapshot["institutionalContactEmails"]>>;
}

export function assertCatalogSourceSnapshot(
  value: unknown,
): asserts value is CatalogSourceSnapshot {
  if (!value || typeof value !== "object") {
    throw new TypeError("La fuente no entregó un objeto de catálogo");
  }

  const snapshot = value as Partial<CatalogSourceSnapshot>;

  if (
    !snapshot.metadata ||
    typeof snapshot.metadata.source !== "string" ||
    typeof snapshot.metadata.version !== "string" ||
    typeof snapshot.metadata.fetchedAt !== "string" ||
    typeof snapshot.metadata.complete !== "boolean" ||
    !Array.isArray(snapshot.institutions) ||
    !Array.isArray(snapshot.programs)
  ) {
    throw new TypeError("La fuente no cumple el contrato de catálogo");
  }
}
