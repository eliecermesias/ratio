import { redirect } from "next/navigation";

export default async function LegacyInstitutionDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> }) {
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const query = q ? `?q=${encodeURIComponent(q)}` : "";
  redirect(`/configuracion/instituciones/${encodeURIComponent(id)}${query}`);
}
