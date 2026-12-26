/**
 * The page `concerthall` against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the five buttons, a hall that rings too long, a seat that stays within a shorter hall; the check cases' "Set
 * it up"; the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ConcerthallPage, ConcerthallPreview } from "./concerthall-page";

const X = E.concerthall;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
const scene = () => screen.findByRole("img", { name: X.view_hall });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const says = (text: string) => expect(screen.getByText(text)).toBeInTheDocument();
/** The kinds of the five walls, in the table's order. */
const kinds = () =>
  within(screen.getAllByRole("table")[0])
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[3].textContent);

beforeEach(() => {
  mockExperiments();
});

describe("the hall that wraps you in", () => {
  it("draws the hall and the chart, explains every equation, and only the back wall is late", async () => {
    renderWithProviders(<ConcerthallPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_width })).toBeInTheDocument();
    // Two in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(fill(P.status.balanced));
    expect(kinds()).toEqual([P.kinds.early, P.kinds.early, P.kinds.early, P.kinds.late, P.kinds.early]);
  });

  it("finds an echo from the curved wall and from the flat one in the damped hall", async () => {
    renderWithProviders(<ConcerthallPage />);
    await scene();
    const echo = fill(P.status.echo, { wall: P.walls.back, ms: "218" });
    press(P.curved);
    says(echo);
    expect(kinds()[3]).toBe(P.kinds.echo);
    press(P.narrow);
    says(fill(P.status.balanced));
    press(P.damped);
    says(echo);
  });

  it("answers early from every wall of the chamber hall, and late from the wide hall's far side", async () => {
    renderWithProviders(<ConcerthallPage />);
    await scene();
    press(P.chamber);
    expect(new Set(kinds())).toEqual(new Set([P.kinds.early]));
    press(P.wide);
    expect(kinds()[2]).toBe(P.kinds.late);
  });

  it("says when the reverberation dominates and when the early sound does", async () => {
    renderWithProviders(<ConcerthallPage />);
    await scene();
    setSlider(P.reverb_s, 3);
    says(fill(P.status.blurred));
    setSlider(P.reverb_s, 1);
    says(fill(P.status.clear));
  });

  it("keeps the seat within a hall that gets shorter", async () => {
    renderWithProviders(<ConcerthallPage />);
    await scene();
    setSlider(P.length_m, 20);
    expect(sliderText(P.seat_m)).toMatch(/^12\.0\b/);
  });

  it("sets up the example with the Royal Albert Hall's volume", async () => {
    renderWithProviders(<ConcerthallPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(P.width_m)).toMatch(/^50\.0\b/);
    expect(sliderText(P.reverb_s)).toMatch(/^2\.4\b/);
  });

  it("previews the hall, no controls", async () => {
    renderWithProviders(<ConcerthallPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
