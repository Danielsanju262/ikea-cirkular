import { INVENTORY, type ConditionId, type Product } from "./inventory";
import { CATEGORIES } from "./packages";

export interface SubRatings {
  value: number;
  quality: number;
  appearance: number;
  condition: number;
}

export interface ProductReview {
  id: string;
  productId: string;
  author: string;
  city: string;
  rating: 1 | 2 | 3 | 4 | 5;
  subRatings: SubRatings;
  recommends: boolean;
  title: string;
  comment: string;
  condition: ConditionId;
  createdAt: string;
  helpfulCount: number;
  verified: boolean;
}

export interface ReviewSummary {
  average: number;
  totalCount: number;
  recommendPercent: number;
  distribution: { stars: 5 | 4 | 3 | 2 | 1; count: number; percent: number }[];
  subAverages: SubRatings;
}

const NAMES = [
  "Camille", "Lucas", "Léa", "Hugo", "Chloé", "Nathan", "Manon", "Théo",
  "Emma", "Louis", "Inès", "Gabriel", "Jade", "Raphaël", "Louise", "Arthur",
  "Alice", "Jules", "Sarah", "Adam", "Lina", "Maël", "Clara", "Noah",
  "Zoé", "Liam", "Eva", "Ethan", "Anna", "Tom", "Sofia", "Paul",
];

const CITIES = ["Paris", "Lyon", "Marseille", "Toulouse", "Bordeaux", "Lille", "Nantes"];

const TITLES_5 = [
  "Looks brand new, great value",
  "Exactly what my apartment needed",
  "Super sturdy and delivered assembled",
  "Zero hassle, love the circular idea",
  "Clean, solid and fits the room nicely",
  "Way better than buying cheap flat-pack",
  "Arrived ready to use, very happy",
  "Great condition for second-hand",
];

const TITLES_4 = [
  "Very good overall, minor signs of use",
  "Solid piece for monthly rent",
  "Happy with the quality and price",
  "Good condition, fits nicely in small spaces",
  "Practical and clean, does the job well",
];

const TITLES_3 = [
  "Decent for temporary furnishing",
  "Shows a bit of wear but works fine",
  "Good enough for a short stay",
];

const TITLES_LOW = [
  "More scuffs than expected",
  "Not quite the right fit for my space",
];

const COMMENTS_5 = [
  "Arrived already assembled and spotless. Having quality-checked second-hand furniture without a huge upfront cost made moving in so much easier.",
  "Honestly could pass for new. The finish is clean, no wobbles at all, and the monthly rent is very reasonable.",
  "Really impressed with the inspection quality. Everything was wiped down, sturdy, and ready to use the moment it was delivered.",
  "Perfect for my student studio. Love that I don't have to assemble anything or figure out how to sell it when I move.",
  "Very solid build and looks great with the rest of my package. Delivery was right on time.",
];

const COMMENTS_4 = [
  "Very good condition overall—just one tiny mark on the side that you barely notice. Sturdy and comfortable.",
  "Great value for a 6-month stay. Saved me from buying new furniture I'd only use for a year.",
  "Clean and functional. Arrived pre-assembled which saved me an entire afternoon.",
  "Matches the description well. Simple, reliable IKEA design that still has plenty of life left.",
];

const COMMENTS_3 = [
  "A few light scratches on the surface, which is fair for the price and condition grade. Functionally totally fine.",
  "Does the job for a short-term rental, though the finish shows some previous use.",
];

const COMMENTS_LOW = [
  "Had a couple of visible scuffs on the corner. Functional, but I would pick 'Comme neuf' next time.",
  "Sturdy enough, though the colour looked slightly different in my lighting than I expected.",
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextRand(seed: number): [number, number] {
  const s = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return [s / 4294967296, s];
}

function generateReviewsForProduct(product: Product): ProductReview[] {
  let seed = hashString(product.id);
  const pick = <T,>(arr: readonly T[]): T => {
    const [r, next] = nextRand(seed);
    seed = next;
    return arr[Math.floor(r * arr.length)]!;
  };
  const randInt = (min: number, max: number) => {
    const [r, next] = nextRand(seed);
    seed = next;
    return min + Math.floor(r * (max - min + 1));
  };

  // 12 to 20 reviews per product across ~95 products => 1,400+ total reviews
  const count = randInt(12, 20);
  const categoryName = CATEGORIES[product.category].toLowerCase();
  const baseDate = new Date("2026-11-15T12:00:00Z").getTime();

  const list: ProductReview[] = [];
  for (let i = 0; i < count; i++) {
    const [roll, next] = nextRand(seed);
    seed = next;
    const rating: 1 | 2 | 3 | 4 | 5 =
      roll < 0.58 ? 5 : roll < 0.85 ? 4 : roll < 0.94 ? 3 : roll < 0.98 ? 2 : 1;

    const title =
      rating === 5
        ? pick(TITLES_5)
        : rating === 4
          ? pick(TITLES_4)
          : rating === 3
            ? pick(TITLES_3)
            : pick(TITLES_LOW);

    const baseComment =
      rating === 5
        ? pick(COMMENTS_5)
        : rating === 4
          ? pick(COMMENTS_4)
          : rating === 3
            ? pick(COMMENTS_3)
            : pick(COMMENTS_LOW);

    const clampSub = (v: number) => Math.max(1, Math.min(5, v));
    const subRatings: SubRatings = {
      value: clampSub(rating + (randInt(0, 2) === 0 ? 0 : rating < 5 ? 1 : 0)),
      quality: clampSub(rating - (randInt(0, 3) === 0 && rating > 2 ? 1 : 0)),
      appearance: clampSub(rating - (randInt(0, 4) === 0 && rating > 2 ? 1 : 0)),
      condition: clampSub(
        product.condition === "comme-neuf" ? Math.max(rating, 4) : rating,
      ),
    };

    const daysAgo = randInt(2, 340);
    const createdAt = new Date(baseDate - daysAgo * 86_400_000).toISOString().slice(0, 10);

    list.push({
      id: `${product.id}-rev-${i + 1}`,
      productId: product.id,
      author: pick(NAMES),
      city: pick(CITIES),
      rating,
      subRatings,
      recommends: rating >= 4,
      title,
      comment: `${baseComment} (${product.name.split(",")[0]} · ${categoryName})`,
      condition: product.condition,
      createdAt,
      helpfulCount: rating >= 4 ? randInt(0, 18) : randInt(0, 5),
      verified: true,
    });
  }

  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const SEEDED_BY_PRODUCT = new Map<string, ProductReview[]>(
  INVENTORY.map((p) => [p.id, generateReviewsForProduct(p)]),
);

export const TOTAL_SEEDED_REVIEWS = Array.from(SEEDED_BY_PRODUCT.values()).reduce(
  (sum, list) => sum + list.length,
  0,
);

export function getReviewsForProduct(
  productId: string,
  userReviews: ProductReview[] = [],
  helpfulOverrides: Record<string, number> = {},
): ProductReview[] {
  const mine = userReviews.filter((r) => r.productId === productId);
  const seeded = SEEDED_BY_PRODUCT.get(productId) ?? [];
  return [...mine, ...seeded].map((r) => ({
    ...r,
    helpfulCount: r.helpfulCount + (helpfulOverrides[r.id] ?? 0),
  }));
}

export function summarizeReviews(reviews: ProductReview[]): ReviewSummary {
  const total = reviews.length;
  if (total === 0) {
    return {
      average: 0,
      totalCount: 0,
      recommendPercent: 0,
      distribution: ([5, 4, 3, 2, 1] as const).map((stars) => ({ stars, count: 0, percent: 0 })),
      subAverages: { value: 0, quality: 0, appearance: 0, condition: 0 },
    };
  }

  const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sumRating = 0;
  let recCount = 0;
  let sumValue = 0;
  let sumQuality = 0;
  let sumAppearance = 0;
  let sumCondition = 0;

  for (const r of reviews) {
    counts[r.rating] = (counts[r.rating] ?? 0) + 1;
    sumRating += r.rating;
    if (r.recommends) recCount++;
    sumValue += r.subRatings.value;
    sumQuality += r.subRatings.quality;
    sumAppearance += r.subRatings.appearance;
    sumCondition += r.subRatings.condition;
  }

  return {
    average: Math.round((sumRating / total) * 10) / 10,
    totalCount: total,
    recommendPercent: Math.round((recCount / total) * 100),
    distribution: ([5, 4, 3, 2, 1] as const).map((stars) => {
      const count = counts[stars] ?? 0;
      return { stars, count, percent: Math.round((count / total) * 100) };
    }),
    subAverages: {
      value: Math.round((sumValue / total) * 10) / 10,
      quality: Math.round((sumQuality / total) * 10) / 10,
      appearance: Math.round((sumAppearance / total) * 10) / 10,
      condition: Math.round((sumCondition / total) * 10) / 10,
    },
  };
}

export function getGlobalReviewStats(userReviews: ProductReview[] = []): ReviewSummary {
  const all: ProductReview[] = [
    ...userReviews,
    ...Array.from(SEEDED_BY_PRODUCT.values()).flat(),
  ];
  return summarizeReviews(all);
}
