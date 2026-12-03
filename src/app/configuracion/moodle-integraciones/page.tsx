import { ConfigurationSectionPage } from "../_components/section-page";

export default function MoodleIntegrationsPage({ searchParams }: { searchParams: Promise<{ copilot?: string; institution?: string }> }) {
  return ConfigurationSectionPage({ slug: "moodle-integraciones", searchParams });
}
