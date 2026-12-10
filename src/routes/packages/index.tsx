import { createFileRoute, Link } from "@tanstack/react-router";

import { PackageCard } from "@/components/cirkular/PackageCard";
import { PageShell, StepBar } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { getPackage, PACKAGES } from "@/data/packages";
import { pageHead } from "@/lib/head";
import { useCirkular } from "@/store/cirkular-store";

export const Route = createFileRoute("/packages/")({
  head: () =>
    pageHead(
      "Furniture rental packages",
      "Eight second-hand IKEA furniture rental packages, from student essentials to a full living room, each in Basic, Comfort and Complete sizes.",
    ),
  component: PackagesPage,
});

function PackagesPage() {
  const { builder } = useCirkular();
  const activePkg = builder.packageId ? getPackage(builder.packageId) : undefined;

  return (
    <PageShell>
      <StepBar current={1} />
      {activePkg && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-l-4 border-primary bg-info-soft p-4">
          <div className="text-sm">
            <p className="font-bold">You have an in-progress {activePkg.name} package</p>
            <p className="text-muted-foreground">
              {builder.selections.length} item{builder.selections.length === 1 ? "" : "s"} selected
              so far. Pick up where you left off or choose a new room below.
            </p>
          </div>
          <Button asChild variant="dark">
            <Link to="/build">Continue building →</Link>
          </Button>
        </div>
      )}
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
