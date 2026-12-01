import Image from "next/image";

import ratioLogo from "../../Context/Logo_Ratio.png";

type BrandLogoProps = {
  className?: string;
  priority?: boolean;
};

export function BrandLogo({ className = "", priority = false }: BrandLogoProps) {
  return (
    <Image
      alt="RATIO — Academic Intelligence Platform"
      className={`brand-logo-image ${className}`.trim()}
      priority={priority}
      sizes="(max-width: 800px) 64px, 88px"
      src={ratioLogo}
    />
  );
}
