import { PACKAGES, type CategoryId } from "./packages";
import { TIER_ORDER } from "./pricing-config";

// Simulated second-hand stock, conceptually sourced from IKEA Seconde Vie.
// All prices and quantities are illustrative demo data, not live IKEA inventory.

export type ConditionId = "comme-neuf" | "tres-bon-etat" | "bon-etat";

export const CONDITIONS: Record<ConditionId, { french: string; english: string }> = {
  "comme-neuf": { french: "Comme neuf", english: "Like new" },
  "tres-bon-etat": { french: "Très bon état", english: "Very good condition" },
  "bon-etat": { french: "Bon état", english: "Good condition" },
};

export const COLOURS = ["White", "Black", "Wood", "Grey", "Beige", "Blue", "Green"] as const;
export type Colour = (typeof COLOURS)[number];

export interface Product {
  /** Unique inventory ID. */
  id: string;
  name: string;
  category: CategoryId;
  /** Key into the image map. */
  image: string;
  description: string;
  dimensions: string;
  colour: Colour;
  /** Original retail price when new, in euros. */
  newPrice: number;
  /** Assessed second-hand value in euros. Already reflects condition. */
  secondHandValue: number;
  condition: ConditionId;
  availableQuantity: number;
  /** Packages whose tiers have a slot for this product's category. */
  compatiblePackages: string[];
}

const N: ConditionId = "comme-neuf";
const V: ConditionId = "tres-bon-etat";
const G: ConditionId = "bon-etat";

// name, description, dimensions, colour, new price, second-hand value, condition, stock
type Row = [string, string, string, Colour, number, number, ConditionId, number];

const STOCK: Record<CategoryId, Row[]> = {
  "bed-frame": [
    ["MALM bed frame, 90x200", "High bed frame with a clean veneered finish and adjustable bed sides.", "97×209×100 cm", "White", 139, 96, N, 3],
    ["NEIDEN bed frame, 90x200", "Untreated solid pine frame, light and easy to move between homes.", "95×205×65 cm", "Wood", 59.99, 34, G, 2],
    ["HEMNES bed frame, 140x200", "Solid wood frame with a traditional look and a sturdy headboard.", "154×211×112 cm", "Black", 229, 135, V, 1],
    ["SLATTUM upholstered bed frame, 140x200", "Soft upholstered frame with a padded headboard to lean against.", "144×206×85 cm", "Grey", 149, 89, V, 0],
  ],
  desk: [
    ["MICKE desk", "Compact desk with a drawer and a cable outlet at the back.", "73×50×75 cm", "White", 79.99, 52, N, 4],
    ["LAGKAPTEN / ADILS desk", "Lightweight table top on four legs, a simple place to study.", "120×60×73 cm", "Black", 44.99, 24, G, 2],
    ["MALM desk with pull-out panel", "Oak veneer desk with an extra pull-out work surface.", "151×65×73 cm", "Wood", 149, 88, V, 1],
  ],
  chair: [
    ["STEFAN chair", "Solid wood chair that is hardwearing and easy to wipe clean.", "42×49×90 cm", "Black", 49.99, 32.99, N, 5],
    ["ADDE chair", "Stackable everyday chair that saves space when not in use.", "39×47×77 cm", "White", 15, 8.5, G, 6],
    ["LISABO chair", "Ash veneer chair with a gently curved, comfortable backrest.", "45×52×78 cm", "Wood", 89, 54, V, 2],
    ["TEODORES chair", "Sturdy stackable chair for indoor everyday use.", "46×54×80 cm", "Green", 35, 21, V, 0],
  ],
  "bedside-table": [
    ["KULLEN chest of 2 drawers", "Small two-drawer chest that fits beside most beds.", "35×40×49 cm", "White", 39.99, 24, V, 3],
    ["HEMNES bedside table", "Solid wood bedside table with a drawer and an open shelf.", "46×35×70 cm", "Black", 69.99, 45, N, 2],
    ["TARVA bedside table", "Untreated pine bedside table with one smooth-running drawer.", "48×39×62 cm", "Wood", 49.99, 27, G, 2],
  ],
  "chest-of-drawers": [
    ["MALM chest of 4 drawers", "Clean-lined chest with smooth-running drawers and pull-out stops.", "80×48×100 cm", "White", 99.99, 64, V, 3],
    ["KULLEN chest of 5 drawers", "Tall, narrow chest that gives plenty of storage on a small footprint.", "70×40×112 cm", "Black", 89.99, 49, G, 2],
    ["HEMNES chest of 3 drawers", "Solid wood chest with a brushed finish and generous drawers.", "108×50×96 cm", "Grey", 179, 118, N, 1],
  ],
  bookcase: [
    ["BILLY bookcase", "The classic bookcase with adjustable shelves for books of every size.", "80×28×202 cm", "White", 69.99, 44, V, 5],
    ["KALLAX shelving unit", "Open cube shelving that works standing or lying down.", "77×39×147 cm", "Black", 79.99, 46, G, 3],
    ["BILLY bookcase, oak effect", "Adjustable shelves in a warm oak effect finish.", "80×28×202 cm", "Wood", 89.99, 62, N, 2],
  ],
  "dining-table": [
    ["MELLTORP table", "Easy-care melamine top on a steel frame, seats four.", "125×75×74 cm", "White", 79.99, 48, V, 2],
    ["LISABO table", "Ash veneer table with solid birch legs and a warm, light look.", "140×78×74 cm", "Wood", 199, 128, N, 1],
    ["SANDSBERG table", "Slim table for two to four that suits small kitchens.", "110×67×75 cm", "Black", 59.99, 33, G, 3],
  ],
  "drying-rack": [
    ["MULIG drying rack, indoor/outdoor", "Winged rack with room for a full load, folds flat for storage.", "173×57×103 cm", "White", 24.99, 14, V, 4],
    ["JÄLL drying rack", "Light, compact rack for small loads and small homes.", "75×40×95 cm", "White", 9.99, 5.5, G, 6],
    ["FROST drying rack, indoor/outdoor", "Sturdy steel rack with two height levels for longer garments.", "164×58×100 cm", "Grey", 29.99, 19, N, 2],
  ],
  lamp: [
    ["HEKTAR floor lamp", "Adjustable floor lamp with an oversized shade for directed light.", "Height 181 cm", "Grey", 69.99, 42, V, 3],
    ["NOT floor uplighter", "Simple uplighter that spreads soft general light.", "Height 175 cm", "White", 12.99, 7, G, 5],
    ["ÅRSTID table lamp", "Table lamp with a fabric shade and a soft, decorative glow.", "Height 55 cm", "White", 24.99, 16, N, 4],
    ["LERSTA floor/reading lamp", "Reading lamp with an adjustable arm and head.", "Height 131 cm", "Grey", 19.99, 11, V, 0],
  ],
  wardrobe: [
    ["PAX wardrobe with 2 doors", "Roomy wardrobe frame with a clothes rail and adjustable shelves.", "100×60×201 cm", "White", 295, 188, V, 2],
    ["KLEPPSTAD wardrobe with 2 doors", "Basic wardrobe with a rail and a top shelf.", "79×55×176 cm", "White", 99.99, 58, G, 3],
    ["HAUGA wardrobe with sliding doors", "Space-saving sliding doors and a calm, traditional look.", "118×55×199 cm", "Grey", 299, 205, N, 1],
    ["BRIMNES wardrobe with 2 doors", "Wardrobe with adjustable hinges and room for shelves and a rail.", "78×50×190 cm", "Black", 179, 104, V, 1],
  ],
  armchair: [
    ["POÄNG armchair", "Bent birch frame that gives gentle, springy comfort.", "68×82×100 cm", "Beige", 99, 58, V, 4],
    ["STRANDMON wing chair", "High-backed wing chair that supports your neck and head.", "82×96×101 cm", "Grey", 279, 182, N, 1],
    ["EKERÖ armchair", "Compact armchair with a loose back cushion.", "70×73×75 cm", "Blue", 179, 96, G, 2],
  ],
  "clothes-rack": [
    ["MULIG clothes rack", "Simple steel rack for clothes that need airing or have no wardrobe yet.", "99×46×151 cm", "White", 14.99, 8, G, 5],
    ["RIGGA clothes rack", "Height-adjustable rack with a shelf for shoes at the bottom.", "111×51×126–175 cm", "White", 19.99, 12.5, V, 4],
    ["TURBO clothes rack, indoor/outdoor", "Sturdy rack that stands steady even with heavy coats.", "117×59×148 cm", "Black", 34.99, 23, N, 2],
  ],
  "dressing-table": [
    ["MALM dressing table", "Slim dressing table with a wide drawer and a glass top.", "120×41×77 cm", "White", 129, 79, V, 2],
    ["HEMNES dressing table with mirror", "Solid wood dressing table with a fixed mirror and two drawers.", "100×50×159 cm", "White", 249, 168, N, 1],
    ["SYVDE dressing table", "Compact table with open compartments and a drawer.", "100×48×90 cm", "White", 149, 82, G, 1],
  ],
  sofa: [
    ["KLIPPAN 2-seat sofa", "Compact two-seater with a removable, machine-washable cover.", "180×88×66 cm", "Grey", 249, 148, V, 3],
    ["EKTORP 3-seat sofa", "Deep, classic sofa with soft cushions and a washable cover.", "218×88×88 cm", "Beige", 499, 318, N, 1],
    ["FRIHETEN corner sofa-bed", "Corner sofa that turns into a bed and hides storage under the chaise.", "230×151×66 cm", "Grey", 599, 338, G, 1],
    ["LANDSKRONA 3-seat sofa", "Firm seat cushions and high armrests on slim metal legs.", "204×89×78 cm", "Green", 649, 402, V, 0],
  ],
  "coffee-table": [
    ["LACK coffee table", "Light table with a shelf underneath for magazines and remotes.", "90×55×45 cm", "White", 29.99, 16, G, 5],
    ["LISTERBY coffee table", "Oak veneer table with rounded corners and a lower shelf.", "140×60×45 cm", "Wood", 149, 96, N, 2],
    ["VITTSJÖ coffee table", "Tempered glass on a slim metal frame, airy in small rooms.", "Ø 75 cm", "Black", 59.99, 36, V, 2],
  ],
  "tv-bench": [
    ["LACK TV bench", "Low bench with an open shelf for a set-top box or console.", "120×35×36 cm", "Black", 24.99, 13.5, G, 4],
    ["BESTÅ TV bench", "Long bench with doors that hide cables and clutter.", "180×42×38 cm", "White", 150, 94, V, 2],
    ["HEMNES TV bench", "Solid wood bench with drawers and open compartments.", "148×47×57 cm", "Wood", 199, 132, N, 1],
  ],
  "side-table": [
    ["LACK side table", "The light, easy-to-move table that fits anywhere.", "55×55×45 cm", "White", 9.99, 5, G, 8],
    ["GLADOM tray table", "Steel table with a removable tray top for serving.", "Ø 45×53 cm", "Green", 24.99, 15, V, 4],
    ["KVISTBRO storage table", "Wire basket base with a lift-off top for blankets and magazines.", "Ø 44×42 cm", "White", 29.99, 20, N, 3],
  ],
  "storage-cabinet": [
    ["IVAR cabinet", "Untreated solid pine cabinet that can be oiled, waxed or painted.", "80×30×83 cm", "Wood", 99, 62, V, 3],
    ["EKET cabinet with 2 doors", "Low cabinet that stands on the floor or hangs on the wall.", "70×35×70 cm", "White", 60, 36, G, 4],
    ["HAVSTA cabinet", "Solid pine cabinet with a brushed finish and adjustable shelves.", "81×35×123 cm", "Grey", 199, 134, N, 1],
    ["BESTÅ storage combination with doors", "Deep cabinet with soft-closing doors.", "120×42×65 cm", "Black", 170, 92, G, 0],
  ],
  trolley: [
    ["RÅSKOG trolley", "Sturdy steel trolley on castors with three deep shelves.", "35×45×78 cm", "Black", 34.99, 21, V, 5],
    ["BEKVÄM kitchen trolley", "Solid birch trolley that adds worktop and storage.", "58×50×85 cm", "Wood", 69.99, 43, V, 2],
    ["FÖRHÖJA kitchen trolley", "Birch trolley with two drawers and removable trays.", "100×43×90 cm", "Wood", 129, 84, N, 1],
    ["NISSAFORS trolley", "Light, narrow trolley that slips into tight spaces.", "50.5×30×83 cm", "White", 19.99, 11, G, 4],
  ],
  "office-chair": [
    ["MILLBERGET swivel chair", "Height-adjustable swivel chair with a padded seat and back.", "70×70×117–128 cm", "Black", 79.99, 49, V, 3],
    ["MARKUS office chair", "High mesh back with lumbar support for long working days.", "62×60×129–140 cm", "Grey", 199, 136, N, 2],
    ["FLINTAN office chair", "Rocking mechanism and adjustable seat height.", "74×69×102–114 cm", "Beige", 79.99, 42, G, 2],
    ["RENBERGET swivel chair", "Simple padded swivel chair with adjustable tilt.", "59×65×95–108 cm", "Black", 49.99, 28, G, 0],
  ],
  "drawer-unit": [
    ["ALEX drawer unit", "Five drawers with pull-out stops, fits under most desks.", "36×58×70 cm", "White", 89.99, 62, N, 3],
    ["HELMER drawer unit on castors", "Steel drawer unit with label holders on every drawer.", "28×43×69 cm", "Black", 39.99, 22, G, 3],
    ["MICKE drawer unit on castors", "Rolls out when needed, with a drawer for hanging files.", "35×50×75 cm", "White", 59.99, 35, V, 2],
  ],
  mirror: [
    ["KNAPPER standing mirror", "Standing mirror with a rail and hooks hidden at the back.", "48×160 cm", "White", 39.99, 25, V, 3],
    ["IKORNNES standing mirror", "Ash-framed mirror that can be tilted to the right angle.", "52×167 cm", "Wood", 99, 66, N, 1],
    ["HOVET mirror", "Large aluminium-framed mirror that leans against the wall.", "78×196 cm", "Grey", 129, 72, G, 1],
  ],
  "storage-boxes": [
    ["KUGGIS storage boxes with lid, set of 3", "Sturdy stackable boxes that keep small things out of sight.", "37×54×21 cm each", "White", 38.97, 24, V, 5],
    ["TJOG storage boxes with lid, set of 2", "Paperboard boxes with a label holder on the front.", "35×56×30 cm each", "Grey", 19.98, 10, G, 6],
    ["KNAGGLIG boxes, set of 2", "Untreated pine crates that stack and carry easily.", "46×31×25 cm each", "Wood", 23.98, 15.5, N, 4],
    ["FLÅDIS baskets, set of 2", "Hand-woven seagrass baskets that fold flat when empty.", "Ø 25 cm each", "Beige", 15.98, 8.5, V, 0],
  ],
  "shoe-rack": [
    ["TJUSIG shoe rack", "Solid wood and steel rack that holds at least six pairs.", "79×32×37 cm", "White", 34.99, 21, V, 3],
    ["GREJIG shoe rack, set of 2", "Stackable steel racks for small hallways.", "58×27×17 cm each", "Grey", 7.98, 4, G, 8],
    ["HEMNES shoe cabinet with 2 compartments", "Shallow cabinet that hides shoes behind fold-down fronts.", "89×30×127 cm", "Black", 99.99, 66, N, 1],
  ],
  "kitchen-organiser": [
    ["RISATORP wire basket", "Steel basket with a birch handle for fruit, bread or utensils.", "25×26×18 cm", "White", 12.99, 7, V, 5],
    ["VARIERA shelf inserts, set of 2", "Adds an extra level inside cupboards and on worktops.", "32×28×16 cm each", "White", 9.98, 5, G, 6],
    ["OSTBIT plate holder", "Bamboo holder that keeps plates and lids upright.", "22×19×12 cm", "Wood", 7.99, 5, N, 4],
    ["HULTARP rail with containers", "Rail with hooks and containers for cutlery and utensils.", "Length 60 cm", "Black", 19.99, 12, V, 0],
  ],
  "kitchen-island": [
    ["TORNVIKEN kitchen island", "Freestanding island with open shelves and an oak worktop.", "126×77×90 cm", "White", 399, 258, N, 1],
    ["VADHOLMA kitchen island", "Stained ash island with a rack for hanging utensils.", "126×79×90 cm", "Black", 399, 232, V, 1],
    ["RIMFORSA work bench", "Stainless steel and bamboo bench with pull-out baskets.", "120×63.5×92 cm", "Grey", 349, 188, G, 2],
  ],
  "kitchen-base-cabinet": [
    ["KNOXHULT base cabinet with doors and drawer", "Freestanding base cabinet with a worktop included.", "120×61×91 cm", "White", 139, 84, V, 2],
    ["ENHET base cabinet with shelf and doors", "Click-together cabinet on legs, easy to take with you.", "60×62×88 cm", "Grey", 99, 52, G, 2],
    ["KNOXHULT base cabinet with drawers", "Three smooth-running drawers under a ready-fitted worktop.", "40×61×91 cm", "White", 99, 66, N, 1],
  ],
  sideboard: [
    ["HEMNES sideboard", "Solid wood sideboard with drawers and cupboards for tableware.", "157×47×88 cm", "White", 329, 212, N, 1],
    ["VIHALS sideboard", "Slim sideboard with sliding doors that need no space to open.", "140×37×75 cm", "White", 109, 62, G, 2],
    ["IDANÄS sideboard", "Traditional sideboard with soft-closing doors and drawers.", "124×50×135 cm", "Black", 399, 236, V, 1],
  ],
  "table-decor": [
    ["KONSTFULL vase", "Frosted glass vase that looks good with or without flowers.", "Height 26 cm", "White", 14.99, 9, N, 4],
    ["BORRBY lantern for block candle", "Steel and glass lantern for indoor or outdoor use.", "Height 28 cm", "Black", 9.99, 5.5, V, 5],
    ["GRADVIS vase", "Stoneware vase with a hand-made, slightly uneven shape.", "Height 21 cm", "Grey", 14.99, 8, G, 3],
  ],
  "wall-decor": [
    ["BJÖRKSTA picture with frame", "Large canvas print in an aluminium-coloured frame.", "140×100 cm", "Black", 59.99, 34, V, 2],
    ["PJÄTTERYD picture", "Ready-to-hang canvas print with a calm botanical motif.", "100×70 cm", "Green", 39.99, 22, G, 3],
    ["KNOPPÄNG frames with posters, set of 8", "A ready-made picture wall in matching frames.", "Mixed sizes", "Black", 24.99, 16, N, 3],
  ],
  "towel-holder": [
    ["VILTO towel stand", "Solid birch stand that needs no drilling.", "57×40×150 cm", "Wood", 34.99, 22, N, 3],
    ["BROGRUND towel rack", "Stainless steel rack with room for several towels.", "67×27×58 cm", "Grey", 19.99, 11, G, 4],
    ["RÅGRUND chair with towel rack", "Bamboo chair with a rail for towels and a shelf below.", "39×44×140 cm", "Wood", 49.99, 31, V, 2],
  ],
  "step-stool": [
    ["BEKVÄM step stool", "Solid wood step stool with a hand hole for carrying.", "43×39×50 cm", "Wood", 19.99, 13.5, N, 3],
    ["BOLMEN step stool", "Light plastic stool with an anti-slip top.", "44×35×25 cm", "White", 5.99, 3, G, 8],
    ["BEKVÄM stepladder, 3 steps", "Beech stepladder that folds flat for storage.", "Height 63 cm", "Wood", 39.99, 24, V, 2],
  ],
};

function packagesForCategory(category: CategoryId): string[] {
  return PACKAGES.filter((pkg) =>
    TIER_ORDER.some((tier) => pkg.tiers[tier].some((slot) => slot.category === category)),
  ).map((pkg) => pkg.id);
}

export const INVENTORY: Product[] = (Object.entries(STOCK) as [CategoryId, Row[]][]).flatMap(
  ([category, rows]) => {
    const compatiblePackages = packagesForCategory(category);
    const prefix = category
      .split("-")
      .map((part) => part.slice(0, 2).toUpperCase())
      .join("");
    return rows.map(
      ([name, description, dimensions, colour, newPrice, secondHandValue, condition, stock], i) => ({
        id: `SV-${prefix}-${String(i + 1).padStart(3, "0")}`,
        name,
        category,
        image: category,
        description,
        dimensions,
        colour,
        newPrice,
        secondHandValue,
        condition,
        availableQuantity: stock,
        compatiblePackages,
      }),
    );
  },
);

const BY_ID = new Map(INVENTORY.map((p) => [p.id, p]));

export function getProduct(id: string): Product | undefined {
  return BY_ID.get(id);
}

export function productsInCategory(category: CategoryId): Product[] {
  return INVENTORY.filter((p) => p.category === category);
}
