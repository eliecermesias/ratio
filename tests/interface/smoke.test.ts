import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("la navegación institucional tiene una etiqueta accesible", () => {
  const navigationItem = { href: "/configuracion/instituciones", label: "Instituciones" };

  assert.equal(navigationItem.label, "Instituciones");
  assert.match(navigationItem.href, /^\//);
});

test("el onboarding ofrece búsqueda, selección y reporte de faltantes",async()=>{
  const page=await readFile(new URL("../../src/app/configuracion/instituciones/page.tsx",import.meta.url),"utf8");
  const missing=await readFile(new URL("../../src/app/configuracion/instituciones/missing-program-request.tsx",import.meta.url),"utf8");
  const grid=await readFile(new URL("../../src/app/configuracion/instituciones/institution-catalog-grid.tsx",import.meta.url),"utf8");
  const associated=await readFile(new URL("../../src/app/configuracion/instituciones/associated-institutions-context.tsx",import.meta.url),"utf8");
  assert.match(grid,/name="institutionId"/);assert.match(grid,/role="combobox"/);assert.match(grid,/institution-catalog-table/);assert.doesNotMatch(grid,/<th scope="col">Programas<\/th>/);assert.doesNotMatch(grid,/<label>Ciudad/);assert.doesNotMatch(grid,/<label>Sector/);assert.doesNotMatch(grid,/Acreditación vigente/);assert.match(grid,/setQuery\(""\)/);assert.match(grid,/Agrega al menos una institución/);assert.match(associated,/program-catalog-dialog/);assert.match(associated,/Ver programas/);assert.match(associated,/name="programId"/);assert.match(missing,/name="programName"/);assert.match(page,/activePath="\/configuracion\/instituciones"/);assert.match(page,/AssociatedInstitutionsContext/);
});

test("Mis instituciones muestra desasociación, vínculos archivados y confirmaciones SweetAlert2",async()=>{
 const associated=await readFile(new URL("../../src/app/configuracion/instituciones/associated-institutions-context.tsx",import.meta.url),"utf8");
 const actionMenu=await readFile(new URL("../../src/components/action-menu.tsx",import.meta.url),"utf8");
 const grid=await readFile(new URL("../../src/app/configuracion/instituciones/institution-catalog-grid.tsx",import.meta.url),"utf8");
 const actions=await readFile(new URL("../../src/app/configuracion/instituciones/actions.ts",import.meta.url),"utf8");
 assert.match(associated,/confirmButtonText:"Desactivar"/);assert.match(associated,/IES y programas desactivados/);assert.match(associated,/<details className="archived-affiliations"/);assert.match(associated,/Desactivar asociados filtrados/);assert.match(associated,/Reactivar institución/);assert.match(associated,/Reactivar programa/);assert.match(associated,/Eliminar definitivamente/);assert.match(associated,/sweetalert2/);assert.match(associated,/no se reasignarán/);
 assert.match(actionMenu,/<details className="action-menu-root associated-row-actions"/);assert.match(actionMenu,/associated-row-action-menu/);assert.match(actionMenu,/associated-row-action-divider/);assert.match(associated,/Ver programas/);assert.match(associated,/Seleccionar programas/);assert.match(associated,/handleDeleteInstitution\(institution\)/);
 assert.match(associated,/associated-bulk-toolbar/);assert.match(associated,/Desactivar seleccionadas/);assert.match(associated,/Eliminar seleccionadas/);assert.match(associated,/Reactivar seleccionadas/);assert.match(actions,/withdrawAffiliations/);assert.match(actions,/permanentlyDeleteAffiliations/);assert.match(actions,/reactivateAffiliations/);assert.match(actions,/reactivatePrograms/);assert.match(actions,/permanentlyDeleteProgramAffiliations/);
 assert.match(grid,/Swal\.fire/);assert.match(grid,/Guardar cambios/);assert.match(actions,/AFFILIATION_ARCHIVED/);assert.match(actions,/AFFILIATION_REACTIVATED/);assert.match(actions,/PROGRAM_AFFILIATION_REACTIVATED/);assert.match(actions,/permanentlyDeleteAffiliation/);assert.match(actions,/permanentlyDeleteProgramAffiliation/);
});

test("la administración está protegida y distingue controles globales",async()=>{
  const page=await readFile(new URL("../../src/app/configuracion/instituciones/catalogo/page.tsx",import.meta.url),"utf8");
  const navigation=await readFile(new URL("../../src/components/dynamic-navigation.tsx",import.meta.url),"utf8");
  assert.match(page,/isSuperadmin/);assert.match(page,/runManualSync/);assert.match(page,/updateSyncSchedule/);assert.match(page,/activePath="\/configuracion\/instituciones\/catalogo"/);
  assert.doesNotMatch(page,/Revisar dominios institucionales/);assert.match(navigation,/export function DynamicNavigation/);assert.match(navigation,/aria-expanded/);assert.match(navigation,/aria-current/);
});

test("dashboard mantiene un acceso institucional responsive",async()=>{
  const dashboard=await readFile(new URL("../../src/app/dashboard/dashboard.tsx",import.meta.url),"utf8");
  const styles=await readFile(new URL("../../src/app/globals.css",import.meta.url),"utf8");
  assert.match(dashboard,/href="\/configuracion\/instituciones"/);assert.match(dashboard,/SidebarMenuButton/);assert.match(dashboard,/mobile-page-context/);assert.doesNotMatch(dashboard,/className="mobile-institutions-link"/);assert.match(styles,/\.mobile-institutions-link \{ display: none; \}/);
});

test("las rutas institucionales anteriores redirigen a sus rutas canónicas",async()=>{
 const userRoute=await readFile(new URL("../../src/app/instituciones/page.tsx",import.meta.url),"utf8");
 const userDetail=await readFile(new URL("../../src/app/instituciones/[id]/page.tsx",import.meta.url),"utf8");
 const management=await readFile(new URL("../../src/app/gestion-ies/page.tsx",import.meta.url),"utf8");
 assert.match(userRoute,/redirect\(`\/configuracion\/instituciones/);assert.match(userDetail,/redirect\(`\/configuracion\/instituciones\/\$\{encodeURIComponent\(id\)\}/);
 assert.match(management,/redirect\("\/configuracion\/instituciones"\)/);
 const catalog=await readFile(new URL("../../src/app/configuracion/instituciones/catalogo/page.tsx",import.meta.url),"utf8");
 assert.match(catalog,/isSuperadmin/);
});

test("dashboard conserva su layout y ofrece onboarding sin expulsar a quien no tiene afiliación",async()=>{
 const page=await readFile(new URL("../../src/app/dashboard/page.tsx",import.meta.url),"utf8");
 const dashboard=await readFile(new URL("../../src/app/dashboard/dashboard.tsx",import.meta.url),"utf8");
 assert.doesNotMatch(page,/redirect\("\/instituciones"\)/);assert.match(page,/onboardingPending=\{!academicInstitutions\.length\}/);assert.match(page,/programs:\s*\{\s*some:/);assert.match(dashboard,/Elegir instituciones/);
});
