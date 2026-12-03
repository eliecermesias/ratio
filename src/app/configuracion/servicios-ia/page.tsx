import { ConfigurationSectionPage } from "../_components/section-page";

export default function AiServicesPage({ searchParams }: { searchParams: Promise<{ copilot?: string; institution?: string }> }) {
  return ConfigurationSectionPage({ slug: "servicios-ia", searchParams });
}
