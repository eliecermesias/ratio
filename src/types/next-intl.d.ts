import type { AppMessages } from "@/messages";

declare module "next-intl" {
  interface AppConfig {
    Locale: "es-CO" | "en";
    Messages: AppMessages;
  }
}
