import assert from "node:assert/strict";
import test from "node:test";

import { SocrataCatalogSource } from "../../src/lib/catalog/socrata-source.ts";

const metadata = { id: "dataset", rowsUpdatedAt: 1_700_000_000 };
const institution = {
  c_digo_instituci_n: "1000",
  nombre_instituci_n: "UNIVERSIDAD DE PRUEBA",
  n_mero_identificaci_n: "900000000-1",
  principal_seccional: "Principal",
  naturaleza_jur_dica: "Corporación",
  sector: "Privado",
  car_cter_acad_mico: "Universidad",
  cod_departamento: "11",
  departamento_domicilio: "Bogotá",
  cod_municipio: "11001",
  municipio_domicilio: "Bogotá",
  acreditada_alta_calidad: "NO",
  fecha_acreditaci_n: "NA",
  resoluci_n_de_la_acreditaci: "NA",
  vigencia_de_la_acreditaci: "NA",
  estado: "Activa",
};
const program = {
  codigoinstitucion: "1000",
  codigoprograma: "2000",
  nombreprograma: "INGENIERÍA DE PRUEBA",
  nombredepartprograma: "Bogotá",
  nombremunicipioprograma: "Bogotá",
  nombreestadoprograma: "Activo",
  nombrenivelacademico: "Pregrado",
  nombrenivelformacion: "Universitaria",
  nombremetodologia: "Presencial",
};

function jsonResponse(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("descarga metadatos y pagina ambas colecciones", async () => {
  const urls: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    urls.push(url);
    if (url.includes("/api/views/")) return jsonResponse(metadata);
    if (url.includes("n5yy-8nav")) return jsonResponse([institution]);
    return jsonResponse([program]);
  };
  const source = new SocrataCatalogSource({
    fetcher,
    pageSize: 10,
    now: () => new Date("2026-01-02T12:00:00Z"),
  });

  const snapshot = await source.fetchSnapshot();

  assert.equal(snapshot.institutions.length, 1);
  assert.equal(snapshot.programs.length, 1);
  assert.equal(snapshot.metadata.complete, true);
  assert.ok(urls.some((url) => url.includes("%24offset=0")));
});

test("trata 'No especifica' como código SNIES ausente y conserva el programa", async () => {
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/api/views/")) return jsonResponse(metadata);
    if (url.includes("n5yy-8nav")) return jsonResponse([institution]);
    return jsonResponse([{ ...program, codigoprograma: "No especifica" }]);
  };
  const snapshot = await new SocrataCatalogSource({ fetcher }).fetchSnapshot();
  assert.equal(snapshot.programs.length, 1);
  assert.match(snapshot.programs[0].sniesCode, /^SIN-SNIES-[a-f0-9]{20}$/);
});

test("usa el título académico cuando MEN reporta la ciudad como nombre del programa", async () => {
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/api/views/")) return jsonResponse(metadata);
    if (url.includes("n5yy-8nav")) return jsonResponse([institution]);
    return jsonResponse([{ ...program, codigoprograma: "11", nombreprograma: "Bogotá", codigodepartprograma: "11", nombredepartprograma: "Bogotá", nombremunicipioprograma: "Bogotá", codigomunicipioprograma: "11001", nombrenbc: "Administración", nombretituloobtenido: "ADMINISTRADOR DE EMPRESAS" }]);
  };
  const snapshot = await new SocrataCatalogSource({ fetcher }).fetchSnapshot();
  assert.equal(snapshot.programs[0].officialName, "ADMINISTRADOR DE EMPRESAS");
  assert.match(snapshot.programs[0].sniesCode, /^SIN-SNIES-[a-f0-9]{20}$/);
  assert.equal(snapshot.programs[0].offerings[0].municipalityName, "Bogotá");
});

test("omite programas cuya institución no está en el catálogo y reporta la incidencia", async () => {
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/api/views/")) return jsonResponse(metadata);
    if (url.includes("n5yy-8nav")) return jsonResponse([institution]);
    return jsonResponse([{ ...program, codigoinstitucion: "9999" }]);
  };
  const snapshot = await new SocrataCatalogSource({ fetcher }).fetchSnapshot();
  assert.equal(snapshot.programs.length, 0);
  assert.equal(snapshot.metadata.warnings?.[0]?.code, "PROGRAM_INSTITUTION_ABSENT");
  assert.match(snapshot.metadata.warnings?.[0]?.message ?? "", /9999/);
});

test("continúa a la siguiente página hasta recibir una página parcial", async () => {
  let institutionPages = 0;
  let programPages = 0;
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/api/views/")) return jsonResponse(metadata);
    if (url.includes("n5yy-8nav")) {
      institutionPages += 1;
      return jsonResponse(institutionPages === 1 ? [institution] : []);
    }
    programPages += 1;
    return jsonResponse(programPages === 1 ? [program] : []);
  };
  const source = new SocrataCatalogSource({ fetcher, pageSize: 1 });

  await source.fetchSnapshot();

  assert.equal(institutionPages, 2);
  assert.equal(programPages, 2);
});

test("reintenta una indisponibilidad transitoria", async () => {
  let attempts = 0;
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/api/views/") && attempts++ === 0) {
      return jsonResponse({ error: true }, 503);
    }
    if (url.includes("/api/views/")) return jsonResponse(metadata);
    if (url.includes("n5yy-8nav")) return jsonResponse([institution]);
    return jsonResponse([program]);
  };
  const source = new SocrataCatalogSource({ fetcher, retries: 1 });

  const snapshot = await source.fetchSnapshot();

  assert.equal(snapshot.institutions.length, 1);
  assert.ok(attempts >= 1);
});

test("rechaza contenido de datos malformado", async () => {
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/api/views/")) return jsonResponse(metadata);
    return jsonResponse({ rows: [] });
  };
  const source = new SocrataCatalogSource({ fetcher, retries: 0 });

  await assert.rejects(() => source.fetchSnapshot(), /colección válida/);
});

test("mapea una resolución oficial de acreditación institucional",async()=>{
 const fetcher:typeof fetch=async input=>{const url=String(input);if(url.includes("/api/views/"))return jsonResponse(metadata);if(url.includes("n5yy-8nav"))return jsonResponse([{...institution,acreditada_alta_calidad:"SI",fecha_acreditaci_n:"2021-08-25",resoluci_n_de_la_acreditaci:"15859",vigencia_de_la_acreditaci:"10"}]);return jsonResponse([program]);};
 const snapshot=await new SocrataCatalogSource({fetcher}).fetchSnapshot();assert.deepEqual(snapshot.institutions[0].accreditation,{accredited:true,resolutionNumber:"15859",issuedAt:"2021-08-25",validityYears:10});
});

test("relaciona sedes seccionales con una principal que comparte el NIT",async()=>{
 const seccional={...institution,c_digo_instituci_n:"1001",principal_seccional:"Seccional"};const fetcher:typeof fetch=async input=>{const url=String(input);if(url.includes("/api/views/"))return jsonResponse(metadata);if(url.includes("n5yy-8nav"))return jsonResponse([seccional,institution]);return jsonResponse([program]);};const snapshot=await new SocrataCatalogSource({fetcher}).fetchSnapshot();assert.equal(snapshot.institutions.find(i=>i.sniesCode==="1001")?.parentSniesCode,"1000");
});

test("el directorio MEN concilia por SNIES y conserva correo y versión", async () => {
  const fetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/api/views/contacts.json")) return jsonResponse({ rowsUpdatedAt: 1780000000 });
    return jsonResponse([{ codigoinsitucion: "1000", correoelectronico: "contacto@ejemplo.edu.co" }, { codigoinsitucion: "1000", correoelectronico: "juridico@ejemplo.edu.co" }, { codigoinsitucion: "9999", correoelectronico: "contacto@desconocido.edu.co" }]);
  };
  const source = new SocrataCatalogSource({ baseUrl: "https://fixture.test", menDirectorsDatasetId: "contacts", fetcher });
  const record = (sniesCode: string, officialName: string) => ({ sourceRecordId: sniesCode, sniesCode, officialName, campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Universidad", officialStatus: "ACTIVE", departmentName: "Bogotá", municipalityName: "Bogotá" });
  const contacts = await source.fetchSupplementaryInstitutionalContacts([record("1000", "Universidad Ejemplo"), record("1001", "Nombre repetido")]);
  assert.equal(contacts.length, 2);
  assert.ok(contacts.every((contact) => contact.institutionSniesCode === "1000"));
  assert.ok(contacts.every((contact) => contact.sourceId === "datos-gov-co-men:contacts"));
  assert.equal(contacts[0]?.sourceVersion, "1780000000");
});
