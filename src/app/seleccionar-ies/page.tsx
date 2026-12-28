import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { requireUser } from "@/lib/catalog/access";
import { getSelectableInstitutions } from "@/lib/institution-context";
import { InstitutionSelector } from "./institution-selector";

export default async function SelectInstitutionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const availableInstitutions = await getSelectableInstitutions(await requireUser());
  if (!availableInstitutions.length) redirect("/configuracion/instituciones");
  return <main className="institution-selection-page"><InstitutionSelector institutions={availableInstitutions} /></main>;
}
