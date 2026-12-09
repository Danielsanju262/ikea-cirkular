import logo from "@/assets/ikea-cirkular-wordmark.png.asset.json";
import { cn } from "@/lib/utils";

/** The IKEA Cirkulär logo supplied by the project owner, with the spelling corrected to "Cirkulär". */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <img
      src={logo.url}
      alt="IKEA Cirkulär"
      width={1509}
      height={259}
      className={cn("h-11 w-auto", className)}
    />
  );
}
