import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { getProduct } from "@/data/inventory";
import { getPackage, type CategoryId } from "@/data/packages";
import type { CommitmentMonths, TierId } from "@/data/pricing-config";
import {
  fitSelections,
  isPackageComplete,
  priceSelections,
  selectionBlock,
  type Selection,
} from "@/lib/builder";
import { advanceOneMonth, type Rental } from "@/lib/rental";
import { builderTotals } from "@/lib/builder";
import { addOnLines } from "@/lib/order";
import type { ProductReview } from "@/data/reviews";

export interface BuilderState {
  packageId: string | null;
  tier: TierId;
  commitment: CommitmentMonths;
  selections: Selection[];
  /** Add-on id to quantity. */
  addOns: Record<string, number>;
  /** Selection the customer is currently swapping for another product. */
  replacingUid: string | null;
}

interface StoreState {
  builder: BuilderState;
  rental: Rental | null;
  favourites: string[];
  location: string;
  reviews: ProductReview[];
  helpfulIds: string[];
}

const EMPTY_BUILDER: BuilderState = {
  packageId: null,
  tier: "basic",
  commitment: 6,
  selections: [],
  addOns: {},
  replacingUid: null,
};

const DEFAULT_STATE: StoreState = {
  builder: EMPTY_BUILDER,
  rental: null,
  favourites: [],
  location: "Paris",
  reviews: [],
  helpfulIds: [],
};

const STORAGE_KEY = "ikea-cirkular-v1";

export interface OrderDetails {
  customerName: string;
  deliveryAddress: string;
  deliveryDate: string;
  paymentMethod: string;
}

interface StoreApi extends StoreState {
  /** False until the saved state has been read from this browser. */
  hydrated: boolean;
  configurePackage: (packageId: string, tier: TierId, commitment: CommitmentMonths) => void;
  setTier: (tier: TierId) => void;
  setCommitment: (commitment: CommitmentMonths) => void;
  selectProduct: (productId: string) => boolean;
  removeSelection: (uid: string) => void;
  startReplacing: (uid: string | null) => void;
  replaceSelection: (uid: string, productId: string) => void;
  setAddOn: (id: string, quantity: number) => void;
  placeOrder: (details: OrderDetails) => void;
  clearBuilder: () => void;
  setDeliveryStage: (stage: 0 | 1 | 2 | 3) => void;
  advanceMonth: () => void;
  returnFurniture: () => void;
  clearRental: () => void;
  toggleFavourite: (productId: string) => void;
  setLocation: (location: string) => void;
  addReview: (review: Omit<ProductReview, "id" | "createdAt" | "helpfulCount">) => void;
  toggleHelpful: (reviewId: string) => void;
}

const StoreContext = createContext<StoreApi | null>(null);

const newUid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function CirkularStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoreState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<StoreState>;
        setState({
          ...DEFAULT_STATE,
          ...saved,
          builder: { ...EMPTY_BUILDER, ...saved.builder, replacingUid: null },
        });
      }
    } catch {
      // Unreadable saved state: start fresh.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the session still works, it just is not saved.
    }
  }, [state, hydrated]);

  const updateBuilder = useCallback((fn: (builder: BuilderState) => BuilderState) => {
    setState((s) => ({ ...s, builder: fn(s.builder) }));
  }, []);

  const configurePackage = useCallback<StoreApi["configurePackage"]>(
    (packageId, tier, commitment) => {
      const pkg = getPackage(packageId);
      if (!pkg) return;
      updateBuilder((b) => ({
        ...b,
        packageId,
        tier,
        commitment,
        replacingUid: null,
        // Another package starts empty; the same package keeps what still fits the tier.
        selections: b.packageId === packageId ? fitSelections(pkg, tier, b.selections) : [],
        addOns: b.packageId === packageId ? b.addOns : {},
      }));
    },
    [updateBuilder],
  );

  const setTier = useCallback<StoreApi["setTier"]>(
    (tier) => {
      updateBuilder((b) => {
        const pkg = b.packageId ? getPackage(b.packageId) : undefined;
        if (!pkg) return b;
        return { ...b, tier, replacingUid: null, selections: fitSelections(pkg, tier, b.selections) };
      });
    },
    [updateBuilder],
  );

  const setCommitment = useCallback<StoreApi["setCommitment"]>(
    (commitment) => updateBuilder((b) => ({ ...b, commitment })),
    [updateBuilder],
  );

  const selectProduct = useCallback<StoreApi["selectProduct"]>(
    (productId) => {
      const product = getProduct(productId);
      const pkg = state.builder.packageId ? getPackage(state.builder.packageId) : undefined;
      if (!product || !pkg) return false;
      if (selectionBlock(pkg, state.builder.tier, state.builder.selections, product)) return false;
      const category: CategoryId = product.category;
      updateBuilder((b) => ({
        ...b,
        selections: [...b.selections, { uid: newUid(), category, productId }],
      }));
      return true;
    },
    [state.builder, updateBuilder],
  );

  const removeSelection = useCallback<StoreApi["removeSelection"]>(
    (uid) =>
      updateBuilder((b) => ({
        ...b,
        replacingUid: b.replacingUid === uid ? null : b.replacingUid,
        selections: b.selections.filter((s) => s.uid !== uid),
      })),
    [updateBuilder],
  );

  const startReplacing = useCallback<StoreApi["startReplacing"]>(
    (uid) => updateBuilder((b) => ({ ...b, replacingUid: uid })),
    [updateBuilder],
  );

  const replaceSelection = useCallback<StoreApi["replaceSelection"]>(
    (uid, productId) =>
      updateBuilder((b) => {
        const product = getProduct(productId);
        const current = b.selections.find((s) => s.uid === uid);
        if (!product || !current || product.category !== current.category) return b;
        const others = b.selections.filter((s) => s.uid !== uid);
        const used = others.filter((s) => s.productId === productId).length;
        if (used >= product.availableQuantity) return b;
        return {
          ...b,
          replacingUid: null,
          selections: b.selections.map((s) => (s.uid === uid ? { ...s, productId } : s)),
        };
      }),
    [updateBuilder],
  );

  const setAddOn = useCallback<StoreApi["setAddOn"]>(
    (id, quantity) =>
      updateBuilder((b) => {
        const addOns = { ...b.addOns };
        if (quantity <= 0) delete addOns[id];
        else addOns[id] = Math.min(quantity, 10);
        return { ...b, addOns };
      }),
    [updateBuilder],
  );

  const placeOrder = useCallback<StoreApi["placeOrder"]>((details) => {
    setState((s) => {
      const b = s.builder;
      const pkg = b.packageId ? getPackage(b.packageId) : undefined;
      if (!pkg || !isPackageComplete(pkg, b.tier, b.selections)) return s;
      const priced = priceSelections(pkg, b.tier, b.commitment, b.selections);
      const addOnItems = addOnLines(b.addOns);
      const addOnsTotal = addOnItems.reduce((sum, l) => sum + l.lineTotal, 0);
      const totals = builderTotals(pkg, b.tier, b.commitment, b.selections, addOnsTotal);
      const rental: Rental = {
        orderNumber: `CK-${Date.now().toString().slice(-8)}`,
        packageId: pkg.id,
        packageName: pkg.name,
        tier: b.tier,
        commitment: b.commitment,
        items: priced.map((p) => ({
          productId: p.product.id,
          name: p.product.name,
          image: p.product.image,
          condition: p.product.condition,
          secondHandValue: p.product.secondHandValue,
          initialRent: p.initial,
          loyaltyRent: p.loyalty,
        })),
        addOns: addOnItems.map((l) => ({
          id: l.addOn.id,
          name: l.addOn.name,
          image: l.addOn.image,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          lineTotal: l.lineTotal,
        })),
        addOnsTotal,
        startDate: details.deliveryDate,
        paymentsMade: 1,
        status: "active",
        deposit: totals.deposit,
        customerName: details.customerName,
        deliveryAddress: details.deliveryAddress,
        paymentMethod: details.paymentMethod,
        deliveryStage: 0,
      };
      return { ...s, rental, builder: EMPTY_BUILDER };
    });
  }, []);

  const clearBuilder = useCallback(
    () => setState((s) => ({ ...s, builder: EMPTY_BUILDER })),
    [],
  );

  const setDeliveryStage = useCallback<StoreApi["setDeliveryStage"]>(
    (stage) => setState((s) => (s.rental ? { ...s, rental: { ...s.rental, deliveryStage: stage } } : s)),
    [],
  );

  const advanceMonth = useCallback(
    () => setState((s) => (s.rental ? { ...s, rental: advanceOneMonth(s.rental) } : s)),
    [],
  );

  const returnFurniture = useCallback(
    () => setState((s) => (s.rental ? { ...s, rental: { ...s.rental, status: "returned" } } : s)),
    [],
  );

  const clearRental = useCallback(() => setState((s) => ({ ...s, rental: null })), []);

  const toggleFavourite = useCallback<StoreApi["toggleFavourite"]>(
    (productId) =>
      setState((s) => ({
        ...s,
        favourites: s.favourites.includes(productId)
          ? s.favourites.filter((id) => id !== productId)
          : [...s.favourites, productId],
      })),
    [],
  );

  const setLocation = useCallback<StoreApi["setLocation"]>(
    (location) => setState((s) => ({ ...s, location })),
    [],
  );

  const addReview = useCallback<StoreApi["addReview"]>((input) => {
    const review: ProductReview = {
      ...input,
      id: `user-${newUid()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      helpfulCount: 0,
    };
    setState((s) => ({ ...s, reviews: [review, ...(s.reviews ?? [])] }));
  }, []);

  const toggleHelpful = useCallback<StoreApi["toggleHelpful"]>((reviewId) => {
    setState((s) => {
      const current = s.helpfulIds ?? [];
      const helpfulIds = current.includes(reviewId)
        ? current.filter((id) => id !== reviewId)
        : [...current, reviewId];
      return { ...s, helpfulIds };
    });
  }, []);

  const api = useMemo<StoreApi>(
    () => ({
      ...state,
      hydrated,
      configurePackage,
      setTier,
      setCommitment,
      selectProduct,
      removeSelection,
      startReplacing,
      replaceSelection,
      setAddOn,
      placeOrder,
      clearBuilder,
      setDeliveryStage,
      advanceMonth,
      returnFurniture,
      clearRental,
      toggleFavourite,
      setLocation,
      addReview,
      toggleHelpful,
    }),
    [
      state,
      hydrated,
      configurePackage,
      setTier,
      setCommitment,
      selectProduct,
      removeSelection,
      startReplacing,
      replaceSelection,
      setAddOn,
      placeOrder,
      clearBuilder,
      setDeliveryStage,
      advanceMonth,
      returnFurniture,
      clearRental,
      toggleFavourite,
      setLocation,
      addReview,
      toggleHelpful,
    ],
  );

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useCirkular(): StoreApi {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useCirkular must be used inside CirkularStoreProvider");
  return store;
}
