/**
 * The page of the league that is all luck against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; one more year, new years, another school, schools of one size; a check case's "Set it up"; the
 * preview.
 *
 * Nothing moves until it is started, so no frame is waited for; the run itself is the browser phase's to look at.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { SmallvillagesPage, SmallvillagesPreview } from "./smallvillages-page";
import { league, year } from "./simulate/smallvillages";

const X = E.smallvillages;
const P = X.play;
const S = X.status;
const START = { chance: 0.6, differ: 0, smallest: 20, seed: 3 } as const;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
const drawn = () => screen.findByRole("img", { name: X.view });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones). */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
/** What the page must say of a league's year, with one school chosen. */
function lineOf(setup: Parameters<typeof league>[0], number: number, chosen = 0) {
  const schools = league(setup);
  const { passed, ranking } = year(setup, schools, number);
  const { size } = schools[chosen];
  const small = (ends: readonly number[]) => String(ends.filter((i) => i < 20).length);
  const school = fill(S.school, {
    size: formatNumber(size, 0, "en"),
    passed: formatNumber(passed[chosen], 0, "en"),
    share: formatNumber((100 * passed[chosen]) / size, 1, "en"),
    place: String(ranking.indexOf(chosen) + 1),
  });
  const ends =
    schools[19].size < schools[20].size
      ? fill(S.ends, { best: small(ranking.slice(0, 10)), worst: small(ranking.slice(-10)) })
      : S.equal;
  return `${fill(S.year, { year: String((number % 1000) + 1) })} ${school} ${ends}`;
}

beforeEach(() => {
  mockExperiments();
});

describe("the league that is all luck", () => {
  it("draws the first year, small schools at both ends, every equation explained", async () => {
    renderWithProviders(<SmallvillagesPage />);
    expect(await drawn()).toBeInTheDocument();
    await says(lineOf(START, 0));
    expect(lineOf(START, 0)).toContain(fill(S.ends, { best: "6", worst: "7" }));
    expect(screen.getByRole("img", { name: X.fifths.view })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.chance.view })).toBeInTheDocument();
    // Three in the model, six check cases.
    expect(legends()).toHaveLength(9);
  });

  it("goes one year further", async () => {
    renderWithProviders(<SmallvillagesPage />);
    await drawn();
    press(P.next);
    await says(lineOf(START, 1));
    press(P.next);
    await says(lineOf(START, 2));
  });

  it("puts another school into the line", async () => {
    renderWithProviders(<SmallvillagesPage />);
    await drawn();
    setSlider(P.chosen, 100);
    await says(lineOf(START, 0, 99));
  });

  it("begins the years again for another chance", async () => {
    renderWithProviders(<SmallvillagesPage />);
    await drawn();
    press(P.next);
    setSlider(P.chance, 80);
    await says(lineOf({ ...START, chance: 0.8 }, 0));
    setSlider(P.differ, 5);
    await says(lineOf({ ...START, chance: 0.8, differ: 0.05 }, 0));
  });

  it("sets up a check case: schools of one size, where size decides nothing", async () => {
    renderWithProviders(<SmallvillagesPage />);
    await drawn();
    // The coin has nothing to set up.
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    await says(lineOf({ ...START, smallest: 1000 }, 0));
    expect(lineOf({ ...START, smallest: 1000 }, 0)).toContain(S.equal);
    act(() => fireEvent.click(buttons[0]));
    await says(lineOf({ ...START, chance: 0.5, smallest: 100 }, 0));
    expect(sliderText(P.chance)).toMatch(/50/);
  });

  it("previews the league, no controls", async () => {
    renderWithProviders(<SmallvillagesPreview paused />);
    expect(await drawn()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
