import { ConfigurationSectionPage } from "../_components/section-page";

export default function AccessibilityPage({ searchParams }: { searchParams: Promise<{ copilot?: string; institution?: string }> }) {
  return ConfigurationSectionPage({ slug: "accesibilidad", searchParams });
}
