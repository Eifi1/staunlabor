/**
 * The page of caraway and mint against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the twelve grips of the
 * mirror image, none of which fits; the copy, which does; glycine, which is its own image; the
 * sliders; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a grip is taken at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MirrormoleculePage, MirrormoleculePreview } from "./mirrormolecule-page";

const X = E.mirrormolecule;
const P = X.play;
const S = P.status;
const fits = (n: number, more = "") => S.fits.replace("{{n}}", String(n)) + (more && ` ${more}`);
/** Every live region's words: the frame may have one of its own. */
const said = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_twins });

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("caraway and mint, mirrored", () => {
  it("draws the two molecules, the count and the formulas, every equation explained", async () => {
    renderWithProviders(<MirrormoleculePage />);
    await scene();
    for (const name of [X.view_tally, X.view_formula]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(said()).toContain(fits(2, S.swapped));
  });

  it("takes the mirror image through all twelve grips without ever fitting it", async () => {
    renderWithProviders(<MirrormoleculePage />);
    await scene();
    for (let k = 0; k < 12; k += 1) {
      press(P.next);
      expect(said().some((words) => words === fits(0) || words === fits(2, S.swapped))).toBe(true);
    }
    expect(sliderText(P.turn_deg)).toMatch(/^0\b/);
  });

  it("fits the copy, and glycine's image once it is turned", async () => {
    renderWithProviders(<MirrormoleculePage />);
    await scene();
    pick(P.copy);
    await waitFor(() => expect(said()).toContain(fits(4, S.same)));
    pick(P.mirror);
    pick(P.glycine);
    // Two alike neighbours: nothing is said of a swap.
    await waitFor(() => expect(said()).toContain(fits(2)));
    for (let k = 0; k < 10; k += 1) press(P.next);
    await waitFor(() => expect(said()).toContain(fits(4, S.own_image)));
  });

  it("follows the sliders and starts over", async () => {
    renderWithProviders(<MirrormoleculePage />);
    await scene();
    setSlider(P.turn_deg, "60");
    await waitFor(() => expect(said()).toContain(fits(1)));
    press("Start again");
    await waitFor(() => expect(sliderText(P.turn_deg)).toMatch(/^0\b/));
    expect(said()).toContain(fits(2, S.swapped));
  });

  it("sets up the check cases: glycine in its fitting grip, and the copy", async () => {
    renderWithProviders(<MirrormoleculePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(said()).toContain(fits(4, S.own_image)));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(said()).toContain(fits(4, S.same)));
  });

  it("previews the two molecules, no controls", async () => {
    renderWithProviders(<MirrormoleculePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
