import { ConfigurationSectionPage } from "../_components/section-page";

export default function NotificationsPage({ searchParams }: { searchParams: Promise<{ copilot?: string; institution?: string }> }) {
  return ConfigurationSectionPage({ slug: "notificaciones", searchParams });
}
