import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PackageCheck, ShieldCheck } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { OrderSummary } from "@/components/cirkular/OrderSummary";
import { EmptyState, LoadingBlock, PageShell, StepBar } from "@/components/cirkular/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OWNERSHIP_INSTALMENTS } from "@/data/pricing-config";
import { pageHead } from "@/lib/head";
import { buildOrderView } from "@/lib/order";
import { formatEuro } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useCirkular } from "@/store/cirkular-store";

export const Route = createFileRoute("/checkout")({
  head: () =>
    pageHead(
      "Checkout",
      "Enter delivery details, review the rental agreement and confirm your simulated IKEA Cirkulär order.",
    ),
  component: CheckoutPage,
});

const FIELDS = [
  { name: "firstName", label: "First name", type: "text", autoComplete: "given-name", wide: false },
  { name: "lastName", label: "Last name", type: "text", autoComplete: "family-name", wide: false },
  { name: "email", label: "Email", type: "email", autoComplete: "email", wide: false },
  { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel", wide: false },
  { name: "address", label: "Street address", type: "text", autoComplete: "street-address", wide: true },
  { name: "postcode", label: "Postcode", type: "text", autoComplete: "postal-code", wide: false },
  { name: "city", label: "City", type: "text", autoComplete: "address-level2", wide: false },
] as const;

type FieldName = (typeof FIELDS)[number]["name"];
type FormValues = Record<FieldName, string>;

function validate(values: FormValues): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  for (const field of FIELDS) {
    if (!values[field.name].trim()) errors[field.name] = `Enter your ${field.label.toLowerCase()}.`;
  }
  if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (values.postcode.trim() && !/^\d{5}$/.test(values.postcode.trim())) {
    errors.postcode = "Enter a 5-digit French postcode.";
  }
  if (values.phone.trim() && !/^[+\d][\d\s.-]{6,}$/.test(values.phone.trim())) {
    errors.phone = "Enter a valid phone number.";
  }
  return errors;
}

const dateLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Six mock delivery days, starting three days from now and skipping Sundays. */
function deliveryOptions(): { iso: string; label: string }[] {
  const options: { iso: string; label: string }[] = [];
  const day = new Date();
  day.setHours(12, 0, 0, 0);
  day.setDate(day.getDate() + 3);
  while (options.length < 6) {
    if (day.getDay() !== 0) {
      options.push({ iso: day.toISOString().slice(0, 10), label: dateLabel.format(day) });
    }
    day.setDate(day.getDate() + 1);
  }
  return options;
}

function CheckoutPage() {
  const store = useCirkular();
  const { builder } = store;
  const navigate = useNavigate();
  const view = useMemo(() => buildOrderView(builder), [builder]);
  const dates = useMemo(() => deliveryOptions(), []);

  const [values, setValues] = useState<FormValues | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldName | "date" | "agreement", string>>>({});
  const [deliveryDate, setDeliveryDate] = useState("");
  const [accepted, setAccepted] = useState(false);

  if (!store.hydrated) {
    return (
      <PageShell>
        <LoadingBlock />
      </PageShell>
    );
  }
  if (!view || view.items.length === 0) {
    return (
      <PageShell>
        <EmptyState
          title="Nothing to check out yet"
          text="Build a rental package first, then come back to check out."
        />
      </PageShell>
    );
  }
  if (!view.complete) {
    return (
      <PageShell>
        <EmptyState
          title="Your package isn't complete yet"
          text="Fill every furniture slot before checking out."
        >
          <Button asChild variant="dark" size="lg">
            <Link to="/build">Back to your furniture</Link>
          </Button>
        </EmptyState>
      </PageShell>
    );
  }

  const form: FormValues = values ?? {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    postcode: "",
    city: store.location,
  };
  const t = view.totals;
  const remaining = OWNERSHIP_INSTALMENTS - builder.commitment;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = validate(form);
    if (!deliveryDate) found.date = "Choose a delivery date.";
    if (!accepted) found.agreement = "Accept the simulated rental agreement to continue.";
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Please check the highlighted fields.");
      return;
    }
    store.placeOrder({
      customerName: `${form.firstName.trim()} ${form.lastName.trim()}`,
      deliveryAddress: `${form.address.trim()}, ${form.postcode.trim()} ${form.city.trim()}`,
      deliveryDate,
    });
    toast.success("Simulated payment confirmed. Welcome to Cirkulär!");
    void navigate({ to: "/my-cirkular" });
  };

  const agreement = [
    ["Minimum commitment", `You commit to renting for ${builder.commitment} months at ${formatEuro(t.initialMonthly)} a month. This is not a 24-month contract.`],
    ["Refundable security deposit", `${formatEuro(t.deposit)}, equal to one initial monthly payment. It is refunded when you return the furniture in fair condition or become its owner.`],
    ["Reduced monthly payments", `After ${builder.commitment} months your rent drops to ${formatEuro(t.loyaltyMonthly)} a month, with no new fixed commitment.`],
    ["Return eligibility", `You can return your furniture free of charge at any time once the ${builder.commitment}-month minimum commitment is complete.`],
    ["Maintenance policy", "Normal wear and tear is covered. IKEA repairs or replaces faulty items at no extra cost; maintenance is included in your rent."],
    ["Ownership", `After ${OWNERSHIP_INSTALMENTS} monthly furniture payments (${remaining} more after your commitment) the furniture is yours and rent stops.`],
  ];

  return (
    <PageShell>
      <StepBar current={5} />
      <h1 className="text-3xl font-bold">Checkout</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This is a simulation. Use fictional details: nothing is sent or charged.
      </p>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="text-xl font-bold">
              1. Contact and delivery address
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {FIELDS.map((field) => (
                <div key={field.name} className={cn(field.wide && "sm:col-span-2")}>
                  <Label htmlFor={field.name}>{field.label}</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    autoComplete={field.autoComplete}
                    maxLength={120}
                    value={form[field.name]}
                    onChange={(e) => setValues({ ...form, [field.name]: e.target.value })}
                    aria-invalid={errors[field.name] ? true : undefined}
                    aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                    className={cn("mt-1.5 h-12", errors[field.name] && "border-destructive")}
                  />
                  {errors[field.name] && (
                    <p id={`${field.name}-error`} className="mt-1 text-sm text-destructive">
                      {errors[field.name]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="delivery-heading">
            <h2 id="delivery-heading" className="text-xl font-bold">
              2. Delivery date
            </h2>
            <p className="mt-2 flex items-start gap-2 bg-info-soft p-4 text-sm">
              <PackageCheck className="mt-0.5 size-5 shrink-0 text-primary" />
              <span>
                Your furniture is delivered <strong>pre-assembled and quality-checked</strong>,
                ready to use. Delivery is included in your monthly rent.
              </span>
            </p>
            <div
              role="radiogroup"
              aria-labelledby="delivery-heading"
              className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
            >
              {dates.map((d) => (
                <label
                  key={d.iso}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 border-2 p-4 text-sm",
                    deliveryDate === d.iso ? "border-primary bg-info-soft" : "border-border",
                  )}
                >
                  <input
                    type="radio"
                    name="deliveryDate"
                    className="size-4 accent-primary"
                    checked={deliveryDate === d.iso}
                    onChange={() => setDeliveryDate(d.iso)}
                  />
                  <span>
                    <span className="block font-bold">{d.label}</span>
                    <span className="block text-muted-foreground">Between 8:00 and 18:00</span>
                  </span>
                </label>
              ))}
            </div>
            {errors.date && <p className="mt-2 text-sm text-destructive">{errors.date}</p>}
          </section>

          <section aria-labelledby="agreement-heading">
            <h2 id="agreement-heading" className="text-xl font-bold">
              3. Rental agreement summary
            </h2>
            <dl className="mt-4 divide-y border-y text-sm">
              {agreement.map(([title, text]) => (
                <div key={title} className="grid gap-1 py-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
                  <dt className="font-bold">{title}</dt>
                  <dd className="text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
            <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-5 accent-primary"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <span>I have read and accept the simulated IKEA Cirkulär rental agreement.</span>
            </label>
            {errors.agreement && (
              <p className="mt-2 text-sm text-destructive">{errors.agreement}</p>
            )}
          </section>

          <section aria-labelledby="payment-heading">
            <h2 id="payment-heading" className="text-xl font-bold">
              4. Payment
            </h2>
            <div className="mt-4 flex items-start gap-3 border p-4 text-sm">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
              <p>
                <strong>Simulated payment only.</strong> This prototype does not take real
                payments and never asks for card or bank details. Confirming creates a demo order
                you can follow in My Cirkulär.
              </p>
            </div>
          </section>
        </div>

        <div>
          <div className="lg:sticky lg:top-4">
            <OrderSummary view={view} builder={builder}>
              <Button type="submit" variant="dark" size="lg" className="w-full">
                Confirm simulated payment
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                {formatEuro(t.payableToday)} today · no real money is charged
              </p>
            </OrderSummary>
          </div>
        </div>
      </form>
    </PageShell>
  );
}
