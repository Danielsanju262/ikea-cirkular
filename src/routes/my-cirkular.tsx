import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarClock,
  Check,
  ClipboardCheck,
  Home,
  PartyPopper,
  Sparkles,
  Truck,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ReviewsDialog } from "@/components/cirkular/ReviewsDialog";
import {
  ConditionBadge,
  EmptyState,
  LoadingBlock,
  PageShell,
  Photo,
} from "@/components/cirkular/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { OWNERSHIP_INSTALMENTS, TIER_LABELS } from "@/data/pricing-config";
import { pageHead } from "@/lib/head";
import { formatEuro } from "@/lib/pricing";
import { addMonths, paidTowardsOwnership, rentalStatus } from "@/lib/rental";
import { cn } from "@/lib/utils";
import { useCirkular } from "@/store/cirkular-store";

const DELIVERY_STAGES = [
  {
    icon: ClipboardCheck,
    title: "Order received",
    detail: "Order confirmed and payment authorized.",
    liveNote: "Sending order details to your local IKEA Seconde Vie hub…",
  },
  {
    icon: Wrench,
    title: "Quality check & assembly",
    detail: "Cleaned, inspected & pre-assembled at IKEA Seconde Vie.",
    liveNote: "Technicians are inspecting joints, finishes & pre-assembling your pieces…",
  },
  {
    icon: Truck,
    title: "Out for delivery",
    detail: "On board IKEA Cirkulär Van #14 · Driver: Thomas L.",
    liveNote: "Your delivery van is on the way — 2 stops away from your address…",
  },
  {
    icon: Home,
    title: "Delivered",
    detail: "Arrived pre-assembled and ready to use!",
    liveNote: "Delivered to your home. Enjoy your furniture!",
  },
] as const;

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export const Route = createFileRoute("/my-cirkular")({
  head: () =>
    pageHead(
      "My Cirkulär",
      "Follow your IKEA Cirkulär rental: monthly rent, minimum commitment, instalments paid and progress towards owning your furniture.",
    ),
  component: MyCirkularPage,
});

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-secondary p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-xl font-bold">{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

function MyCirkularPage() {
  const store = useCirkular();
  const { rental } = store;
  const [showBuyBack, setShowBuyBack] = useState(false);
  const [timelapseRunning, setTimelapseRunning] = useState(false);
  const [stageTimes, setStageTimes] = useState<Partial<Record<number, string>>>({});
  const [secondsLeft, setSecondsLeft] = useState(270);

  const stage = rental?.deliveryStage ?? 3;

  // Auto-start live tracking when a brand-new order arrives at stage 0
  useEffect(() => {
    if (rental && rental.deliveryStage === 0) {
      setStageTimes({ 0: timeFmt.format(new Date()) });
      setSecondsLeft(270);
      setTimelapseRunning(true);
    }
  }, [rental?.orderNumber, rental?.deliveryStage]);

  // 1-second countdown timer while delivery is in progress
  useEffect(() => {
    if (!timelapseRunning || stage >= 3) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timelapseRunning, stage]);

  useEffect(() => {
    if (!timelapseRunning || !rental) return;
    if (stage >= 3) {
      setTimelapseRunning(false);
      setSecondsLeft(0);
      return;
    }
    const delay = stage === 0 ? 70_000 : stage === 1 ? 100_000 : 100_000;
    const timer = window.setTimeout(() => {
      const next = (stage + 1) as 0 | 1 | 2 | 3;
      setStageTimes((prev) => ({ ...prev, [next]: timeFmt.format(new Date()) }));
      store.setDeliveryStage(next);
      if (next === 3) {
        toast.success("Your IKEA Cirkulär order has been delivered!");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [timelapseRunning, stage, rental, store]);

  if (!store.hydrated) {
    return (
      <PageShell>
        <LoadingBlock />
      </PageShell>
    );
  }
  if (!rental) {
    return (
      <PageShell>
        <EmptyState
          title="My Cirkulär"
          text="You don't have an active rental yet. Build a package and check out to follow it here."
        >
          {store.builder.packageId && (
            <Button asChild variant="dark" size="lg">
              <Link to="/build">Continue your package →</Link>
            </Button>
          )}
          <Button asChild variant={store.builder.packageId ? "outline" : "dark"} size="lg">
            <Link to="/packages">Browse packages</Link>
          </Button>
        </EmptyState>
      </PageShell>
    );
  }

  const s = rentalStatus(rental);
  const returned = rental.status === "returned";
  const today = addMonths(rental.startDate, s.instalmentsCompleted - 1);
  const commitmentEnd = addMonths(rental.startDate, rental.commitment);
  const ownershipDate = addMonths(rental.startDate, OWNERSHIP_INSTALMENTS);
  const monthsToCommitment = Math.max(0, rental.commitment - s.instalmentsCompleted);

  const advance = () => {
    const next = s.instalmentsCompleted + 1;
    store.advanceMonth();
    if (next === OWNERSHIP_INSTALMENTS) {
      toast.success("Congratulations! Your furniture is now yours.");
    } else if (next === rental.commitment) {
      toast.success(
        `Minimum commitment complete. Your rent is now ${formatEuro(s.loyaltyMonthly)}/month.`,
      );
    } else {
      toast(`Month ${next} paid`, {
        description: `${formatEuro(next <= rental.commitment ? s.initialMonthly : s.loyaltyMonthly)} rental payment`,
      });
    }
  };

  const payments = Array.from({ length: s.instalmentsCompleted }, (_, i) => {
    const n = i + 1;
    const initial = n <= rental.commitment;
    return {
      n,
      date: addMonths(rental.startDate, i),
      amount: initial ? s.initialMonthly : s.loyaltyMonthly,
      kind: initial ? "Initial rent" : "Reduced rent",
    };
  }).reverse();

  return (
    <PageShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">My Cirkulär</h1>
          <p className="mt-2 text-muted-foreground">
            Hej {rental.customerName.split(" ")[0]}! Order {rental.orderNumber} · delivered to{" "}
            {rental.deliveryAddress}
            {rental.paymentMethod ? ` · Paid via ${rental.paymentMethod}` : ""}
          </p>
        </div>
        <span
          data-testid="rental-status"
          className="rounded-full bg-foreground px-4 py-1.5 text-sm font-bold text-background"
        >
          {returned ? "Returned" : s.owned ? "Owned" : "Active rental"}
        </span>
      </div>

      {!returned && (
        <section
          aria-label="Order delivery tracker"
          className="mt-6 border bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
                {stage < 3 ? (
                  <>
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                      <span className="relative inline-flex size-2 rounded-full bg-primary" />
                    </span>
                    Live order tracking
                  </>
                ) : (
                  "Order delivered"
                )}
              </p>
              <h2 className="mt-1 text-xl font-bold">
                {DELIVERY_STAGES[stage]?.title ?? "Delivered"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {DELIVERY_STAGES[stage]?.liveNote}
              </p>
            </div>
            {stage < 3 && (
              <div className="flex items-center gap-3.5 border bg-secondary/60 px-4 py-2.5">
                <div className="relative flex size-14 shrink-0 items-center justify-center">
                  <svg className="size-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                    <circle
                      cx="28"
                      cy="28"
                      r="23"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      className="text-border"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r="23"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 23}
                      strokeDashoffset={2 * Math.PI * 23 * (1 - secondsLeft / 270)}
                      className="text-primary transition-all duration-1000 ease-linear"
                    />
                  </svg>
                  <span className="absolute text-xs font-bold tabular-nums">
                    {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                    {String(secondsLeft % 60).padStart(2, "0")}
                  </span>
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold uppercase tracking-wide text-primary">
                    Live countdown
                  </p>
                  <p className="text-xs text-muted-foreground">Estimated delivery ~4.5 mins</p>
                </div>
              </div>
            )}
          </div>

          <Progress
            value={((stage + 1) / DELIVERY_STAGES.length) * 100}
            aria-label="Delivery progress"
            className="mt-4 h-2 bg-secondary"
          />

          <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DELIVERY_STAGES.map((step, i) => {
              const done = i < stage || (i === 3 && stage === 3);
              const current = i === stage && stage < 3;
              const Icon = step.icon;
              const stamp = stageTimes[i];
              return (
                <li
                  key={step.title}
                  className={cn(
                    "border p-4 transition-all duration-500",
                    current && "border-primary bg-info-soft shadow-xs",
                    done && !current && "border-success/50 bg-success-soft/50",
                    !done && !current && "border-border opacity-50",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full text-xs font-bold",
                        current && "animate-pulse bg-primary text-primary-foreground",
                        done && !current && "bg-success text-background",
                        !done && !current && "bg-secondary text-muted-foreground",
                      )}
                    >
                      {done && !current ? <Check className="size-4" /> : <Icon className="size-4" />}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-muted-foreground">
                      {stamp ?? `Step ${i + 1}`}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold">{step.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{step.detail}</p>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div className="mt-6 space-y-4" aria-live="polite">
        {returned && (
          <div className="border-l-4 border-primary bg-info-soft p-5">
            <h2 className="text-lg font-bold">Your furniture has been returned</h2>
            <p className="mt-1 text-sm">
              Thank you for renting with Cirkulär. Your {formatEuro(rental.deposit)} security
              deposit is refunded, and the furniture will be refurbished for its next home.
            </p>
            <Button
              asChild
              variant="dark"
              className="mt-4"
              onClick={() => store.clearRental()}
            >
              <Link to="/packages">Build another package</Link>
            </Button>
          </div>
        )}
        {!returned && s.owned && (
          <div className="border-l-4 border-success bg-success-soft p-5" data-testid="owned-banner">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <PartyPopper className="size-5" />
              Congratulations, the furniture is yours!
            </h2>
            <p className="mt-1 text-sm">
              You've completed all {OWNERSHIP_INSTALMENTS} monthly furniture payments. Rental
              payments have stopped and your {formatEuro(rental.deposit)} security deposit is
              refunded.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => setShowBuyBack((v) => !v)}>
                Explore IKEA's future buy-back service
              </Button>
              <Button asChild variant="dark">
                <Link to="/packages">Build another package</Link>
              </Button>
            </div>
            {showBuyBack && (
              <p className="mt-3 max-w-2xl bg-background p-4 text-sm">
                <strong>Coming soon: Cirkulär buy-back.</strong> When you no longer need a piece,
                IKEA will assess it, buy it back and give it another life with a new renter. In
                this concept the service is planned for a later phase.
              </p>
            )}
          </div>
        )}
        {!returned && !s.owned && s.commitmentComplete && (
          <div className="border-l-4 border-success bg-success-soft p-5" data-testid="loyalty-banner">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Sparkles className="size-5" />
              Thank you for completing your {rental.commitment}-month minimum commitment!
            </h2>
            <p className="mt-1 text-sm">
              Delivery costs are now fully paid, so your rent has dropped from{" "}
              {formatEuro(s.initialMonthly)} to{" "}
              <strong>{formatEuro(s.loyaltyMonthly)} a month</strong>. There is no new commitment:
              return your furniture whenever you like, or keep going and own it in{" "}
              <strong>{s.instalmentsRemaining} more instalments</strong> (around{" "}
              {dateFormat.format(ownershipDate)}).
            </p>
          </div>
        )}
        {!returned && !s.commitmentComplete && (
          <div className="border-l-4 border-primary bg-info-soft p-5">
            <h2 className="text-lg font-bold">Your rental is active</h2>
            <p className="mt-1 text-sm">
              {monthsToCommitment} more monthly payment{monthsToCommitment === 1 ? "" : "s"} until
              your minimum commitment is complete. Then your rent drops to{" "}
              {formatEuro(s.loyaltyMonthly)} a month and you can return your furniture.
            </p>
          </div>
        )}
      </div>

      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Active rental package"
          value={rental.packageName}
          hint={`${TIER_LABELS[rental.tier]} · ${rental.items.length} items`}
        />
        <Stat
          label="Current monthly rental"
          value={`${formatEuro(s.currentMonthly)}`}
          hint={
            s.owned || returned
              ? "No more rental payments"
              : s.commitmentComplete
                ? "Reduced rent, no fixed commitment"
                : "During your minimum commitment"
          }
        />
        <Stat
          label="Future reduced monthly rental"
          value={formatEuro(s.loyaltyMonthly)}
          hint={s.commitmentComplete ? "Applied since your commitment ended" : "After your commitment"}
        />
        <Stat
          label="Instalments completed"
          value={`${s.instalmentsCompleted} of ${OWNERSHIP_INSTALMENTS}`}
          hint={`${s.instalmentsRemaining} remaining until ownership`}
        />
        <Stat label="Rental start date" value={dateFormat.format(new Date(rental.startDate))} />
        <Stat
          label="Minimum commitment completion"
          value={dateFormat.format(commitmentEnd)}
          hint={`${rental.commitment}-month commitment`}
        />
        <Stat label="Ownership date if you continue" value={dateFormat.format(ownershipDate)} />
        <Stat label="Rent paid so far" value={formatEuro(s.totalPaid)} hint="Deposit not included" />
      </dl>

      <section className="mt-8 grid gap-6 border-2 border-primary p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-primary">Demo feature</p>
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <CalendarClock className="size-5" />
            Preview monthly progress
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Move the rental forward one month at a time and watch the rent, commitment and
            ownership progress change. Current date:{" "}
            <strong className="text-foreground" data-testid="sim-date">
              {dateFormat.format(today)}
            </strong>{" "}
            (month {s.instalmentsCompleted}).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={advance} disabled={s.owned || returned}>
            Advance one month
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="lg" variant="outline" disabled={!s.canReturn}>
                Return furniture
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Return your furniture?</AlertDialogTitle>
                <AlertDialogDescription>
                  Your rental ends, rent stops and your {formatEuro(rental.deposit)} deposit is
                  refunded. You've paid {s.instalmentsCompleted} of {OWNERSHIP_INSTALMENTS}{" "}
                  instalments, so you would not become the owner.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep renting</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    store.returnFurniture();
                    toast.success("Return booked. Your deposit is refunded.");
                  }}
                >
                  Confirm return
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        {!s.canReturn && !s.owned && !returned && (
          <p className="text-xs text-muted-foreground lg:col-span-2">
            Returns open once your {rental.commitment}-month minimum commitment is complete.
          </p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Your furniture</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Only the furniture value part of each payment counts towards ownership.
        </p>
        <ul className="mt-4 divide-y border-y">
          {rental.items.map((item, i) => {
            const paid = paidTowardsOwnership(item, s.instalmentsCompleted);
            const itemRent = s.owned || returned ? 0 : s.commitmentComplete ? item.loyaltyRent : item.initialRent;
            return (
              <li
                key={`${item.productId}-${i}`}
                className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[7rem_minmax(0,1fr)]"
              >
                <Photo image={item.image} alt={item.name} className="aspect-square w-full bg-secondary" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold">{item.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {item.productId} · second-hand value {formatEuro(item.secondHandValue)}
                      </p>
                    </div>
                    {s.owned && !returned ? (
                      <span className="rounded-sm bg-success px-2 py-0.5 text-xs font-bold text-background">
                        Owned
                      </span>
                    ) : (
                      <ConditionBadge condition={item.condition} />
                    )}
                  </div>
                  <div className="mt-3">
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                      <span className="font-bold">
                        {s.instalmentsCompleted} of {OWNERSHIP_INSTALMENTS} instalments ·{" "}
                        {formatEuro(paid)} of {formatEuro(item.secondHandValue)} paid off
                      </span>
                      <span className="text-muted-foreground">
                        {itemRent > 0 ? `${formatEuro(itemRent)}/month now` : "No rent due"}
                      </span>
                    </div>
                    <Progress
                      value={(s.instalmentsCompleted / OWNERSHIP_INSTALMENTS) * 100}
                      aria-label={`Ownership progress for ${item.name}`}
                      className="mt-2 h-2.5 bg-secondary"
                    />
                  </div>
                  <div className="mt-3">
                    <ReviewsDialog
                      productId={item.productId}
                      productName={item.name}
                      condition={item.condition}
                      defaultOpenWrite
                    >
                      <Button type="button" variant="outline" size="sm">
                        Write a review
                      </Button>
                    </ReviewsDialog>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {rental.addOns && rental.addOns.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">One-time add-ons purchased</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Bought at checkout with your 10% Cirkulär discount. These are yours from day one.
          </p>
          <ul className="mt-4 divide-y border-y">
            {rental.addOns.map((addOn) => (
              <li
                key={addOn.id}
                className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-4 py-4"
              >
                <Photo
                  image={addOn.image}
                  alt={addOn.name}
                  className="aspect-square w-full bg-secondary"
                />
                <div className="min-w-0">
                  <h3 className="font-bold">{addOn.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {addOn.quantity} × {formatEuro(addOn.unitPrice)}
                  </p>
                </div>
                <p className="font-bold tabular-nums">{formatEuro(addOn.lineTotal)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-right text-sm font-bold tabular-nums">
            Total add-ons paid: {formatEuro(rental.addOnsTotal ?? 0)}
          </p>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Payment history</h2>
        <div className="mt-4 max-h-80 overflow-auto border">
          <table className="w-full min-w-96 text-left text-sm">
            <thead className="sticky top-0 bg-secondary">
              <tr>
                <th className="p-3">Month</th>
                <th className="p-3">Date</th>
                <th className="p-3">Type</th>
                <th className="p-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.n}>
                  <td className="p-3 font-bold">{p.n}</td>
                  <td className="p-3">{dateFormat.format(p.date)}</td>
                  <td className="p-3">{p.kind}</td>
                  <td className="p-3 text-right tabular-nums">{formatEuro(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Plus a {formatEuro(rental.deposit)} refundable security deposit paid at checkout.
        </p>
      </section>

      <div className="mt-10 flex flex-wrap gap-3 border-t pt-6">
        {(returned || s.owned) && (
          <Button
            asChild
            variant="dark"
            size="lg"
            onClick={() => {
              if (returned) store.clearRental();
            }}
          >
            <Link to="/packages">Build another package</Link>
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost">Reset this demo rental</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset the demo rental?</AlertDialogTitle>
              <AlertDialogDescription>
                This clears the demo order and its progress so you can start again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => store.clearRental()}>Reset</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </PageShell>
  );
}
