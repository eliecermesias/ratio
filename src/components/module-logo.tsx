import Image from "next/image";

import type { academicModules } from "@/lib/academic-modules";

type AcademicModule = (typeof academicModules)[number];

type ModuleLogoProps = {
  module: AcademicModule;
  variant?: "icon" | "wordmark";
  className?: string;
  priority?: boolean;
};

export function ModuleLogo({
  module,
  variant = "wordmark",
  className = "",
  priority = false,
}: ModuleLogoProps) {
  const classes = `module-identity module-identity-${variant} tone-${module.tone} ${className}`.trim();

  if (variant === "icon") {
    return (
      <span className={classes}>
        <Image alt="" aria-hidden="true" height={256} priority={priority} src={module.image} width={256} />
      </span>
    );
  }

  return (
    <span aria-label={module.name} className={classes} role="img">
      <Image alt="" aria-hidden="true" height={256} priority={priority} src={module.image} width={256} />
      <span className="module-identity-name" aria-hidden="true">
        {module.name.slice(0, -2)}<b>IA</b>
      </span>
    </span>
  );
}
