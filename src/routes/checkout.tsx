import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CreditCard, Landmark, Loader2, PackageCheck, ShieldCheck, Wallet } from "lucide-react";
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
      "Enter delivery details, review the rental agreement and confirm your IKEA Cirkulär order.",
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
type PaymentType = "card" | "paypal" | "sepa";

interface PaymentValues {
  cardHolder: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  paypalEmail: string;
  sepaHolder: string;
  sepaIban: string;
}

type PaymentErrorKey =
  | "cardHolder"
  | "cardNumber"
  | "cardExpiry"
  | "cardCvv"
  | "paypalEmail"
  | "sepaHolder"
  | "sepaIban";

function formatCardNumber(raw: string): string {
  return raw
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function formatIban(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 34)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function validatePayment(
  method: PaymentType,
  p: PaymentValues,
): Partial<Record<PaymentErrorKey, string>> {
  const errs: Partial<Record<PaymentErrorKey, string>> = {};
  if (method === "card") {
    if (!p.cardHolder.trim()) errs.cardHolder = "Enter the name on the card.";
    const digits = p.cardNumber.replace(/\s/g, "");
    if (!/^\d{16}$/.test(digits)) {
      errs.cardNumber = "Enter all 16 digits of your card number (e.g. 1234 5678 9012 3456).";
    }
    const expMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(p.cardExpiry.trim());
    if (!expMatch) {
      errs.cardExpiry = "Use MM/YY format (e.g. 08/28).";
    } else {
      const expMonth = Number(expMatch[1]);
      const expYear = 2000 + Number(expMatch[2]);
      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth() + 1;
      if (expYear < curYear || (expYear === curYear && expMonth < curMonth)) {
        errs.cardExpiry = "This card is expired — enter a future expiry date (e.g. 08/28).";
      }
    }
    if (!/^\d{3,4}$/.test(p.cardCvv.trim())) {
      errs.cardCvv = "Enter a 3 or 4 digit security code (e.g. 123).";
    }
  } else if (method === "paypal") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.paypalEmail.trim())) {
      errs.paypalEmail = "Enter a valid PayPal email format (e.g. name@example.com).";
    }
  } else if (method === "sepa") {
    if (!p.sepaHolder.trim()) errs.sepaHolder = "Enter the account holder name.";
    const iban = p.sepaIban.replace(/\s/g, "").toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) {
      errs.sepaIban = "Use IBAN format (e.g. FR76 1234 5678 9012 3456 7890 123).";
    }
  }
  return errs;
}

function validate(values: FormValues): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  for (const field of FIELDS) {
    if (!values[field.name].trim()) errors[field.name] = `Enter your ${field.label.toLowerCase()}.`;
  }
  if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address (e.g. name@example.com).";
  }
  if (values.postcode.trim() && !/^\d{5}$/.test(values.postcode.trim())) {
    errors.postcode = "Enter a 5-digit French postcode (e.g. 75001).";
  }
  if (values.phone.trim()) {
    const phoneDigits = values.phone.replace(/\D/g, "");
    if (!/^[+\d][\d\s.-]+$/.test(values.phone.trim()) || phoneDigits.length < 9 || phoneDigits.length > 15) {
      errors.phone = "Enter a valid phone number (9–15 digits, e.g. 06 12 34 56 78).";
    }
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
  const [errors, setErrors] = useState<
    Partial<Record<FieldName | PaymentErrorKey | "date" | "agreement", string>>
  >({});
  const [deliveryDate, setDeliveryDate] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentType>("card");
  const [payment, setPayment] = useState<PaymentValues>({
    cardHolder: "",
    cardNumber: "",
    cardExpiry: "",
    cardCvv: "",
    paypalEmail: "",
    sepaHolder: "",
    sepaIban: "",
  });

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
    const found: typeof errors = {
      ...validate(form),
      ...validatePayment(paymentMethod, payment),
    };
    if (!deliveryDate) found.date = "Choose a delivery date.";
    if (!accepted) found.agreement = "Accept the rental agreement to continue.";
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Please check the highlighted fields.");
      window.setTimeout(() => {
        const firstErr = document.querySelector<HTMLElement>(
          "[aria-invalid='true'], .border-destructive",
        );
        firstErr?.scrollIntoView({ behavior: "smooth", block: "center" });
        firstErr?.focus();
      }, 50);
      return;
    }
    const paymentSummary =
      paymentMethod === "card"
        ? `Card ending in ${payment.cardNumber.replace(/\s/g, "").slice(-4)}`
        : paymentMethod === "paypal"
          ? `PayPal (${payment.paypalEmail.trim()})`
          : `SEPA IBAN •••• ${payment.sepaIban.replace(/\s/g, "").slice(-4)}`;
    setSubmitting(true);
    window.setTimeout(() => {
      store.placeOrder({
        customerName: `${form.firstName.trim()} ${form.lastName.trim()}`,
        deliveryAddress: `${form.address.trim()}, ${form.postcode.trim()} ${form.city.trim()}`,
        deliveryDate,
        paymentMethod: paymentSummary,
      });
      toast.success("Payment confirmed! Preparing your IKEA Cirkulär order.");
      void navigate({ to: "/my-cirkular" });
    }, 1500);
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
          </section>

          <section aria-labelledby="payment-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="payment-heading" className="text-xl font-bold">
                4. Payment method
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (paymentMethod === "card") {
                    setPayment((p) => ({
                      ...p,
                      cardHolder: `${form.firstName || "Camille"} ${form.lastName || "Dupont"}`.trim(),
                      cardNumber: "4111 1111 1111 1234",
                      cardExpiry: "08/28",
                      cardCvv: "123",
                    }));
                  } else if (paymentMethod === "paypal") {
                    setPayment((p) => ({
                      ...p,
                      paypalEmail: form.email || "camille.dupont@example.com",
                    }));
                  } else {
                    setPayment((p) => ({
                      ...p,
                      sepaHolder: `${form.firstName || "Camille"} ${form.lastName || "Dupont"}`.trim(),
                      sepaIban: "FR76 1234 5678 9012 3456 7890 123",
                    }));
                  }
                }}
              >
                Fill sample test details
              </Button>
            </div>

            <div className="mt-4 flex items-start gap-3 bg-info-soft p-4 text-sm">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
              <p>
                <strong>IKEA Cirkulär checkout.</strong> Choose any payment option and enter details
                matching the format—nothing is verified or charged.
              </p>
            </div>

            <div className="mt-4 space-y-3" role="radiogroup" aria-labelledby="payment-heading">
              {/* Option 1: Credit / Debit Card */}
              <div
                className={cn(
                  "border-2 transition-colors",
                  paymentMethod === "card" ? "border-primary bg-background" : "border-border",
                )}
              >
                <label className="flex cursor-pointer items-center justify-between gap-3 p-4">
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      className="size-4 accent-primary"
                      checked={paymentMethod === "card"}
                      onChange={() => setPaymentMethod("card")}
                    />
                    <CreditCard className="size-5 text-primary" />
                    <span>
                      <span className="block font-bold">Credit or debit card</span>
                      <span className="block text-xs text-muted-foreground">
                        Visa · Mastercard · Carte Bancaire
                      </span>
                    </span>
                  </span>
                </label>
                {paymentMethod === "card" && (
                  <div className="grid gap-4 border-t bg-secondary/40 p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label htmlFor="cardHolder">Name on card</Label>
                      <Input
                        id="cardHolder"
                        value={payment.cardHolder}
                        onChange={(e) => setPayment({ ...payment, cardHolder: e.target.value })}
                        placeholder="Camille Dupont"
                        className={cn("mt-1.5 h-11 bg-background", errors.cardHolder && "border-destructive")}
                      />
                      {errors.cardHolder && (
                        <p className="mt-1 text-xs text-destructive">{errors.cardHolder}</p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="cardNumber">Card number (16 digits)</Label>
                      <Input
                        id="cardNumber"
                        inputMode="numeric"
                        value={payment.cardNumber}
                        onChange={(e) =>
                          setPayment({ ...payment, cardNumber: formatCardNumber(e.target.value) })
                        }
                        placeholder="1234 5678 9012 3456"
                        className={cn("mt-1.5 h-11 bg-background tabular-nums", errors.cardNumber && "border-destructive")}
                      />
                      {errors.cardNumber && (
                        <p className="mt-1 text-xs text-destructive">{errors.cardNumber}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="cardExpiry">Expiry date (MM/YY)</Label>
                      <Input
                        id="cardExpiry"
                        inputMode="numeric"
                        value={payment.cardExpiry}
                        onChange={(e) =>
                          setPayment({ ...payment, cardExpiry: formatExpiry(e.target.value) })
                        }
                        placeholder="08/28"
                        className={cn("mt-1.5 h-11 bg-background tabular-nums", errors.cardExpiry && "border-destructive")}
                      />
                      {errors.cardExpiry && (
                        <p className="mt-1 text-xs text-destructive">{errors.cardExpiry}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="cardCvv">Security code (CVV)</Label>
                      <Input
                        id="cardCvv"
                        inputMode="numeric"
                        maxLength={4}
                        value={payment.cardCvv}
                        onChange={(e) =>
                          setPayment({ ...payment, cardCvv: e.target.value.replace(/\D/g, "").slice(0, 4) })
                        }
                        placeholder="123"
                        className={cn("mt-1.5 h-11 bg-background tabular-nums", errors.cardCvv && "border-destructive")}
                      />
                      {errors.cardCvv && (
                        <p className="mt-1 text-xs text-destructive">{errors.cardCvv}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Option 2: PayPal */}
              <div
                className={cn(
                  "border-2 transition-colors",
                  paymentMethod === "paypal" ? "border-primary bg-background" : "border-border",
                )}
              >
                <label className="flex cursor-pointer items-center justify-between gap-3 p-4">
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      className="size-4 accent-primary"
                      checked={paymentMethod === "paypal"}
                      onChange={() => setPaymentMethod("paypal")}
                    />
                    <Wallet className="size-5 text-primary" />
                    <span>
                      <span className="block font-bold">PayPal</span>
                      <span className="block text-xs text-muted-foreground">
                        Fast online checkout with your PayPal email
                      </span>
                    </span>
                  </span>
                </label>
                {paymentMethod === "paypal" && (
                  <div className="border-t bg-secondary/40 p-4">
                    <Label htmlFor="paypalEmail">PayPal email</Label>
                    <Input
                      id="paypalEmail"
                      type="email"
                      value={payment.paypalEmail}
                      onChange={(e) => setPayment({ ...payment, paypalEmail: e.target.value })}
                      placeholder="name@example.com"
                      className={cn("mt-1.5 h-11 bg-background", errors.paypalEmail && "border-destructive")}
                    />
                    {errors.paypalEmail && (
                      <p className="mt-1 text-xs text-destructive">{errors.paypalEmail}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Option 3: SEPA Direct Debit */}
              <div
                className={cn(
                  "border-2 transition-colors",
                  paymentMethod === "sepa" ? "border-primary bg-background" : "border-border",
                )}
              >
                <label className="flex cursor-pointer items-center justify-between gap-3 p-4">
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      className="size-4 accent-primary"
                      checked={paymentMethod === "sepa"}
                      onChange={() => setPaymentMethod("sepa")}
                    />
                    <Landmark className="size-5 text-primary" />
                    <span>
                      <span className="block font-bold">SEPA Direct Debit</span>
                      <span className="block text-xs text-muted-foreground">
                        Direct bank mandate in € via IBAN
                      </span>
                    </span>
                  </span>
                </label>
                {paymentMethod === "sepa" && (
                  <div className="grid gap-4 border-t bg-secondary/40 p-4">
                    <div>
                      <Label htmlFor="sepaHolder">Account holder name</Label>
                      <Input
                        id="sepaHolder"
                        value={payment.sepaHolder}
                        onChange={(e) => setPayment({ ...payment, sepaHolder: e.target.value })}
                        placeholder="Camille Dupont"
                        className={cn("mt-1.5 h-11 bg-background", errors.sepaHolder && "border-destructive")}
                      />
                      {errors.sepaHolder && (
                        <p className="mt-1 text-xs text-destructive">{errors.sepaHolder}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="sepaIban">IBAN</Label>
                      <Input
                        id="sepaIban"
                        value={payment.sepaIban}
                        onChange={(e) =>
                          setPayment({ ...payment, sepaIban: formatIban(e.target.value) })
                        }
                        placeholder="FR76 1234 5678 9012 3456 7890 123"
                        className={cn("mt-1.5 h-11 bg-background tabular-nums", errors.sepaIban && "border-destructive")}
                      />
                      {errors.sepaIban && (
                        <p className="mt-1 text-xs text-destructive">{errors.sepaIban}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="border-t pt-6">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-5 accent-primary"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <span>I have read and accept the IKEA Cirkulär rental agreement.</span>
            </label>
            {errors.agreement && (
              <p className="mt-2 text-sm text-destructive">{errors.agreement}</p>
            )}
          </div>
        </div>

        <div>
          <div className="lg:sticky lg:top-4">
            <OrderSummary view={view} builder={builder}>
              <Button type="submit" variant="dark" size="lg" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Authorizing payment…
                  </>
                ) : (
                  "Confirm payment"
                )}
              </Button>
              <Button asChild variant="outline" className="mt-2 w-full">
                <Link to="/cart">← Back to cart</Link>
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
