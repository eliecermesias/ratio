import { ConfigurationSectionPage } from "../_components/section-page";

export default function PreferencesPage({ searchParams }: { searchParams: Promise<{ copilot?: string; institution?: string }> }) {
  return ConfigurationSectionPage({ slug: "preferencias", searchParams });
}
