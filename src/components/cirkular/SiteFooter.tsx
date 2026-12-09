import { Link } from "@tanstack/react-router";

import { BrandLogo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-secondary">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <BrandLogo className="h-12 bg-background" />
          <p className="mt-3 max-w-md text-sm text-muted-foreground">
            Quality-checked second-hand IKEA furniture to rent by the month and own over time.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-bold">Cirkulär</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link to="/packages" className="hover:underline">
                Packages
              </Link>
            </li>
            <li>
              <Link to="/how-it-works" className="hover:underline">
                How it works
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-bold">Your account</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link to="/my-cirkular" className="hover:underline">
                My Cirkulär
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:underline">
                Shopping cart
              </Link>
            </li>
            <li>
              <Link to="/favourites" className="hover:underline">
                Favourites
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground sm:px-6">
          Unofficial academic concept prototype. Not affiliated with, endorsed by or operated by
          IKEA or Inter IKEA Systems B.V. All products, prices and stock are illustrative demo
          data, and no real orders or payments are taken.
        </p>
      </div>
    </footer>
  );
}
