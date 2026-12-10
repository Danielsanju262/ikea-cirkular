import { OWNERSHIP_INSTALMENTS, type CommitmentMonths, type TierId } from "@/data/pricing-config";
import type { ConditionId } from "@/data/inventory";
import { roundCents } from "./pricing";

export interface RentalItem {
  productId: string;
  name: string;
  image: string;
  condition: ConditionId;
  secondHandValue: number;
  /** Monthly rent during the minimum commitment, in euros. */
  initialRent: number;
  /** Monthly rent after the minimum commitment, without the delivery recovery part. */
  loyaltyRent: number;
}

export interface PurchasedAddOn {
  id: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Rental {
  orderNumber: string;
  packageId: string;
  packageName: string;
  tier: TierId;
  commitment: CommitmentMonths;
  items: RentalItem[];
  addOns?: PurchasedAddOn[];
  addOnsTotal?: number;
  /** ISO date of delivery, when the rental starts. */
  startDate: string;
  /** Monthly payments made so far. The first is taken at checkout. */
  paymentsMade: number;
  status: "active" | "returned";
  deposit: number;
  customerName: string;
  deliveryAddress: string;
  paymentMethod?: string;
  deliveryStage?: 0 | 1 | 2 | 3;
}

export interface RentalStatus {
  instalmentsCompleted: number;
  instalmentsRemaining: number;
  commitmentComplete: boolean;
  /** True once all 24 monthly furniture payments are made. */
  owned: boolean;
  /** Returning is only possible after the commitment and before ownership. */
  canReturn: boolean;
  initialMonthly: number;
  loyaltyMonthly: number;
  /** What the next monthly payment will be: 0 once the furniture is owned or returned. */
  currentMonthly: number;
  totalPaid: number;
}

const sum = (values: number[]) => roundCents(values.reduce((a, b) => a + b, 0));

export function rentalStatus(rental: Rental): RentalStatus {
  const initialMonthly = sum(rental.items.map((i) => i.initialRent));
  const loyaltyMonthly = sum(rental.items.map((i) => i.loyaltyRent));
  const paid = Math.min(rental.paymentsMade, OWNERSHIP_INSTALMENTS);
  const owned = paid >= OWNERSHIP_INSTALMENTS;
  const commitmentComplete = paid >= rental.commitment;
  const active = rental.status === "active";
  const atInitial = Math.min(paid, rental.commitment);
  return {
    instalmentsCompleted: paid,
    instalmentsRemaining: OWNERSHIP_INSTALMENTS - paid,
    commitmentComplete,
    owned,
    canReturn: active && commitmentComplete && !owned,
    initialMonthly,
    loyaltyMonthly,
    currentMonthly: owned || !active ? 0 : commitmentComplete ? loyaltyMonthly : initialMonthly,
    totalPaid: roundCents(atInitial * initialMonthly + (paid - atInitial) * loyaltyMonthly),
  };
}

/** Moves the rental one monthly payment forward. Owned or returned rentals stay as they are. */
export function advanceOneMonth(rental: Rental): Rental {
  if (rental.status !== "active" || rental.paymentsMade >= OWNERSHIP_INSTALMENTS) return rental;
  return { ...rental, paymentsMade: rental.paymentsMade + 1 };
}

/** Amount of an item's second-hand value paid off so far. Only this part counts towards ownership. */
export function paidTowardsOwnership(item: RentalItem, paymentsMade: number): number {
  const paid = Math.min(paymentsMade, OWNERSHIP_INSTALMENTS);
  return roundCents((item.secondHandValue / OWNERSHIP_INSTALMENTS) * paid);
}

export function addMonths(isoDate: string, months: number): Date {
  const date = new Date(isoDate);
  date.setMonth(date.getMonth() + months);
  return date;
}
