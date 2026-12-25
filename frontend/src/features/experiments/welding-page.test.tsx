/**
 * The page of the seam of liquid steel against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the seam that goes through, the one too fast and the
 * one too slow; the check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom the finished seam stands at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WeldingPage, WeldingPreview } from "./welding-page";

const G = E.welding;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The pace's track is logarithmic: the number is typed. */
const pace = (value: string) => {
  const box = screen.getByRole("textbox", { name: `${G.play.speed} (mm/s)` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const outcome = () => screen.getByTestId("seam").getAttribute("data-outcome");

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

describe("the seam of liquid steel", () => {
  it("draws the joint and the good paces, every equation explained", async () => {
    renderWithProviders(<WeldingPage />);
    await scene();
    for (const name of [G.view_current, G.view_plate]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Two in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(STATUS.off);
    expect(screen.queryByTestId("seam")).not.toBeInTheDocument();
  });

  it("welds right through at the start, and falls short or falls out at another pace", async () => {
    renderWithProviders(<WeldingPage />);
    await scene();
    click(G.play.weld);
    await says(fill(STATUS.good, { root: "3.26", bears: "5.11" }));
    expect(outcome()).toBe("good");
    expect(screen.queryByTestId("gap")).not.toBeInTheDocument();
    // Another pace is a new trial.
    pace("10");
    await says(STATUS.off);
    click(G.play.weld);
    await says(fill(STATUS.shallow, { depth: "2.77", plate: "5.0" }));
    pace("3");
    click(G.play.weld);
    await says(fill(STATUS.falls, { root: "10.41", bears: "5.11" }));
    expect(outcome()).toBe("falls");
    expect(screen.getByTestId("gap")).toBeInTheDocument();
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<WeldingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // The third is the weld measured in 1962: 300 A on a thick plate, 4.16 mm deep here.
    act(() => fireEvent.click(buttons[2]));
    await says(fill(STATUS.shallow, { depth: "4.16", plate: "12.0" }));
  });

  it("runs the arc along the joint where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<WeldingPage />);
    await scene();
    click(G.play.weld);
    await says(STATUS.runs);
    expect(outcome()).toBe("good");
  }, 180_000);

  it("previews the weld, no controls", async () => {
    renderWithProviders(<WeldingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
