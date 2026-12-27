/**
 * The page for teaching (`teaching-page.tsx`): every exhibit with its question,
 * its topics, its level and the way to its checks, the pilot's ten first, each
 * with its box "In class" (Marcel, 2026-12-05: "Tabelle + Pilot 10").
 */
import { describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { E } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CHECKS_ANCHOR } from "./check-section";
import { EXHIBITS, levelOf, type Exhibit } from "./exhibits";
import { CHECKS_HASH, TEACHING, areaKey } from "./teaching";
import { TeachingPage } from "./teaching-page";

const PILOT = Object.keys(TEACHING) as Exhibit[];

describe("the teaching list", () => {
  it("links an exhibit's checks where the checks' anchor is", () => {
    expect(CHECKS_HASH).toBe(`#${CHECKS_ANCHOR}`);
  });

  it("has ten exhibits in its pilot, each with its two questions and its misconception", () => {
    expect(PILOT).toHaveLength(10);
    for (const exhibit of PILOT) {
      const words = (E as unknown as { teaching: Record<string, Record<string, string>> }).teaching[exhibit];
      expect(words?.q1, exhibit).toBeTruthy();
      expect(words?.q2, exhibit).toBeTruthy();
      expect(words?.misconception, exhibit).toBeTruthy();
      expect(TEACHING[exhibit]?.levels.length, exhibit).toBeGreaterThan(0);
    }
  });

  it("places each of the ten in at least one area of the Lehrplan 21, each area named", () => {
    for (const exhibit of PILOT) {
      const areas = TEACHING[exhibit]?.areas ?? [];
      expect(areas.length, exhibit).toBeGreaterThan(0);
      for (const area of areas)
        expect((E.teaching_page.lp21 as Record<string, string>)[areaKey(area)], area).toBeTruthy();
    }
  });
});

describe("the page for teaching", () => {
  it("lists every exhibit, the pilot first, each with its question and the way to its checks", () => {
    renderWithProviders(<TeachingPage />, { initialEntries: ["/teaching"] });
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titles).toHaveLength(EXHIBITS.length);
    expect(new Set(titles.slice(0, PILOT.length))).toEqual(new Set(PILOT.map((ex) => E.exhibits[ex].title)));
    // Each row found once, by its heading: a search of the whole page for each
    // of 190 named rows took 36 s, past the 30 s a test has (2026-12-20).
    const rows = new Map(
      screen.getAllByRole("article").map((row) => [within(row).getByRole("heading", { level: 2 }).textContent, row]),
    );
    expect(rows.size).toBe(EXHIBITS.length);
    for (const entry of EXHIBITS) {
      const row = rows.get(E.exhibits[entry.exhibit].title);
      if (!row) throw new Error(`no row for ${entry.exhibit}`);
      expect(row).toHaveAccessibleName(E.exhibits[entry.exhibit].title);
      // The search reads the page's hard spaces as plain ones, not its own words'.
      const question = E.exhibits[entry.exhibit].question.replaceAll("\u00a0", " ");
      expect(within(row).getByText(question)).toBeInTheDocument();
      expect(within(row).getByRole("link", { name: E.teaching_page.sources })).toHaveAttribute(
        "href",
        `${entry.path}#check-it`,
      );
      const box = within(row).queryByRole("region", { name: E.teaching_page.in_class });
      expect(Boolean(box), entry.exhibit).toBe(PILOT.includes(entry.exhibit));
    }
  });

  it("gives a pilot exhibit its levels, its time, its two questions and its misconception", () => {
    renderWithProviders(<TeachingPage />, { initialEntries: ["/teaching"] });
    const row = screen.getByRole("article", { name: E.exhibits.cradle.title });
    const box = within(row).getByRole("region", { name: E.teaching_page.in_class });
    expect(box).toHaveTextContent(E.teaching_page.school.sek1);
    expect(box).toHaveTextContent(E.teaching_page.school.sek2);
    expect(box).toHaveTextContent("about 15 minutes");
    expect(box).toHaveTextContent(E.teaching_page.curriculum);
    expect(box).toHaveTextContent(`NT.4 ${E.teaching_page.lp21.nt4}`);
    expect(box).toHaveTextContent(`NT.5 ${E.teaching_page.lp21.nt5}`);
    expect(box).toHaveTextContent(E.teaching.cradle.q1);
    expect(box).toHaveTextContent(E.teaching.cradle.q2);
    expect(box).toHaveTextContent(E.teaching.cradle.misconception);
  });

  it("says the levels and the Lehrplan's areas place an exhibit, not that it follows a curriculum", () => {
    renderWithProviders(<TeachingPage />, { initialEntries: ["/teaching"] });
    expect(E.teaching_page.lead).toContain("the exhibits follow no curriculum");
    expect(screen.getByText(E.teaching_page.lead)).toBeInTheDocument();
  });

  it("filters by the computation's level and by topic, in the address", () => {
    renderWithProviders(<TeachingPage />, { initialEntries: ["/teaching?level=advanced"] });
    const advanced = EXHIBITS.filter((entry) => levelOf(entry) === "advanced");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(advanced.length);
    fireEvent.click(screen.getByRole("button", { name: E.overview.level.any }));
    fireEvent.click(screen.getByRole("button", { name: E.topics.chance }));
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(
      EXHIBITS.filter((entry) => entry.topics.includes("chance")).length,
    );
  });
});
