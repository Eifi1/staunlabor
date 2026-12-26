/**
 * Every exhibit's path opens its page, in parts: `EXHIBITS` names each path, and
 * the link pages, the overview and the day's pick all follow it; the routes are
 * written apart from it, and a path without its route would ship a 404 behind a
 * share card. A part is a test file of its own (`features/site/routes-<n>.test.tsx`),
 * since one file loads one page after the other: 845 of them took 37 minutes.
 */
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import en from "@/shared/i18n/locales/en.json";
import { AppRoutes } from "@/app/routes";
import { EXHIBITS } from "@/features/experiments/exhibits";
import { renderWithProviders } from "@/test/render";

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
