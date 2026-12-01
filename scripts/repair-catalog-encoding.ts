import "dotenv/config";

import { prisma } from "../src/lib/prisma.ts";
import { hasCorruptedOfficialText, repairOfficialText } from "../src/lib/catalog/official-text.ts";

const repairNullable = (value: string | null) => value === null ? null : repairOfficialText(value);

const [institutions, programs, locations] = await Promise.all([
  prisma.institution.findMany(),
  prisma.academicProgramCatalogEntry.findMany(),
  prisma.programOfferingLocation.findMany(),
]);

const unresolved = new Set<string>();
for (const value of [
  ...institutions.flatMap((row) => [row.officialName, row.localNameOverride, row.shortName, row.legalNature, row.departmentName, row.municipalityName, row.address, row.legalActType]),
  ...programs.flatMap((row) => [row.officialName, row.localNameOverride, row.academicLevel, row.educationLevel, row.modality, row.menRecognition, row.cineBroadField, row.cineNarrowField, row.cineDetailedField]),
  ...locations.flatMap((row) => [row.departmentName, row.municipalityName, row.address]),
]) {
  if (value && hasCorruptedOfficialText(repairOfficialText(value))) unresolved.add(value);
}

if (unresolved.size) {
  throw new Error(`Hay valores del catálogo sin una corrección segura: ${[...unresolved].slice(0, 20).join(" | ")}`);
}

let repairedInstitutions = 0;
let repairedPrograms = 0;
let repairedLocations = 0;

await prisma.$transaction(async (tx) => {
  for (const row of institutions) {
    const officialName = repairOfficialText(row.officialName);
    const data = {
      officialName,
      normalizedName: officialName.toLocaleLowerCase("es"),
      localNameOverride: repairNullable(row.localNameOverride),
      shortName: repairNullable(row.shortName),
      legalNature: repairOfficialText(row.legalNature),
      departmentName: repairOfficialText(row.departmentName),
      municipalityName: repairOfficialText(row.municipalityName),
      address: repairNullable(row.address),
      legalActType: repairNullable(row.legalActType),
    };
    if (JSON.stringify(data) !== JSON.stringify({
      officialName: row.officialName,
      normalizedName: row.normalizedName,
      localNameOverride: row.localNameOverride,
      shortName: row.shortName,
      legalNature: row.legalNature,
      departmentName: row.departmentName,
      municipalityName: row.municipalityName,
      address: row.address,
      legalActType: row.legalActType,
    })) {
      await tx.institution.update({ where: { id: row.id }, data: { ...data, sourceHash: null } });
      repairedInstitutions += 1;
    }
  }

  for (const row of programs) {
    const officialName = repairOfficialText(row.officialName);
    const data = {
      officialName,
      normalizedName: officialName.toLocaleLowerCase("es"),
      localNameOverride: repairNullable(row.localNameOverride),
      academicLevel: repairOfficialText(row.academicLevel),
      educationLevel: repairOfficialText(row.educationLevel),
      modality: repairOfficialText(row.modality),
      menRecognition: repairNullable(row.menRecognition),
      cineBroadField: repairNullable(row.cineBroadField),
      cineNarrowField: repairNullable(row.cineNarrowField),
      cineDetailedField: repairNullable(row.cineDetailedField),
    };
    if (JSON.stringify(data) !== JSON.stringify({
      officialName: row.officialName,
      normalizedName: row.normalizedName,
      localNameOverride: row.localNameOverride,
      academicLevel: row.academicLevel,
      educationLevel: row.educationLevel,
      modality: row.modality,
      menRecognition: row.menRecognition,
      cineBroadField: row.cineBroadField,
      cineNarrowField: row.cineNarrowField,
      cineDetailedField: row.cineDetailedField,
    })) {
      await tx.academicProgramCatalogEntry.update({ where: { id: row.id }, data: { ...data, sourceHash: null } });
      repairedPrograms += 1;
    }
  }

  for (const row of locations) {
    const data = {
      departmentName: repairOfficialText(row.departmentName),
      municipalityName: repairOfficialText(row.municipalityName),
      address: repairNullable(row.address),
    };
    if (JSON.stringify(data) !== JSON.stringify({ departmentName: row.departmentName, municipalityName: row.municipalityName, address: row.address })) {
      await tx.programOfferingLocation.update({ where: { id: row.id }, data });
      repairedLocations += 1;
    }
  }
}, { maxWait: 10_000, timeout: 120_000 });

console.log(JSON.stringify({ repairedInstitutions, repairedPrograms, repairedLocations }));
await prisma.$disconnect();
