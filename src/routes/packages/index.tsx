import { createFileRoute } from "@tanstack/react-router";

import { PackageCard } from "@/components/cirkular/PackageCard";
import { PageShell, StepBar } from "@/components/cirkular/shared";
import { PACKAGES } from "@/data/packages";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/packages/")({
  head: () =>
    pageHead(
      "Furniture rental packages",
      "Eight second-hand IKEA furniture rental packages, from student essentials to a full living room, each in Basic, Comfort and Complete sizes.",
    ),
  component: PackagesPage,
});

function PackagesPage() {
  return (
    <PageShell>
      <StepBar current={1} />
      <h1 className="text-4xl font-bold">Choose your package</h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">
        Each package comes in three sizes. There is no fixed package price: your monthly rent
        depends on the second-hand pieces available, the ones you choose and how long you commit.
      </p>
      <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {PACKAGES.map((pkg) => (
          <PackageCard key={pkg.id} pkg={pkg} />
        ))}
      </div>
    </PageShell>
  );
}
