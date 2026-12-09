import { ADDON_DISCOUNT_RATE } from "./pricing-config";

// New IKEA accessories sold once at checkout. They are not rented, do not count
// towards the package item limit and never change the monthly rent.

export interface AddOn {
  id: string;
  name: string;
  description: string;
  image: string;
  /** Regular price when new, in euros. */
  price: number;
  /** Whether the Cirkulär package discount applies. */
  discountEligible: boolean;
  /** Packages this accessory is recommended for; empty means every package. */
  recommendedFor: string[];
}

// Recommendations follow the suggested add-ons per package in the project report.
const A = (
  id: string,
  name: string,
  description: string,
  price: number,
  recommendedFor: string[],
): AddOn => ({ id, name, description, image: `addon-${id}`, price, discountEligible: true, recommendedFor });

export const ADD_ONS: AddOn[] = [
  A("pillow", "LAPPTÅTEL pillow, high", "Soft, fluffy pillow for side and back sleepers. 50×60 cm.", 7.99, ["elev", "sangkammare"]),
  A("pillowcases", "DVALA pillowcase, 2 pack", "Crisp pure cotton pillowcases. 50×60 cm.", 5.99, ["sangkammare"]),
  A("bedding", "DVALA duvet cover and pillowcase", "Cotton bedding set that gets softer with every wash. 150×200 cm.", 24.99, ["elev", "sangkammare"]),
  A("hangers", "BUMERANG hanger, 8 pack", "Solid wood hangers with a trouser bar.", 9.99, ["sangkammare"]),
  A("mugs", "FÄRGKLAR mug, 4 pack", "Stoneware mugs with a matt glaze. 37 cl.", 9.99, ["elev", "kok"]),
  A("glasses", "POKAL glass, 6 pack", "Tempered everyday glasses that stack to save space. 35 cl.", 5.99, ["kok", "matrum"]),
  A("laundry-bag", "FYLLEN laundry basket", "Collapsible laundry bag that stands on its own. 79 l.", 7.99, ["elev", "tvattrum", "barnrum"]),
  A("towel", "VÅGSJÖN bath towel, 2 pack", "Soft, absorbent cotton terry towels. 70×140 cm.", 13.98, ["tvattrum"]),
  A("throw", "VITMOSSA throw", "Light fleece throw for the sofa or the foot of the bed. 120×160 cm.", 3.99, ["vardagsrum", "barnrum"]),
  A("plant", "FEJKA artificial potted plant", "Lifelike greenery that needs no watering. 12 cm pot.", 6.99, ["vardagsrum", "hemmakontor"]),
  A("candle", "SINNLIG scented candle in glass", "Sweet vanilla scent, burns for about 25 hours.", 2.99, ["vardagsrum", "matrum"]),
];

export function addOnPrice(addOn: AddOn): number {
  const price = addOn.discountEligible ? addOn.price * (1 - ADDON_DISCOUNT_RATE) : addOn.price;
  return Math.round((price + Number.EPSILON) * 100) / 100;
}

export function getAddOn(id: string): AddOn | undefined {
  return ADD_ONS.find((a) => a.id === id);
}
