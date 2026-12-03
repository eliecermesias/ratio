import type { CatalogSourceSnapshot, InstitutionSourceRecord, ProgramSourceRecord } from "./source";

export type NormalizedInstitution = Omit<InstitutionSourceRecord, "nit"> & { nit: string | null; parentSniesCode?: string };
export type ValidatedSnapshot = { metadata: CatalogSourceSnapshot["metadata"]; institutions: NormalizedInstitution[]; programs: ProgramSourceRecord[]; institutionalContactEmails?: NonNullable<CatalogSourceSnapshot["institutionalContactEmails"]>; hash: string };

const values = {
  campus: { PRINCIPAL: "PRINCIPAL", SECCIONAL: "SECCIONAL", PRINCIPAL_: "PRINCIPAL" },
  sector: { OFICIAL: "OFICIAL", PUBLICO: "OFICIAL", PRIVADO: "PRIVADO", "REGIMEN ESPECIAL": "REGIMEN_ESPECIAL" },
  character: { UNIVERSIDAD: "UNIVERSIDAD", "INSTITUCION UNIVERSITARIA": "INSTITUCION_UNIVERSITARIA", "INSTITUCION UNIVERSITARIA/ESCUELA TECNOLOGICA": "INSTITUCION_UNIVERSITARIA", "INSTITUCION TECNOLOGICA": "INSTITUCION_TECNOLOGICA", "INSTITUCION TECNICA PROFESIONAL": "INSTITUCION_TECNICA_PROFESIONAL" },
} as const;

function text(value: string | undefined, label: string) {
  const v = value?.trim().replace(/\s+/g, " ");
  if (!v) throw new TypeError(`${label} es obligatorio`);
  return v;
}
function key(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toUpperCase(); }
function normalizedStatus(value:string,label:string){const k=key(value);if(k.includes("INACT")||k.includes("CANCEL")||k.includes("REVOC")||k.includes("SUSPEND")||k.includes("NO VIGENTE"))return "INACTIVE";if(k.includes("ACTIV")||k.includes("VIGENTE"))return "ACTIVE";throw new TypeError(`${label} no reconocido: ${value}`);}
function mapped<T extends Record<string, string>>(map: T, value: string, label: string): T[keyof T] {
  const k = key(value) as keyof T;
  const result = map[k];
  if (!result) throw new TypeError(`${label} no reconocido: ${value}`);
  return result;
}
export function normalizeNit(value: string) {
  const normalized = value.toUpperCase().replace(/[^0-9K]/g, "");
  return normalized.length >= 8 && normalized.length <= 12 ? normalized : "";
}

export function validateCatalogSnapshot(snapshot: CatalogSourceSnapshot): ValidatedSnapshot {
  if (!snapshot.metadata.complete) throw new TypeError("La fuente indicó que la descarga está incompleta");
  const institutions = snapshot.institutions.map((item) => ({
    ...item,
    sniesCode: text(item.sniesCode, "Código SNIES"),
    nit: normalizeNit(item.nit ?? "") || null,
    officialName: text(item.officialName, "Nombre institucional"),
    campusType: mapped(values.campus, item.campusType, "Tipo de sede"),
    sector: mapped(values.sector, key(item.sector), "Sector"),
    academicCharacter: mapped(values.character, key(item.academicCharacter), "Carácter académico"),
    officialStatus: normalizedStatus(item.officialStatus,"Estado institucional"),
    legalNature: text(item.legalNature,"Naturaleza jurídica"),
    departmentName: text(item.departmentName, "Departamento"),
    municipalityName: text(item.municipalityName, "Municipio"),
  }));
  const byCode = new Map<string, NormalizedInstitution>();
  const principalNits=new Map<string,string>();
  for (const institution of institutions) {
    if (byCode.has(institution.sniesCode)) throw new TypeError(`Código SNIES duplicado: ${institution.sniesCode}`);
    if(institution.campusType==="PRINCIPAL" && institution.nit){const prior=principalNits.get(institution.nit);if(prior)throw new TypeError(`NIT normalizado repetido entre IES principales: ${prior} y ${institution.sniesCode}`);principalNits.set(institution.nit,institution.sniesCode);}
    byCode.set(institution.sniesCode, institution);
  }
  for (const institution of institutions) {
    if(!/^\d{1,12}$/.test(institution.sniesCode))throw new TypeError(`Código SNIES inválido: ${institution.sniesCode}`);
    if(institution.accreditation?.accredited){const a=institution.accreditation;if(!a.resolutionNumber||!a.issuedAt||Number.isNaN(Date.parse(a.issuedAt))||!Number.isInteger(a.validityYears)||Number(a.validityYears)<1||Number(a.validityYears)>15)throw new TypeError(`Acreditación institucional incompleta para SNIES ${institution.sniesCode}`);}
    if (institution.parentSniesCode && !byCode.has(institution.parentSniesCode)) throw new TypeError(`IES padre inexistente: ${institution.parentSniesCode}`);
    if (institution.parentSniesCode === institution.sniesCode) throw new TypeError(`La IES ${institution.sniesCode} no puede ser su propia padre`);
    let ancestor = institution.parentSniesCode; const seen = new Set([institution.sniesCode]);
    while (ancestor) { if (seen.has(ancestor)) throw new TypeError(`Jerarquía circular en ${institution.sniesCode}`); seen.add(ancestor); ancestor = byCode.get(ancestor)?.parentSniesCode; }
  }
  const programs = snapshot.programs.map((item) => ({ ...item,
    sniesCode: text(item.sniesCode, "Código SNIES de programa"),
    institutionSniesCode: text(item.institutionSniesCode, "IES del programa"),
    officialName: text(item.officialName, "Nombre del programa"),
    academicLevel: text(item.academicLevel, "Nivel académico"), educationLevel: text(item.educationLevel, "Nivel de formación"), modality: text(item.modality, "Modalidad"),
    officialStatus: normalizedStatus(item.officialStatus,"Estado del programa"),
    offerings: item.offerings.map((o) => ({ ...o, departmentName: text(o.departmentName, "Departamento de oferta"), municipalityName: text(o.municipalityName, "Municipio de oferta") })),
  }));
  const programKeys = new Set<string>();
  for (const p of programs) { if (!/^\d{1,12}$/.test(p.sniesCode)&&!/^SIN-SNIES-[a-f0-9]{20}$/.test(p.sniesCode))throw new TypeError(`Código SNIES de programa inválido: ${p.sniesCode}`);if (!byCode.has(p.institutionSniesCode)) throw new TypeError(`Programa huérfano ${p.sniesCode}: IES ${p.institutionSniesCode} inexistente`); const k = `${p.institutionSniesCode}:${p.sniesCode}`; if (programKeys.has(k)) throw new TypeError(`Programa duplicado: ${k}`); programKeys.add(k); }
  // Normalize parent codes and ensure identity hashes ignore source ordering.
  const canonical = JSON.stringify({ institutions: [...institutions].sort((a,b)=>a.sniesCode.localeCompare(b.sniesCode)), programs: [...programs].map(p=>({...p,offerings:[...p.offerings].sort((a,b)=>`${a.departmentCode}:${a.municipalityCode}`.localeCompare(`${b.departmentCode}:${b.municipalityCode}`))})).sort((a,b)=>`${a.institutionSniesCode}:${a.sniesCode}`.localeCompare(`${b.institutionSniesCode}:${b.sniesCode}`)) });
  let hash = 2166136261; for (let i=0;i<canonical.length;i++) hash = Math.imul(hash ^ canonical.charCodeAt(i),16777619);
  const institutionCodes = new Set(institutions.map((institution) => institution.sniesCode));
  const institutionalContactEmails = snapshot.institutionalContactEmails?.map((contact) => {
    const institutionSniesCode = text(contact.institutionSniesCode, "IES del correo institucional");
    const email = text(contact.email, "Correo institucional");
    const sourceId = text(contact.sourceId, "Fuente del correo institucional");
    if (!institutionCodes.has(institutionSniesCode)) throw new TypeError(`Correo institucional huérfano: IES ${institutionSniesCode} inexistente`);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new TypeError(`Correo institucional inválido para IES ${institutionSniesCode}`);
    return { institutionSniesCode, email, sourceId, sourceVersion: contact.sourceVersion };
  });
  return { metadata: snapshot.metadata, institutions, programs, institutionalContactEmails, hash: (hash>>>0).toString(16).padStart(8,"0") };
}
