/**
 * The site's addresses that are not an exhibit's, spelt out for the build's
 * page writer (`vite.config.ts` → `link-pages.ts`): it runs in Node, where the
 * app's modules that name them (with their `@/` imports and their icons)
 * cannot be loaded. `link-pages.test.ts` holds each one to the app's own
 * constant and the whole list to the router, so a page added or moved there
 * fails the test until it is here too.
 */
import type { SiteRoutes } from "./link-pages";

export const SITE_ROUTES: SiteRoutes = {
  exhibits: "/exhibits",
  topics: "/topics",
  questions: "/questions",
  teaching: "/teaching",
  about: "/about",
  basics: "/basics",
  lessons: [
    { lesson: "recipe", path: "/basics" },
    { lesson: "first_order", path: "/basics/first-order" },
    { lesson: "second_order", path: "/basics/second-order" },
    { lesson: "eigenvalues", path: "/basics/eigenvalues" },
    { lesson: "laplace", path: "/basics/laplace" },
    { lesson: "numerics", path: "/basics/numerics" },
    { lesson: "two_mass", path: "/basics/two-mass" },
    { lesson: "cheat_sheet", path: "/basics/cheat-sheet" },
  ],
  unindexed: [
    // The random button, the legal pages.
    "/random",
    "/impressum",
    "/privacy",
    // The kit's signed-out pages at the contract's addresses.
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
    "/confirm-email",
    // The account's pages.
    "/settings",
    "/admin",
    "/feedback",
    "/my-feedback",
    "/translations",
  ],
};
