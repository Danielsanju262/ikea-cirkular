import { createFileRoute, Link } from "@tanstack/react-router";

import { Lifecycle } from "@/components/cirkular/Lifecycle";
import { PageShell } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import {
  COMMITMENT_OPTIONS,
  OWNERSHIP_INSTALMENTS,
  TIER_LABELS,
  TIER_ORDER,
  TIER_PRICING,
} from "@/data/pricing-config";
import { calculateItemRent, formatEuro } from "@/lib/pricing";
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
  const example = calculateItemRent(32.99, "basic", 4, 6);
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

      <section className="mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">How your rent is calculated</h2>
          <p className="mt-3 text-muted-foreground">
            Every item's monthly rent has four parts. Only the furniture value counts towards
            ownership.
          </p>
          <ul className="mt-6 space-y-4 text-sm">
            <li>
              <strong>Furniture value.</strong> The second-hand value divided by{" "}
              {OWNERSHIP_INSTALMENTS} months. The value already reflects the item's condition.
            </li>
            <li>
              <strong>Service margin.</strong> A percentage of the monthly furniture value.
            </li>
            <li>
              <strong>Delivery and handling.</strong> One cost per package, shared between its
              items and spread over your minimum commitment. It ends when the commitment does.
            </li>
            <li>
              <strong>Maintenance.</strong> A small monthly cost per package, shared between its
              items.
            </li>
          </ul>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-96 text-left text-sm">
              <thead>
                <tr className="border-b-2 border-foreground">
                  <th className="py-2 pr-4">Package size</th>
                  <th className="py-2 pr-4">Delivery and handling</th>
                  <th className="py-2 pr-4">Maintenance</th>
                  <th className="py-2">Margin</th>
                </tr>
              </thead>
              <tbody>
                {TIER_ORDER.map((tier) => (
                  <tr key={tier} className="border-b">
                    <td className="py-2 pr-4 font-bold">{TIER_LABELS[tier]}</td>
                    <td className="py-2 pr-4">{formatEuro(TIER_PRICING[tier].deliveryCost)} per package</td>
                    <td className="py-2 pr-4">
                      {formatEuro(TIER_PRICING[tier].monthlyMaintenanceCost)} per month
                    </td>
                    <td className="py-2">{Math.round(TIER_PRICING[tier].markupRate * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border p-6">
          <h3 className="text-lg font-bold">Worked example</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            STEFAN chair, second-hand value {formatEuro(32.99)}, IKEA Elev Basic (4 items),
            6-month commitment.
          </p>
          <dl className="mt-4 divide-y text-sm tabular-nums">
            {[
              ["Furniture value (32.99 ÷ 24)", example.monthlyFurnitureValue],
              ["Service margin (10%)", example.profitMarkup],
              ["Delivery and handling (60 ÷ 4 ÷ 6)", example.deliveryShare],
              ["Maintenance (2 ÷ 4)", example.maintenanceShare],
            ].map(([label, value]) => (
              <div key={label as string} className="flex justify-between gap-4 py-2">
                <dt>{label}</dt>
                <dd>€{(value as number).toFixed(4)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 py-3 font-bold">
              <dt>Monthly rent for the first 6 months</dt>
              <dd>{formatEuro(example.initialMonthlyRent)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 font-bold text-success">
              <dt>Monthly rent after 6 months</dt>
              <dd>{formatEuro(example.loyaltyMonthlyRent)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt>Instalments left until you own it</dt>
              <dd>{OWNERSHIP_INSTALMENTS - 6} months</dd>
            </div>
          </dl>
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
