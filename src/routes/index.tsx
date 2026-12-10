import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, KeyRound, Wallet } from "lucide-react";

import { Lifecycle } from "@/components/cirkular/Lifecycle";
import { PackageCard } from "@/components/cirkular/PackageCard";
import { StarRating } from "@/components/cirkular/StarRating";
import { Photo } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { PACKAGES } from "@/data/packages";
import { getGlobalReviewStats } from "@/data/reviews";
import { useCirkular } from "@/store/cirkular-store";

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
    icon: KeyRound,
    title: "Opportunity to become the owner after 24 monthly instalments",
    text: "Keep renting and the furniture becomes yours. Or return it, it's your call.",
  },
];

const FEATURED_QUOTES = [
  {
    name: "Camille · Paris",
    item: "IKEA Elev · Student Essentials",
    rating: 5,
    title: "Arrived pre-assembled and spotless",
    text: "Moving into a studio with zero upfront furniture bills made everything so easy. Every piece looked like new.",
  },
  {
    name: "Lucas · Lyon",
    item: "IKEA Hemmakontor · Home Office",
    rating: 5,
    title: "Solid desk and chair for remote work",
    text: "Quality-checked, sturdy, and delivered right on time. Great way to furnish without buying everything brand new.",
  },
  {
    name: "Léa · Bordeaux",
    item: "IKEA Vardagsrum · Living Room",
    rating: 5,
    title: "Circular furniture that feels like home",
    text: "Love knowing the sofa and tables already had a first life and will keep going round.",
  },
];

function Index() {
  const { reviews, builder, rental } = useCirkular();
  const stats = getGlobalReviewStats(reviews);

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
              {builder.packageId ? (
                <Button asChild variant="yellow" size="lg">
                  <Link to="/build">Resume your package →</Link>
                </Button>
              ) : (
                <Button asChild variant="yellow" size="lg">
                  <Link to="/packages">Build your package</Link>
                </Button>
              )}
              {rental && (
                <Button
                  asChild
                  size="lg"
                  className="border border-primary-foreground bg-transparent hover:bg-primary-hover"
                >
                  <Link to="/my-cirkular">Track your rental</Link>
                </Button>
              )}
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
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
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

      <section className="bg-secondary">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="text-3xl font-bold">Rated by Cirkulär renters</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="text-2xl font-bold tabular-nums">{stats.average.toFixed(1)}</span>
                <StarRating rating={stats.average} size="lg" />
                <span className="text-sm text-muted-foreground">
                  {stats.totalCount.toLocaleString("en-IE")} verified reviews ·{" "}
                  <strong className="text-foreground">{stats.recommendPercent}%</strong> recommend
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs sm:grid-cols-4">
              {[
                ["Value for money", stats.subAverages.value],
                ["Quality", stats.subAverages.quality],
                ["Appearance", stats.subAverages.appearance],
                ["Condition", stats.subAverages.condition],
              ].map(([label, score]) => (
                <div key={label as string}>
                  <span className="text-muted-foreground">{label}</span>
                  <p className="font-bold tabular-nums">{(score as number).toFixed(1)} / 5</p>
                </div>
              ))}
            </div>
          </div>

          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {FEATURED_QUOTES.map((q) => (
              <li key={q.name} className="bg-background p-6">
                <StarRating rating={q.rating} size="sm" />
                <h3 className="mt-3 font-bold">{q.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{q.text}</p>
                <p className="mt-4 text-xs font-bold">
                  {q.name} <span className="font-normal text-muted-foreground">· {q.item}</span>
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8">
            <div>
              <h3 className="text-xl font-bold">Ready to furnish your home?</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Pick a room package, choose your second-hand pieces, and rent monthly.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="dark" size="lg">
                <Link to="/packages">Build your package</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/how-it-works">How it works</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
