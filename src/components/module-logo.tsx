import Image from "next/image";

import type { AcademicModule } from "@/lib/academic-modules";

type ModuleLogoProps = {
  module: AcademicModule;
  variant?: "compact" | "display" | "icon" | "wordmark";
  className?: string;
  priority?: boolean;
};

export function ModuleLogo({
  module,
  variant = "display",
  className = "",
  priority = false,
}: ModuleLogoProps) {
  const normalizedVariant = variant === "icon" ? "compact" : variant === "wordmark" ? "display" : variant;
  const classes = `module-identity module-identity-${normalizedVariant} tone-${module.tone} ${className}`.trim();

  if (normalizedVariant === "compact") {
    return (
      <span className={classes}>
        <Image alt="" aria-hidden="true" height={256} priority={priority} src={module.assets.compact} width={256} />
      </span>
    );
  }

  if (module.assets.display) return (
    <span aria-label={module.name} className={classes} role="img">
      <Image alt="" aria-hidden="true" height={280} priority={priority} src={module.assets.display} width={310} />
    </span>
  );

  return (
    <span aria-label={module.name} className={classes} role="img">
      <Image alt="" aria-hidden="true" height={256} priority={priority} src={module.assets.compact} width={256} />
      <span className="module-identity-name" aria-hidden="true">
        {module.name.slice(0, -2)}<b>IA</b>
      </span>
    </span>
  );
}
