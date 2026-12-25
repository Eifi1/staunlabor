/**
 * The page "Three wires instead of six" against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): its drawings, every equation explained; six wires, four and three with houses
 * alike, unlike, two and one; the button that makes them alike; the check cases' "Set it up"; the run; and
 * the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion: the clock stands.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ThreephasePage, ThreephasePreview } from "./threephase-page";
import { useTried } from "./tried";

const M = E.threephase;
const P = M.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own status line, among the tiles' empty ones. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const press = (element: Element) => act(() => fireEvent.click(element));
const choose = (name: string) => press(screen.getByRole("radio", { name }));
const wires = () => screen.findByRole("img", { name: M.view_wires });
const draw = (a: number, b: number, c: number) => {
  act(() => setSlider(P.a_kw, a));
  act(() => setSlider(P.b_kw, b));
  act(() => setSlider(P.c_kw, c));
};

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("three wires instead of six", () => {
  it("begins with six wires and houses alike, draws its views and explains every equation", async () => {
    renderWithProviders(<ThreephasePage />);
    await wires();
    for (const name of [M.view_curves, M.view_chain]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.six_alike);
    expect(screen.getByTestId("back-3")).toBeInTheDocument();
    expect(screen.queryByTestId("gap")).toBeNull();
  });

  it("joins the ways back into one that carries nothing, and then does without it", async () => {
    renderWithProviders(<ThreephasePage />);
    await wires();
    choose(P.wires_four);
    await says(S.four_alike);
    expect(screen.getByTestId("shared")).toBeInTheDocument();
    expect(screen.queryByTestId("shared-arrow")).toBeNull();
    expect(screen.queryByTestId("back-1")).toBeNull();
    choose(P.wires_three);
    await says(S.three_alike);
    expect(screen.queryByTestId("shared")).toBeNull();
    expect(screen.getByText(M.scene.no_back)).toBeInTheDocument();
  });

  it("needs the way back once the houses differ, and says what its lack does", async () => {
    renderWithProviders(<ThreephasePage />);
    await wires();
    draw(6, 3, 1);
    await says(fill(S.six_unlike, { amps: "19.0" }));
    choose(P.wires_four);
    await says(fill(S.four_unlike, { amps: "19.0" }));
    expect(screen.getByTestId("shared-arrow")).toBeInTheDocument();
    expect(screen.getByTestId("gap")).toBeInTheDocument();
    choose(P.wires_three);
    await says(fill(S.three_unlike, { low: "144", high: "316" }));
    expect(screen.queryByTestId("gap")).toBeNull();
    press(screen.getByRole("button", { name: P.alike }));
    await says(S.three_alike);
  });

  it("puts two houses in a row and leaves one alone dark, without a way back", async () => {
    renderWithProviders(<ThreephasePage />);
    await wires();
    choose(P.wires_three);
    draw(4, 4, 0);
    await says(fill(S.three_two, { low: "199", high: "199" }));
    draw(4, 0, 0);
    await says(S.three_one);
    draw(0, 0, 0);
    await says(S.off);
  });

  it("sets up a check's wires and houses at a press", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithProviders(<ThreephasePage />);
    await wires();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    press(buttons[1]);
    await says(fill(S.four_unlike, { amps: "19.0" }));
    press(buttons[5]);
    await says(fill(S.three_unlike, { low: "144", high: "316" }));
  });

  it("runs by itself where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<ThreephasePage />);
    await wires();
    const arrow = () => screen.queryByTestId("arrow-1")?.innerHTML;
    const first = arrow();
    await waitFor(() => expect(arrow()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("previews the wires, no controls", async () => {
    renderWithProviders(<ThreephasePreview paused />);
    expect(await wires()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
