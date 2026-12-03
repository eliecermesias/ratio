import { createHash } from "node:crypto";
import type {
  CatalogFetchOptions,
  CatalogSource,
  CatalogSourceSnapshot,
  InstitutionSourceRecord,
  ProgramSourceRecord,
} from "./source";
import { repairOfficialText } from "./official-text.ts";

type FetchLike = typeof fetch;
type UnknownRecord = Record<string, unknown>;

type SocrataMetadata = {
  id?: unknown;
  name?: unknown;
  rowsUpdatedAt?: unknown;
};

export type SocrataCatalogSourceOptions = {
  baseUrl?: string;
  institutionDatasetId?: string;
  programDatasetId?: string;
  menDirectorsDatasetId?: string;
  pageSize?: number;
  retries?: number;
  timeoutMs?: number;
  fetcher?: FetchLike;
  now?: () => Date;
};

const DEFAULT_BASE_URL = "https://www.datos.gov.co";
const DEFAULT_INSTITUTION_DATASET = "n5yy-8nav";
const DEFAULT_PROGRAM_DATASET = "upr9-nkiz";

function stringValue(value: unknown) {
  if (typeof value === "string") return repairOfficialText(value.trim());
  if (typeof value === "number") return String(value);
  return "";
}

function optionalValue(value: unknown) {
  const result = stringValue(value);
  return result || undefined;
}

function normalizeNit(value: string) {
  const normalized = value.toUpperCase().replace(/[^0-9K]/g, "");
  return normalized.length >= 8 && normalized.length <= 12 ? normalized : "";
}

function requiredValue(row: UnknownRecord, field: string) {
  const result = stringValue(row[field]);
  if (!result) throw new TypeError(`La fuente no contiene el campo ${field}`);
  return result;
}

function internalProgramCode(row: UnknownRecord, institutionSniesCode: string, officialName: string) {
  const identity = [
    institutionSniesCode,
    officialName,
    row.nombreestadoprograma,
    row.nombrenivelacademico,
    row.nombrenivelformacion,
    row.nombremetodologia,
    row.cantidadcreditos,
    row.nombretituloobtenido,
    row.nombreareaconocimiento,
    row.nombrenbc,
  ].map((value) => stringValue(value).normalize("NFKC").toLocaleLowerCase("es").replace(/\s+/g, " "));
  const hash = createHash("sha256").update(JSON.stringify(identity)).digest("hex").slice(0, 20);
  return `SIN-SNIES-${hash}`;
}

function toIsoTimestamp(value: unknown) {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds > 0
    ? new Date(seconds * 1000).toISOString()
    : undefined;
}

function assertRecordArray(value: unknown, label: string): UnknownRecord[] {
  if (!Array.isArray(value) || value.some((row) => !row || typeof row !== "object")) {
    throw new TypeError(`${label} no devolvió una colección válida`);
  }
  return value as UnknownRecord[];
}

export class SocrataCatalogSource implements CatalogSource {
  get domainEvidenceSourceIds() { return { website: this.id, contactEmails: `datos-gov-co-men:${this.menDirectorsDatasetId}` }; }
  readonly id = "datos-gov-co-men";

  private readonly baseUrl: string;
  private readonly institutionDatasetId: string;
  private readonly programDatasetId: string;
  private readonly menDirectorsDatasetId: string;
  private readonly pageSize: number;
  private readonly retries: number;
  private readonly timeoutMs: number;
  private readonly fetcher: FetchLike;
  private readonly now: () => Date;

  constructor(options: SocrataCatalogSourceOptions = {}) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
    this.institutionDatasetId =
      options.institutionDatasetId ?? DEFAULT_INSTITUTION_DATASET;
    this.programDatasetId = options.programDatasetId ?? DEFAULT_PROGRAM_DATASET;
    this.menDirectorsDatasetId = options.menDirectorsDatasetId ?? "muyy-6yw9";
    this.pageSize = options.pageSize ?? 5_000;
    this.retries = options.retries ?? 2;
    this.timeoutMs = options.timeoutMs ?? 20_000;
    this.fetcher = options.fetcher ?? fetch;
    this.now = options.now ?? (() => new Date());
  }

  async fetchSnapshot(options: CatalogFetchOptions = {}): Promise<CatalogSourceSnapshot> {
    const [institutionMetadata, programMetadata, institutionRows, programRows] =
      await Promise.all([
        this.fetchMetadata(this.institutionDatasetId, options.signal),
        this.fetchMetadata(this.programDatasetId, options.signal),
        this.fetchAllRows(this.institutionDatasetId, "Instituciones", options),
        this.fetchAllRows(this.programDatasetId, "Programas", options),
      ]);

    const institutions = institutionRows.map((row) =>
      this.mapInstitution(row, institutionMetadata),
    );
    const principals=new Map<string,InstitutionSourceRecord[]>();for(const institution of institutions){const key=normalizeNit(institution.nit??"");if(key&&institution.campusType.toUpperCase()==="PRINCIPAL")principals.set(key,[...(principals.get(key)??[]),institution]);}
    for(const institution of institutions){if(institution.campusType.toUpperCase()!=="SECCIONAL")continue;const key=normalizeNit(institution.nit??"");if(!key)continue;const matches=principals.get(key)??[];if(matches.length===1)institution.parentSniesCode=matches[0].sniesCode;}
    const mappedPrograms = this.mapPrograms(programRows, programMetadata);
    const institutionCodes = new Set(institutions.map((institution) => institution.sniesCode));
    const orphanPrograms = mappedPrograms.filter((program) => !institutionCodes.has(program.institutionSniesCode));
    const programs = mappedPrograms.filter((program) => institutionCodes.has(program.institutionSniesCode));
    const institutionVersion = String(institutionMetadata.rowsUpdatedAt ?? "unknown");
    const programVersion = String(programMetadata.rowsUpdatedAt ?? "unknown");
    const publishedAt = [
      toIsoTimestamp(institutionMetadata.rowsUpdatedAt),
      toIsoTimestamp(programMetadata.rowsUpdatedAt),
    ]
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1);

    return {
      metadata: {
        source: this.id,
        version: `${institutionVersion}:${programVersion}`,
        publishedAt,
        fetchedAt: this.now().toISOString(),
        complete: true,
        ...(orphanPrograms.length ? { warnings: orphanPrograms.map((program) => ({
          resourceType: "Program",
          externalKey: `${program.institutionSniesCode}:${program.sniesCode}`,
          code: "PROGRAM_INSTITUTION_ABSENT",
          message: `Programa omitido porque la IES ${program.institutionSniesCode} no aparece en el catálogo institucional vigente.`,
        })) } : {}),
      },
      institutions,
      programs,
    };
  }

  async fetchSupplementaryInstitutionalContacts(institutions: InstitutionSourceRecord[], options: CatalogFetchOptions = {}) {
    const datasetId = this.menDirectorsDatasetId;
    const [metadata, rows] = await Promise.all([
      this.fetchJson(`${this.baseUrl}/api/views/${datasetId}.json`, options.signal),
      this.fetchAllRows(datasetId, "Directorio de directivos MEN", options),
    ]);
    const bySniesCode = new Map<string, InstitutionSourceRecord[]>();
    for (const institution of institutions) {
      bySniesCode.set(institution.sniesCode, [...(bySniesCode.get(institution.sniesCode) ?? []), institution]);
    }
    const version = String((metadata as SocrataMetadata).rowsUpdatedAt ?? "unknown");
    const contacts = new Map<string, { institutionSniesCode: string; email: string; sourceId: string; sourceVersion: string }>();
    for (const raw of rows) {
      const row = raw as UnknownRecord;
      const sniesCode = stringValue(row.codigoinsitucion);
      const matches = bySniesCode.get(sniesCode) ?? [];
      if (matches.length !== 1) continue;
      const emails = stringValue(row.correoelectronico).match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
      for (const email of emails) {
        const normalizedEmail = email.toLocaleLowerCase("en-US");
        contacts.set(`${matches[0]!.sniesCode}:${normalizedEmail}`, {
          institutionSniesCode: matches[0]!.sniesCode,
          email: normalizedEmail,
          sourceId: `datos-gov-co-men:${datasetId}`,
          sourceVersion: version,
        });
      }
    }
    return [...contacts.values()];
  }

  private async fetchMetadata(datasetId: string, signal?: AbortSignal) {
    const value = await this.fetchJson(
      `${this.baseUrl}/api/views/${datasetId}`,
      signal,
    );
    if (!value || typeof value !== "object") {
      throw new TypeError(`Metadatos inválidos para ${datasetId}`);
    }
    return value as SocrataMetadata;
  }

  private async fetchAllRows(
    datasetId: string,
    label: string,
    options: CatalogFetchOptions = {},
  ) {
    const rows: UnknownRecord[] = [];
    let offset = 0;
    let totalRows: number | null = null;
    if (options.onProgress) {
      try {
        const count = await this.fetchJson(`${this.baseUrl}/resource/${datasetId}.json?$select=count(*)%20as%20total`, options.signal);
        const parsed = Number(Array.isArray(count) ? (count[0] as UnknownRecord | undefined)?.total : NaN);
        if (Number.isFinite(parsed) && parsed >= 0) totalRows = parsed;
      } catch {
        totalRows = null;
      }
      await options.onProgress({ datasetId, rowsProcessed: 0, totalRows, isInitial: true });
    }

    while (true) {
      const query = new URLSearchParams({
        $limit: String(this.pageSize),
        $offset: String(offset),
        $order: ":id",
      });
      const value = await this.fetchJson(
        `${this.baseUrl}/resource/${datasetId}.json?${query}`,
        options.signal,
      );
      const page = assertRecordArray(value, label);
      rows.push(...page);
      if (options.onProgress) await options.onProgress({ datasetId, rowsProcessed: page.length, totalRows, isInitial: false });
      if (page.length < this.pageSize) break;
      offset += page.length;
    }

    return rows;
  }

  private async fetchJson(url: string, externalSignal?: AbortSignal) {
    let lastError: unknown;

    for (let attempt = 0; attempt <= this.retries; attempt += 1) {
      const timeoutSignal = AbortSignal.timeout(this.timeoutMs);
      const signal = externalSignal
        ? AbortSignal.any([externalSignal, timeoutSignal])
        : timeoutSignal;
      try {
        const response = await this.fetcher(url, {
          headers: { Accept: "application/json" },
          signal,
        });
        if (!response.ok) {
          throw new Error(`Socrata respondió HTTP ${response.status}`);
        }
        return await response.json();
      } catch (error) {
        lastError = error;
        if (externalSignal?.aborted || attempt === this.retries) throw error;
      }
    }

    throw lastError;
  }

  private mapInstitution(
    row: UnknownRecord,
    metadata: SocrataMetadata,
  ): InstitutionSourceRecord {
    const sniesCode = requiredValue(row, "c_digo_instituci_n");
    const accreditationValue=optionalValue(row.acreditada_alta_calidad)?.toUpperCase();
    let accreditation:InstitutionSourceRecord["accreditation"];
    if(accreditationValue==="SI")accreditation={accredited:true,resolutionNumber:optionalValue(row.resoluci_n_de_la_acreditaci),issuedAt:optionalValue(row.fecha_acreditaci_n),validityYears:Number(row.vigencia_de_la_acreditaci)};
    else if(accreditationValue==="NO")accreditation={accredited:false};
    else throw new TypeError(`Estado de acreditación institucional inválido para SNIES ${sniesCode}`);
    return {
      sourceRecordId: sniesCode,
      sniesCode,
      nit: optionalValue(row.n_mero_identificaci_n),
      officialName: requiredValue(row, "nombre_instituci_n"),
      campusType: requiredValue(row, "principal_seccional"),
      sector: requiredValue(row, "sector"),
      academicCharacter: requiredValue(row, "car_cter_acad_mico"),
      legalNature: requiredValue(row, "naturaleza_jur_dica"),
      officialStatus: requiredValue(row, "estado"),
      departmentCode: optionalValue(row.cod_departamento),
      departmentName: requiredValue(row, "departamento_domicilio"),
      municipalityCode: optionalValue(row.cod_municipio),
      municipalityName: requiredValue(row, "municipio_domicilio"),
      address: optionalValue(row.direcci_n_domicilio),
      websiteUrl: optionalValue(row.p_gina_web),
      legalActType: optionalValue(row.norma_de_creaci_n),
      legalActDate: optionalValue(row.fecha_norma_de_creaci_n),
      sourceUpdatedAt:
        optionalValue(row.fecha_actualizacion) ??
        toIsoTimestamp(metadata.rowsUpdatedAt),
      accreditation,
    };
  }

  private mapPrograms(rows: UnknownRecord[], metadata: SocrataMetadata) {
    const programs = new Map<string, ProgramSourceRecord>();

    for (const row of rows) {
      const institutionSniesCode = requiredValue(row, "codigoinstitucion");
      const reportedName = optionalValue(row.nombreprograma);
      const titleName = optionalValue(row.nombretituloobtenido);
      const nbcName = optionalValue(row.nombrenbc);
      const comparable = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").replace(/[^a-z0-9]+/g, " ").trim();
      const placeNames = [optionalValue(row.nombredepartprograma), optionalValue(row.nombremunicipioprograma)].filter((value): value is string => Boolean(value));
      const placeholderNames = new Set(["no especifica", "no informado", "sin informacion", "no aplica"]);
      const reportedNameKey = reportedName ? comparable(reportedName) : "";
      const nameIsLocation = placeNames.some(place => comparable(place) === reportedNameKey);
      const reportedNameIsPlaceholder = placeholderNames.has(reportedNameKey);
      // This MEN export currently repeats the delivery municipality in nombreprograma.
      // Use the academic title, then the knowledge area, instead of exposing a city as a program.
      const officialName = (!nameIsLocation && !reportedNameIsPlaceholder ? reportedName : undefined)
        ?? (titleName && !placeholderNames.has(comparable(titleName)) ? titleName : undefined)
        ?? (nbcName && !placeholderNames.has(comparable(nbcName)) ? nbcName : undefined);
      const reportedSniesCode = optionalValue(row.codigoprograma);
      const placeCodes = [optionalValue(row.codigodepartprograma), optionalValue(row.codigomunicipioprograma)].filter((value): value is string => Boolean(value));
      // Short values in codigoprograma often repeat the department code; only preserve
      // a numeric identifier that is not a geographic code. Otherwise derive a stable key.
      const officialSniesCode = reportedSniesCode && /^\d{4,12}$/.test(reportedSniesCode) && !placeCodes.includes(reportedSniesCode)
        ? reportedSniesCode
        : undefined;
      // MEN includes placeholder rows that only carry institution data; they are not programs.
      if (!officialName) continue;
      const sniesCode = officialSniesCode ?? internalProgramCode(row, institutionSniesCode, officialName);
      const key = `${institutionSniesCode}:${sniesCode}`;
      const departmentName = requiredValue(row, "nombredepartprograma");
      const municipalityName = requiredValue(row, "nombremunicipioprograma");
      const offering = {
        departmentCode: optionalValue(row.codigodepartprograma),
        departmentName,
        municipalityCode: optionalValue(row.codigomunicipioprograma),
        municipalityName,
      };
      const existing = programs.get(key);

      if (existing) {
        if (
          !existing.offerings.some(
            (item) =>
              item.departmentName === departmentName &&
              item.municipalityName === municipalityName,
          )
        ) {
          existing.offerings.push(offering);
        }
        continue;
      }

      programs.set(key, {
        sourceRecordId: key,
        institutionSniesCode,
        sniesCode,
        officialName,
        officialStatus: requiredValue(row, "nombreestadoprograma"),
        academicLevel: requiredValue(row, "nombrenivelacademico"),
        educationLevel: requiredValue(row, "nombrenivelformacion"),
        modality: requiredValue(row, "nombremetodologia"),
        menRecognition: optionalValue(row.nombretipoacreditacion),
        cineBroadField: optionalValue(row.nombreareaconocimiento),
        sourceUpdatedAt: toIsoTimestamp(metadata.rowsUpdatedAt),
        offerings: [offering],
      });
    }

    return [...programs.values()];
  }
}
