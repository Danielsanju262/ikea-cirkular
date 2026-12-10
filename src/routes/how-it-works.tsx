import { createFileRoute, Link } from "@tanstack/react-router";

import { Lifecycle } from "@/components/cirkular/Lifecycle";
import { PageShell } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { COMMITMENT_OPTIONS, OWNERSHIP_INSTALMENTS } from "@/data/pricing-config";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/how-it-works")({
  head: () =>
    pageHead(
      "How it works",
      "How IKEA Cirkulär works: choose a package, pick second-hand furniture, commit for 3 to 12 months and own it after 24 monthly instalments.",
    ),
  component: HowItWorks,
});

const STEPS = [
  ["Choose a package and size", "Pick one of eight room packages in Basic, Comfort or Complete. The size sets how many pieces of each kind you can rent."],
  ["Choose your minimum commitment", "3, 6, 9 or 12 months. A longer commitment spreads delivery costs over more months, so your rent is lower."],
  ["Pick your furniture", "Choose real second-hand pieces for every slot. Each shows its condition, value and monthly rent."],
  ["We deliver it assembled", "Your furniture arrives quality-checked and pre-assembled. You pay the first month and a refundable deposit."],
  ["Stay, return or own", "After your commitment your rent drops. Return the furniture whenever you like, or keep paying until it is yours."],
];

function HowItWorks() {
  return (
    <PageShell>
      <h1 className="text-4xl font-bold">How IKEA Cirkulär works</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        Rent second-hand IKEA furniture by the month. No 24-month contract: you only commit to a
        short minimum period.
      </p>

      <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="border-t-4 border-primary pt-4">
            <span className="text-4xl font-bold text-primary">{i + 1}</span>
            <h2 className="mt-2 text-lg font-bold">{title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>

      <section className="mt-14 bg-secondary p-6 sm:p-8">
        <h2 className="text-2xl font-bold">The circular lifecycle</h2>
        <div className="mt-6">
          <Lifecycle />
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">Minimum commitment options</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COMMITMENT_OPTIONS.map((o) => (
            <li key={o.months} className="bg-secondary p-5">
              <p className="text-2xl font-bold">{o.months} months</p>
              <p className="text-sm text-muted-foreground">{o.label}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-3xl text-sm text-muted-foreground">
          After your minimum commitment you can return your furniture or keep renting at the
          reduced price, with no new fixed commitment. After {OWNERSHIP_INSTALMENTS} monthly
          furniture payments it is yours.
        </p>
        <Button asChild variant="dark" size="lg" className="mt-8">
          <Link to="/packages">Build your package</Link>
        </Button>
      </section>
    </PageShell>
  );
}
