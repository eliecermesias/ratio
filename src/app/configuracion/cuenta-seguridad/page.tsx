import { ConfigurationSectionPage } from "../_components/section-page";

export default function AccountSecurityPage({ searchParams }: { searchParams: Promise<{ copilot?: string; institution?: string }> }) {
  return ConfigurationSectionPage({ slug: "cuenta-seguridad", searchParams });
}
