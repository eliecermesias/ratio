import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { requireUser } from "@/lib/catalog/access";
import { getSelectableInstitutions } from "@/lib/institution-context";
import { InstitutionSelector } from "./institution-selector";

export default async function SelectInstitutionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const institutions = await getSelectableInstitutions(await requireUser(), { take: 12 });
  if (!institutions.length) redirect("/configuracion/instituciones");
  return <main className="institution-selection-page"><InstitutionSelector institutions={institutions} /></main>;
}
