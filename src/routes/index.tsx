import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, KeyRound, TrendingDown, Wallet } from "lucide-react";

import { Lifecycle } from "@/components/cirkular/Lifecycle";
import { PackageCard } from "@/components/cirkular/PackageCard";
import { MonthlyPrice, Photo } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { PACKAGES } from "@/data/packages";
import { billedItemRent, formatEuro } from "@/lib/pricing";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IKEA Cirkulär – rent second-hand IKEA furniture, own it over time" },
      {
        name: "description",
        content:
          "Furnish your home with quality second-hand IKEA furniture. Rent monthly, enjoy flexible commitments and make it yours over time.",
      },
      { property: "og:title", content: "IKEA Cirkulär – a better everyday life, without buying everything upfront" },
      {
        property: "og:description",
        content:
          "Rent quality-checked second-hand IKEA furniture monthly and become the owner after 24 instalments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const BENEFITS = [
  {
    icon: Wallet,
    title: "Affordable monthly payments",
    text: "No big upfront bill. Pay a small monthly rent for each piece instead.",
  },
  {
    icon: BadgeCheck,
    title: "Quality-checked second-hand IKEA furniture",
    text: "Every item is inspected, refurbished and graded before it reaches you.",
  },
  {
    icon: TrendingDown,
    title: "Lower monthly rent after your minimum commitment",
    text: "Once your commitment is complete, delivery costs drop out of your rent.",
  },
  {
    icon: KeyRound,
    title: "Opportunity to become the owner after 24 monthly instalments",
    text: "Keep renting and the furniture becomes yours. Or return it, it's your call.",
  },
];

function Index() {
  const example = billedItemRent(32.99, "basic", 4, 6);

  return (
    <main>
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-2">
          <div className="flex flex-col justify-center px-4 py-12 sm:px-6 lg:py-20 lg:pr-12">
            <p className="text-sm font-bold uppercase tracking-wide text-brand-yellow">
              New · IKEA Cirkulär
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
              A better everyday life. Without buying everything upfront.
            </h1>
            <p className="mt-5 max-w-xl text-lg">
              Furnish your home with quality second-hand IKEA furniture. Rent monthly, enjoy
              flexible commitments and make it yours over time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="yellow" size="lg">
                <Link to="/packages">Build your package</Link>
              </Button>
              <Button
                asChild
                size="lg"
                className="border border-primary-foreground bg-transparent hover:bg-primary-hover"
              >
                <Link to="/how-it-works">How it works</Link>
              </Button>
            </div>
          </div>
          <Photo
            image="hero"
            alt="A bright apartment furnished with second-hand IKEA furniture"
            priority
            width={1792}
            height={1008}
            className="h-64 w-full sm:h-96 lg:h-full lg:min-h-[32rem]"
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="text-3xl font-bold">Why rent with Cirkulär</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b) => (
            <li key={b.title} className="border-t-4 border-primary bg-secondary p-6">
              <b.icon className="size-8 text-primary" />
              <h3 className="mt-4 text-lg font-bold leading-snug">{b.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{b.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-secondary">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="text-3xl font-bold">Furniture that keeps going round</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Cirkulär gives IKEA furniture a second, third and fourth life.
          </p>
          <div className="mt-8">
            <Lifecycle />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Start with a room</h2>
            <p className="mt-2 text-muted-foreground">
              Eight packages, three sizes each. You pick the exact pieces.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/packages">See all 8 packages</Link>
          </Button>
        </div>
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {PACKAGES.slice(0, 4).map((pkg) => (
            <PackageCard key={pkg.id} pkg={pkg} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="grid gap-8 border p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h2 className="text-2xl font-bold">Your rent follows the furniture you choose</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              There are no fixed package prices. Each piece has its own monthly rent, based on its
              second-hand value, your package size and how long you commit. For example, a STEFAN
              chair valued at {formatEuro(32.99)} in a 4-item IKEA Elev package with a 6-month
              commitment:
            </p>
            <Button asChild variant="link" className="mt-2 h-auto p-0">
              <Link to="/how-it-works">See the full calculation</Link>
            </Button>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <dt className="mb-2 text-sm font-bold">During your commitment</dt>
              <dd>
                <MonthlyPrice amount={example.initial} size="lg" />
              </dd>
            </div>
            <div>
              <dt className="mb-1 text-sm font-bold">After 6 months</dt>
              <dd className="text-2xl font-bold text-success">
                {formatEuro(example.loyalty)}
                <span className="text-sm font-normal text-foreground"> /month</span>
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  );
}
