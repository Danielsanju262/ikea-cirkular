import type { TierId } from "./pricing-config";

// Furniture categories a package slot can ask for. Inventory items belong to exactly one.
export const CATEGORIES = {
  "bed-frame": "Bed frame",
  desk: "Desk",
  chair: "Non-upholstered chair",
  "bedside-table": "Bedside table",
  "chest-of-drawers": "Chest of drawers",
  bookcase: "Bookcase",
  "dining-table": "Dining table",
  "drying-rack": "Drying rack",
  lamp: "Floor or table lamp",
  wardrobe: "Freestanding wardrobe",
  "storage-boxes": "Storage boxes",
  "shoe-rack": "Shoe rack",
  "dressing-table": "Dressing table",
  mirror: "Freestanding mirror",
  "clothes-rack": "Clothes rack",
  sofa: "Sofa",
  "coffee-table": "Coffee table",
  "tv-bench": "TV and media unit",
  "side-table": "Side table",
  armchair: "Armchair",
  "storage-cabinet": "Freestanding cabinet",
  "kitchen-organiser": "Kitchen organiser",
  "kitchen-island": "Freestanding kitchen island",
  trolley: "Kitchen trolley",
  "kitchen-base-cabinet": "Kitchen base cabinet",
  sideboard: "Sideboard",
  "table-decor": "Table decor",
  "wall-decor": "Wall decor",
  "drawer-unit": "Drawer unit",
  "towel-holder": "Towel holder",
  "step-stool": "Step stool",
  "office-chair": "Office chair",
} as const;

export type CategoryId = keyof typeof CATEGORIES;

export interface TierSlot {
  category: CategoryId;
  quantity: number;
}

export interface PackageDefinition {
  id: string;
  /** Swedish package name, kept untranslated. */
  name: string;
  englishName: string;
  description: string;
  image: string;
  /** Slots per tier. Each tier lists its full contents, not only what it adds. */
  tiers: Record<TierId, TierSlot[]>;
}

type SlotMap = Partial<Record<CategoryId, number>>;

const slots = (map: SlotMap): TierSlot[] =>
  (Object.entries(map) as [CategoryId, number][]).map(([category, quantity]) => ({
    category,
    quantity,
  }));

/** Builds the three tiers from "what Basic holds" plus what each upgrade adds. */
function tiers(basic: SlotMap, comfortAdds: SlotMap, completeAdds: SlotMap) {
  const merge = (a: SlotMap, b: SlotMap): SlotMap => {
    const out: SlotMap = { ...a };
    for (const [k, v] of Object.entries(b) as [CategoryId, number][]) {
      out[k] = (out[k] ?? 0) + v;
    }
    return out;
  };
  const comfort = merge(basic, comfortAdds);
  const complete = merge(comfort, completeAdds);
  return { basic: slots(basic), comfort: slots(comfort), complete: slots(complete) };
}

export const PACKAGES: PackageDefinition[] = [
  {
    id: "elev",
    name: "IKEA Elev",
    englishName: "Student Essentials",
    description: "Everything a student room needs to sleep, study and store, sized for small spaces.",
    image: "room-elev",
    // Exact configuration from the brief.
    tiers: tiers(
      { "bed-frame": 1, desk: 1, chair: 1, "bedside-table": 1 },
      { "chest-of-drawers": 1, bookcase: 1 },
      { "dining-table": 1, chair: 1, "drying-rack": 1, lamp: 1 },
    ),
  },
  // The seven packages below follow the furniture lists in the project report
  // (IKEA Cirkulär product tables), with the tier totals from the brief.
  {
    id: "sangkammare",
    name: "IKEA Sängkammare",
    englishName: "Bedroom",
    description: "A restful bedroom with a bed, generous clothes storage and soft lighting.",
    image: "room-bedroom",
    tiers: tiers(
      { "bed-frame": 1, "bedside-table": 1, "chest-of-drawers": 1, "storage-boxes": 1 },
      { "bedside-table": 1, "storage-boxes": 1, wardrobe: 1, "shoe-rack": 1 },
      {
        "dressing-table": 1,
        mirror: 1,
        "clothes-rack": 1,
        lamp: 1,
        bookcase: 1,
        desk: 1,
        chair: 1,
      },
    ),
  },
  {
    id: "vardagsrum",
    name: "IKEA Vardagsrum",
    englishName: "Living Room",
    description: "A sofa to sink into, a place for the TV and room for books and guests.",
    image: "room-living",
    tiers: tiers(
      { sofa: 1, "coffee-table": 1, "tv-bench": 1 },
      { bookcase: 1, "side-table": 1, armchair: 1 },
      { "side-table": 1, armchair: 1, "storage-cabinet": 1, lamp: 1 },
    ),
  },
  {
    id: "kok",
    name: "IKEA Kök",
    englishName: "Kitchen",
    description: "Freestanding worktop, storage and organisers that make a bare kitchen ready to cook in.",
    image: "room-kitchen",
    tiers: tiers(
      { "kitchen-organiser": 1, "kitchen-island": 1, trolley: 1 },
      { "kitchen-organiser": 1, "kitchen-base-cabinet": 1 },
      { "kitchen-organiser": 1, trolley: 1 },
    ),
  },
  {
    id: "matrum",
    name: "IKEA Matrum",
    englishName: "Dining Room",
    description: "A table to gather around, from dinner for two to a full table of six.",
    image: "room-dining",
    tiers: tiers(
      { "dining-table": 1, chair: 2 },
      { chair: 2, sideboard: 1 },
      { chair: 2, "storage-cabinet": 1, "table-decor": 1, "wall-decor": 1 },
    ),
  },
  {
    id: "tvattrum",
    name: "IKEA Tvättrum",
    englishName: "Bathroom",
    description: "Freestanding bathroom storage and laundry helpers, no drilling into rental walls.",
    image: "room-bathroom",
    tiers: tiers(
      { "storage-cabinet": 1, "drawer-unit": 1 },
      { "storage-boxes": 1, "towel-holder": 1 },
      { "storage-boxes": 1, "drying-rack": 1, mirror: 1, "step-stool": 1 },
    ),
  },
  {
    id: "hemmakontor",
    name: "IKEA Hemmakontor",
    englishName: "Home Office",
    description: "A proper desk and chair for working from home, with storage that keeps it tidy.",
    image: "room-office",
    tiers: tiers(
      { desk: 1, "office-chair": 1 },
      { "drawer-unit": 1, bookcase: 1 },
      { "storage-cabinet": 1, "side-table": 1, lamp: 1 },
    ),
  },
  {
    id: "barnrum",
    name: "IKEA Barnrum",
    englishName: "Kids' Room",
    description: "A desk, a chair and plenty of storage for homework, books and toys.",
    image: "room-kids",
    tiers: tiers(
      { desk: 1, chair: 1, bookcase: 1 },
      { "chest-of-drawers": 1, "storage-cabinet": 1 },
      { "side-table": 1, lamp: 1 },
    ),
  },
];

export function getPackage(id: string): PackageDefinition | undefined {
  return PACKAGES.find((p) => p.id === id);
}

/** Total number of rental items a tier holds: the package item limit used in pricing. */
export function tierItemLimit(pkg: PackageDefinition, tier: TierId): number {
  return pkg.tiers[tier].reduce((sum, slot) => sum + slot.quantity, 0);
}

export function categoryLabel(category: CategoryId, quantity = 1): string {
  const label = CATEGORIES[category];
  if (quantity === 1) return label;
  const plural: Partial<Record<CategoryId, string>> = {
    "chest-of-drawers": "Chests of drawers",
    lamp: "Floor or table lamps",
    "storage-boxes": "Storage box sets",
    "table-decor": "Table decor pieces",
    "wall-decor": "Wall decor pieces",
  };
  return plural[category] ?? `${label}s`;
}
