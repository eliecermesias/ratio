type ProgramPlace = { municipalityName: string; departmentName: string };

function comparable(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").replace(/[^a-z0-9]+/g, " ").trim();
}

export function isCatalogProgramName(name: string, places: ProgramPlace[]) {
  const normalized = comparable(name);
  if (!normalized || ["no especifica", "no informado", "sin informacion", "no aplica"].includes(normalized)) return false;
  return !places.some(place => normalized === comparable(place.municipalityName) || normalized === comparable(place.departmentName));
}
