import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useRef, useState } from "react";

import { PageShell, Photo, StepBar } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { categoryLabel, getPackage, tierItemLimit } from "@/data/packages";
import {
  COMMITMENT_OPTIONS,
  TIER_LABELS,
  TIER_ORDER,
  type CommitmentMonths,
  type TierId,
} from "@/data/pricing-config";
import { cn } from "@/lib/utils";
import { useCirkular } from "@/store/cirkular-store";

export const Route = createFileRoute("/packages/$packageId")({
  loader: ({ params }) => {
    const pkg = getPackage(params.packageId);
    if (!pkg) throw notFound();
    return { name: pkg.name, englishName: pkg.englishName, description: pkg.description };
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `${loaderData.name} – ${loaderData.englishName} package | IKEA Cirkulär`
      : "Package | IKEA Cirkulär";
    const description = loaderData?.description ?? "A second-hand IKEA furniture rental package.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: PackagePage,
  notFoundComponent: () => (
    <PageShell>
      <h1 className="text-2xl font-bold">Package not found</h1>
      <p className="mt-2 text-muted-foreground">We don't have a package with that name.</p>
      <Button asChild variant="dark" className="mt-6">
        <Link to="/packages">See all packages</Link>
      </Button>
    </PageShell>
  ),
  errorComponent: () => (
    <PageShell>
      <h1 className="text-2xl font-bold">This package didn't load</h1>
      <Button asChild variant="dark" className="mt-6">
        <Link to="/packages">See all packages</Link>
      </Button>
    </PageShell>
  ),
});

function PackagePage() {
  const { packageId } = Route.useParams();
  const pkg = getPackage(packageId);
  const { builder, configurePackage } = useCirkular();
  const navigate = useNavigate();
  const samePackage = builder.packageId === packageId;
  const [tierChoice, setTierChoice] = useState<TierId | null>(null);
  const [commitmentChoice, setCommitmentChoice] = useState<CommitmentMonths | null>(null);
  const commitmentRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  if (!pkg) return null;

  const tier = tierChoice ?? (samePackage ? builder.tier : "basic");
  const commitment = commitmentChoice ?? (samePackage ? builder.commitment : 6);
  const itemLimit = tierItemLimit(pkg, tier);
  const basicCategories = new Map(pkg.tiers.basic.map((s) => [s.category, s.quantity]));
  const comfortCategories = new Map(pkg.tiers.comfort.map((s) => [s.category, s.quantity]));

  const start = () => {
    configurePackage(pkg.id, tier, commitment);
    void navigate({ to: "/build" });
  };

  return (
    <PageShell className="pb-28 lg:pb-8">
      <StepBar current={1} />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <Photo
          image={pkg.image}
          alt={`A room furnished with the ${pkg.name} package`}
          priority
          width={1200}
          height={900}
          className="aspect-4/3 w-full"
        />
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-primary">
            {pkg.englishName}
          </p>
          <h1 className="mt-1 text-4xl font-bold">{pkg.name}</h1>
          <p className="mt-3 text-lg text-muted-foreground">{pkg.description}</p>
          <p className="mt-4 text-sm">
            Your rent is calculated from the second-hand pieces you pick in the next step, so no
            fixed package price is shown here.
          </p>
        </div>
      </div>

      <section className="mt-12" aria-labelledby="tier-heading">
        <h2 id="tier-heading" className="text-2xl font-bold">
          1. Choose your package size
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The size sets how many pieces of each kind you can rent. To rent more, choose a larger
          size.
        </p>
        <div role="radiogroup" aria-labelledby="tier-heading" className="mt-6 grid gap-4 lg:grid-cols-3">
          {TIER_ORDER.map((t) => {
            const selected = t === tier;
            const previous = t === "comfort" ? basicCategories : t === "complete" ? comfortCategories : null;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setTierChoice(t);
                  commitmentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={cn(
                  "flex flex-col border-2 p-5 text-left transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  selected ? "border-primary bg-info-soft" : "border-border hover:border-foreground hover:bg-secondary/50",
                )}
              >
                <span className="flex w-full items-start justify-between gap-3">
                  <span>
                    <span className="block text-xl font-bold">{TIER_LABELS[t]}</span>
                    <span className="block text-sm text-muted-foreground">
                      {tierItemLimit(pkg, t)} items
                    </span>
                  </span>
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                      selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                    )}
                  >
                    {selected && <Check className="size-4" />}
                  </span>
                </span>
                {previous && (
                  <span className="mt-3 text-xs font-bold uppercase tracking-wide text-primary">
                    Everything in {t === "comfort" ? "Basic" : "Comfort"}, plus the items marked new
                  </span>
                )}
                <ul className="mt-3 space-y-1.5 text-sm">
                  {pkg.tiers[t].map((slot) => {
                    const before = previous?.get(slot.category) ?? (previous ? 0 : slot.quantity);
                    const isNew = previous !== null && slot.quantity > before;
                    return (
                      <li key={slot.category} className="flex items-baseline gap-2">
                        <span className="w-6 shrink-0 font-bold tabular-nums">{slot.quantity}×</span>
                        <span>{categoryLabel(slot.category, slot.quantity).toLowerCase()}</span>
                        {isNew && (
                          <span className="rounded-sm bg-brand-yellow px-1.5 text-xs font-bold text-brand-yellow-foreground">
                            new
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </button>
            );
          })}
        </div>
      </section>

      <section ref={commitmentRef} className="mt-12" aria-labelledby="commitment-heading">
        <h2 id="commitment-heading" className="text-2xl font-bold">
          2. How long would you like to commit to renting your furniture?
        </h2>
        <div
          role="radiogroup"
          aria-labelledby="commitment-heading"
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {COMMITMENT_OPTIONS.map((option) => {
            const selected = option.months === commitment;
            return (
              <button
                key={option.months}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setCommitmentChoice(option.months);
                  ctaRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                }}
                className={cn(
                  "border-2 p-5 text-left transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  selected ? "border-primary bg-info-soft" : "border-border hover:border-foreground hover:bg-secondary/50",
                )}
              >
                <span className="block text-2xl font-bold">{option.months} months</span>
                <span className="block text-sm">{option.label}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-6 grid gap-4 text-sm md:grid-cols-2">
          <p className="bg-secondary p-4">
            <strong>This is only a minimum period.</strong> You are not signing a mandatory
            24-month contract.
          </p>
          <p className="bg-secondary p-4">
            <strong>Afterwards, you choose.</strong> Return your furniture, or keep renting with
            no new fixed commitment.
          </p>
        </div>
      </section>

      <div ref={ctaRef} className="mt-10 flex flex-wrap items-center gap-4 border-t pt-6">
        <Button asChild variant="outline" size="lg">
          <Link to="/packages">← Back to packages</Link>
        </Button>
        <Button variant="dark" size="lg" onClick={start}>
          Choose your furniture
        </Button>
        <p className="text-sm text-muted-foreground">
          {pkg.name} · {TIER_LABELS[tier]} · {itemLimit} items · {commitment}-month minimum
        </p>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 shadow-lg lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <p className="min-w-0 text-sm">
            <span className="block font-bold">
              {pkg.name} · {TIER_LABELS[tier]}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {itemLimit} items · {commitment}-month minimum
            </span>
          </p>
          <Button variant="dark" onClick={start}>
            Choose furniture →
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
