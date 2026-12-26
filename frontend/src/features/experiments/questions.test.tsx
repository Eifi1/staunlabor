/**
 * The further ways into the exhibits (Marcel, 2026-12-05; `docs/plan.md`,
 * "More ways in"): every exhibit's question on a page of its own, and on the
 * page of every exhibit the filters by how deep the computation goes, derived
 * from the course's lessons, and by what was not tried yet on this device.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EXHIBITS, LATEST_SERIES, LEVELS, TOPICS_SHOWN, exhibitEntry, isNew, levelOf } from "./exhibits";
import { ExhibitsPage } from "./exhibits-page";
import { QuestionsPage } from "./questions-page";
import { useTried } from "./tried";

afterEach(() => useTried.getState().forget());

describe("the computation's level", () => {
  it("is derived from the course's lessons an exhibit stands on", () => {
    // No lesson of the course: formulas alone.
    expect(levelOf(exhibitEntry("chair"))).toBe("formulas");
    expect(levelOf(exhibitEntry("galton"))).toBe("formulas");
    // The second order and its numerical solution.
    expect(levelOf(exhibitEntry("cradle"))).toBe("odes");
    // Eigenvalues, Laplace or the two-mass oscillator.
    expect(levelOf(exhibitEntry("spring"))).toBe("advanced");
    for (const entry of EXHIBITS) {
      const advanced = entry.lessons.some((lesson) => ["eigenvalues", "laplace", "two_mass"].includes(lesson));
      expect(levelOf(entry), entry.exhibit).toBe(
        advanced ? "advanced" : entry.lessons.length > 0 ? "odes" : "formulas",
      );
    }
  });

  it("has an exhibit at every level", () => {
    for (const level of LEVELS)
      expect(
        EXHIBITS.some((entry) => levelOf(entry) === level),
        level,
      ).toBe(true);
  });
});

describe("the questions' page", () => {
  it("asks every exhibit's question once, under its first topic, each leading to its exhibit", () => {
    renderWithProviders(<QuestionsPage />, { initialEntries: ["/questions"] });
    expect(screen.getByRole("heading", { level: 1, name: E.question_page.title })).toBeInTheDocument();
    // Every link found once and matched by its text: a search of the whole
    // page for each of 190 questions took 10 s alone, a third of a test's
    // 30 s, and more under a full run's load (2026-12-20).
    const all = screen.getAllByRole("link");
    for (const entry of EXHIBITS) {
      const question = E.exhibits[entry.exhibit].question;
      const links = all.filter((link) => link.textContent?.includes(question));
      expect(links, entry.exhibit).toHaveLength(1);
      expect(links[0]).toHaveAccessibleName(new RegExp(literal(question)));
      expect(links[0]).toHaveAttribute("href", entry.path);
      const section = links[0].closest("section") as HTMLElement;
      expect(within(section).getByRole("heading", { level: 2 })).toHaveTextContent(E.topics[entry.topics[0]]);
    }
    const shown = TOPICS_SHOWN.filter((topic) => EXHIBITS.some((entry) => entry.topics[0] === topic));
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(
      shown.map((topic) => E.topics[topic]),
    );
  });

  it("ticks a question whose exhibit was tried here", () => {
    useTried.getState().mark("cradle");
    renderWithProviders(<QuestionsPage />, { initialEntries: ["/questions"] });
    const cradle = screen.getByRole("link", { name: new RegExp(literal(E.exhibits.cradle.question)) });
    expect(cradle).toHaveTextContent(E.overview.tried.mark);
    const chair = screen.getByRole("link", { name: new RegExp(literal(E.exhibits.chair.question)) });
    expect(chair).not.toHaveTextContent(E.overview.tried.mark);
  });
});

describe("the filters on the page of every exhibit", () => {
  // As in `experiments.test.tsx`: a preview per exhibit, each a module of its
  // own, loaded here rather than inside a test's own bound.
  beforeAll(async () => {
    await Promise.all(Object.values(import.meta.glob("./*-page.tsx")).map((load) => load()));
  }, 1_200_000);

  const renderList = async (address: string) => {
    mockExperiments();
    const view = renderWithProviders(<ExhibitsPage />, { initialEntries: [address] });
    await waitFor(() => expect(view.container.querySelector("[aria-busy='true']")).toBeNull(), { timeout: 420_000 });
    return view;
  };
  const cards = () => screen.queryAllByRole("heading", { level: 3 }).map((h) => h.textContent);

  it("shows the exhibits at the level chosen, with the topic chosen too", async () => {
    await renderList("/exhibits");
    const group = screen.getByRole("group", { name: E.overview.level.group });
    fireEvent.click(within(group).getByRole("button", { name: E.levels.advanced }));
    const advanced = EXHIBITS.filter((entry) => levelOf(entry) === "advanced");
    expect(cards()).toEqual(advanced.map((entry) => E.exhibits[entry.exhibit].title));
    fireEvent.click(screen.getByRole("button", { name: E.topics.sound }));
    expect(cards()).toEqual(
      advanced.filter((entry) => entry.topics.includes("sound")).map((entry) => E.exhibits[entry.exhibit].title),
    );
    fireEvent.click(within(group).getByRole("button", { name: E.overview.level.any }));
    expect(cards()).toHaveLength(EXHIBITS.filter((entry) => entry.topics.includes("sound")).length);
  }, 480_000);

  it("offers the exhibits not tried yet once one was, and says when none is left", async () => {
    await renderList("/exhibits");
    expect(screen.queryByRole("button", { name: E.overview.untried })).toBeNull();
    act(() => {
      for (const entry of EXHIBITS) if (entry.topics.includes("chance")) useTried.getState().mark(entry.exhibit);
    });
    fireEvent.click(await screen.findByRole("button", { name: E.overview.untried }));
    expect(cards()).toHaveLength(EXHIBITS.filter((entry) => !entry.topics.includes("chance")).length);
    fireEvent.click(screen.getByRole("button", { name: E.topics.chance }));
    expect(cards()).toHaveLength(0);
    expect(screen.getByText(E.overview.none)).toBeInTheDocument();
  }, 480_000);
});

describe("the latest series", () => {
  it("is the exhibits of the newest day any exhibit shipped on", () => {
    expect(LATEST_SERIES).toBe(
      EXHIBITS.map((entry) => entry.since)
        .sort()
        .at(-1),
    );
    expect(EXHIBITS.filter(isNew).length).toBeGreaterThan(0);
  });

  it("is the list with the latest series alone, its day at the head, and the way back to all", async () => {
    mockExperiments();
    const view = renderWithProviders(<ExhibitsPage />, { initialEntries: ["/exhibits?new=1"] });
    await waitFor(() => expect(view.container.querySelector("[aria-busy='true']")).toBeNull(), { timeout: 240_000 });
    const cards = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(cards()).toEqual(EXHIBITS.filter(isNew).map((entry) => E.exhibits[entry.exhibit].title));
    expect(screen.getByRole("heading", { level: 2, name: /^New since / })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: E.overview.new.all }));
    expect(cards()).toHaveLength(EXHIBITS.length);
  }, 480_000);
});

function literal(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
