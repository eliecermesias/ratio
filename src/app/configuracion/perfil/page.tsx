import { ConfigurationSectionPage } from "../_components/section-page";

export default function ProfilePage({ searchParams }: { searchParams: Promise<{ copilot?: string; institution?: string }> }) {
  return ConfigurationSectionPage({ slug: "perfil", searchParams });
}
