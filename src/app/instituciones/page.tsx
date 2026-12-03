import { redirect } from "next/navigation";

export default async function LegacyInstitutionsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  redirect(`/configuracion/instituciones${q ? `?q=${encodeURIComponent(q)}` : ""}`);
}
