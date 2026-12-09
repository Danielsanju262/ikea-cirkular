import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { tierItemLimit, type PackageDefinition } from "@/data/packages";
import { Photo } from "./shared";

export function PackageCard({ pkg }: { pkg: PackageDefinition }) {
  return (
    <article className="group flex flex-col">
      <Link
        to="/packages/$packageId"
        params={{ packageId: pkg.id }}
        className="block overflow-hidden bg-secondary"
        tabIndex={-1}
        aria-hidden="true"
      >
        <Photo
          image={pkg.image}
          alt=""
          width={1200}
          height={900}
          className="aspect-4/3 w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-xs font-bold uppercase tracking-wide text-primary">{pkg.englishName}</p>
        <h3 className="mt-1 text-xl font-bold">{pkg.name}</h3>
        <p className="mt-2 flex-1 text-sm text-muted-foreground">{pkg.description}</p>
        <p className="mt-3 text-sm">
          <span className="font-bold">
            {tierItemLimit(pkg, "basic")}, {tierItemLimit(pkg, "comfort")} or{" "}
            {tierItemLimit(pkg, "complete")} items
          </span>{" "}
          · Basic, Comfort or Complete
        </p>
        <Button asChild variant="dark" className="mt-4 self-start">
          <Link to="/packages/$packageId" params={{ packageId: pkg.id }}>
            Explore package<span className="sr-only">: {pkg.name}</span>
          </Link>
        </Button>
      </div>
    </article>
  );
}
