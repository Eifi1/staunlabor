/**
 * The page of the motor that counts against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; a turn that arrives where it was counted to and
 * one that starts too fast; the ramp that saves it; a pull that draws the head back and one that tears it off; the
 * check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom every order shows at once where
 * the head ends.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SteppermotorPage, SteppermotorPreview } from "./steppermotor-page";
import { useTried } from "./tried";

const G = E.steppermotor;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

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

describe("the motor that counts", () => {
  it("draws the motor, its pull and the trick's two runs, every equation explained", async () => {
    renderWithProviders(<SteppermotorPage />);
    await scene();
    for (const name of [G.view_force, G.view_trace]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(STATUS.start);
    for (const coil of [1, 2, 3, 4]) expect(screen.getByTestId(`coil-${coil}`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: G.play.order_back })).toBeDisabled();
  });

  it("goes a step, a turn and back, and stands where it was counted to", async () => {
    renderWithProviders(<SteppermotorPage />);
    await scene();
    click(G.play.order_one);
    await says(fill(STATUS.right, { counted: "1", mm: "0.2" }));
    click(G.play.order_turn);
    await says(fill(STATUS.right, { counted: "201", mm: "40.2" }));
    click(G.play.order_back);
    await says(fill(STATUS.right, { counted: "1", mm: "0.2" }));
  });

  it("loses its steps when it starts too fast, unless it speeds up first", async () => {
    renderWithProviders(<SteppermotorPage />);
    await scene();
    setSlider(G.play.rate, "1250");
    click(G.play.order_turn);
    await says(fill(STATUS.lost, { counted: "200", head: "16", apart: "184", apart_mm: "36.8" }));
    pick(G.play.ramp_on);
    click(G.play.order_turn);
    // The steps lost before stay lost: nobody has told the controller.
    await says(fill(STATUS.lost, { counted: "400", head: "216", apart: "184", apart_mm: "36.8" }));
  });

  it("is drawn back a little by a pull, and torn off by one too strong for a single winding", async () => {
    renderWithProviders(<SteppermotorPage />);
    await scene();
    setSlider(G.play.pull, "33.8");
    await says(fill(STATUS.sags, { counted: "0", sag: "0.07" }));
    setSlider(G.play.pull, "55");
    await says(fill(STATUS.sags, { counted: "0", sag: "0.12" }));
    pick(G.play.drive_micro);
    await says(fill(STATUS.torn, { counted: "0" }));
    expect(screen.getByText(G.play.lag_none)).toBeInTheDocument();
  });

  it("sets up the third of a step and the four steps lost", async () => {
    renderWithProviders(<SteppermotorPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(STATUS.sags, { counted: "0", sag: "0.07" }));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(STATUS.lost, { counted: "200", head: "196", apart: "4", apart_mm: "0.8" }));
    expect(sliderText(G.play.rate)).toMatch(/^130/);
  });

  it("runs step by step where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<SteppermotorPage />);
    await scene();
    const wheel = () => screen.getByTestId("wheel").getAttribute("transform");
    const first = wheel();
    click(G.play.order_turn);
    await says(STATUS.moving);
    await waitFor(() => expect(wheel()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("previews the motor, no controls", async () => {
    renderWithProviders(<SteppermotorPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
