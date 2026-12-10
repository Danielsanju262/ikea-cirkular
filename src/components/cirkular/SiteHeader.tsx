import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, MapPin, Search, ShoppingBag, User } from "lucide-react";
import { useMemo, useState } from "react";

import { INVENTORY } from "@/data/inventory";
import { CATEGORIES, PACKAGES } from "@/data/packages";
import { useCirkular } from "@/store/cirkular-store";
import { BrandLogo } from "./Logo";

const LOCATIONS = ["Paris", "Lyon", "Marseille", "Toulouse", "Bordeaux", "Lille", "Nantes"];

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">
      {count}
    </span>
  );
}

function SearchBox() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return { packages: [], products: [] };
    return {
      packages: PACKAGES.filter((p) =>
        `${p.name} ${p.englishName}`.toLowerCase().includes(q),
      ).slice(0, 3),
      products: INVENTORY.filter((p) =>
        `${p.name} ${CATEGORIES[p.category]}`.toLowerCase().includes(q),
      ).slice(0, 5),
    };
  }, [query]);

  const go = (packageId: string) => {
    setOpen(false);
    setQuery("");
    void navigate({ to: "/packages/$packageId", params: { packageId } });
  };

  const hasResults = results.packages.length + results.products.length > 0;

  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        placeholder="What are you looking for?"
        aria-label="Search packages and furniture"
        className="h-12 w-full rounded-full bg-secondary pl-12 pr-4 text-sm outline-hidden placeholder:text-muted-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      />
      {open && query.trim().length >= 2 && (
        <div
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-auto rounded-lg border bg-popover p-2 shadow-lg"
          // Keep the input focused so a click on a result lands before the list closes.
          onMouseDown={(e) => e.preventDefault()}
        >
          {!hasResults && (
            <p className="p-3 text-sm text-muted-foreground">No packages or furniture found.</p>
          )}
          {results.packages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => go(p.id)}
              className="block w-full rounded-md p-3 text-left text-sm hover:bg-accent"
            >
              <span className="font-bold">{p.name}</span>
              <span className="text-muted-foreground"> · {p.englishName} package</span>
            </button>
          ))}
          {results.products.map((p) => {
            const packageId = p.compatiblePackages[0];
            if (!packageId) return null;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => go(packageId)}
                className="block w-full rounded-md p-3 text-left text-sm hover:bg-accent"
              >
                <span className="font-bold">{p.name}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {CATEGORIES[p.category]} · in {p.compatiblePackages.length} package
                  {p.compatiblePackages.length === 1 ? "" : "s"}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const iconLink =
  "relative flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-150 ease-out hover:scale-105 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function SiteHeader() {
  const { builder, favourites, location, setLocation, rental } = useCirkular();
  const cartCount =
    builder.selections.length + Object.values(builder.addOns).reduce((sum, q) => sum + q, 0);
  const nav = "border-b-2 border-transparent py-3 hover:border-foreground";
  const active = { className: "border-b-2 !border-primary py-3 text-primary" };

  return (
    <header className="border-b bg-background">
      <div className="bg-foreground text-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-xs sm:px-6">
          <label className="flex min-w-0 items-center gap-1.5">
            <MapPin className="size-4 shrink-0" />
            <span className="sr-only sm:not-sr-only">Deliver to</span>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-label="Choose your delivery city"
              className="cursor-pointer rounded-sm bg-foreground font-bold underline underline-offset-2 outline-hidden focus-visible:ring-2 focus-visible:ring-background"
            >
              {LOCATIONS.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>
          <span className="truncate">IKEA France · English · €</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 md:flex-nowrap md:gap-6">
          <Link to="/" aria-label="IKEA Cirkulär home" className="shrink-0">
            <BrandLogo className="h-10 sm:h-12" />
          </Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1">
            <SearchBox />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/my-cirkular" className={iconLink} aria-label="My Cirkulär account">
              <User className="size-6" />
              {rental && (
                <span className="absolute right-1 top-1 size-2.5 rounded-full bg-success" />
              )}
            </Link>
            <Link to="/favourites" className={iconLink} aria-label="Favourites">
              <Heart className="size-6" />
              <CountBadge count={favourites.length} />
            </Link>
            <Link to="/cart" className={iconLink} aria-label="Shopping cart">
              <ShoppingBag className="size-6" />
              <CountBadge count={cartCount} />
            </Link>
          </div>
        </div>

        <nav className="flex items-center gap-6 overflow-x-auto text-sm font-bold">
          <Link to="/packages" className={`shrink-0 ${nav}`} activeProps={active}>
            Packages
          </Link>
          <Link to="/how-it-works" className={`shrink-0 ${nav}`} activeProps={active}>
            How it works
          </Link>
          <Link to="/my-cirkular" className={`shrink-0 ${nav}`} activeProps={active}>
            My Cirkulär
          </Link>
        </nav>
      </div>
    </header>
  );
}
