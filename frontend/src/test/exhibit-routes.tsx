/**
 * Every exhibit's path opens its page, in parts: `EXHIBITS` names each path, and
 * the link pages, the overview and the day's pick all follow it; the routes are
 * written apart from it, and a path without its route would ship a 404 behind a
 * share card. A part is a test file of its own (`features/site/routes-<n>.test.tsx`),
 * since one file loads one page after the other: 845 of them took 37 minutes.
 *
 * The page's own component runs, inside a frame that draws only the title of the
 * exhibit it is given: which page a path opens is the question here, and what the
 * page draws is its own test's. Drawn whole, the 1045 took a fifteenth of the
 * suite's time to ask it.
 */
import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import en from "@/shared/i18n/locales/en.json";
import { AppRoutes } from "@/app/routes";
import { EXHIBITS } from "@/features/experiments/exhibits";
import { renderWithProviders } from "@/test/render";

vi.mock("@/features/experiments/exhibit-frame", async (original) => {
  const { default: words } = await import("@/shared/i18n/locales/en.json");
  return {
    ...(await original<typeof import("@/features/experiments/exhibit-frame")>()),
    ExhibitFrame: ({ exhibit }: { exhibit: keyof typeof words.experiments.exhibits }) => (
      <h1>{words.experiments.exhibits[exhibit].title}</h1>
    ),
  };
});

// The header's search reads every exhibit's words anew for each of the pages.
vi.mock("@/features/site/site-search", async (original) => ({
  ...(await original<typeof import("@/features/site/site-search")>()),
  SiteSearch: () => null,
}));

/** How many files share the routes. */
const ROUTE_PARTS = 4;

export function opensItsExhibits(part: number): void {
  const mine = EXHIBITS.filter((_, k) => k % ROUTE_PARTS === part - 1);
  it.each(mine.map((entry) => [entry.path, entry.exhibit] as const))(
    "opens %s on its exhibit's page",
    async (path, exhibit) => {
      renderWithProviders(
        <Routes>
          <Route path="*" element={<AppRoutes />} />
        </Routes>,
        { initialEntries: [path] },
      );
      // The first page loads the frame's modules too, which a busy machine has taken 10 s for.
      expect(
        await screen.findByRole(
          "heading",
          { level: 1, name: en.experiments.exhibits[exhibit].title },
          { timeout: 20_000 },
        ),
      ).toBeInTheDocument();
    },
  );
}
