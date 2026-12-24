/**
 * The page of the click at the dark exit against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; with both ways free all photons at exit 1; a
 * blocked way, and clicks at exit 2; a later way 2, where such a click proves nothing; the covered box, hit, empty and
 * uncovered; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing flies until a button sends it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TwowaysPage, TwowaysPreview } from "./twoways-page";

const X = E.twoways;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const ONE = fill(X.play.send_one, { photons: "1" });
const MANY = fill(X.play.send_many, { photons: "100" });
const EVEN = { sent: "100", hit: "50", one: "25", two: "25" };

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

describe("the click at the dark exit", () => {
  it("draws the ways, the chart and the trick, every equation explained, and leaves exit 2 dark", async () => {
    renderWithProviders(<TwowaysPage />);
    await scene();
    for (const name of [X.view_chart, X.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the mathematical background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(said("none"));
    press(MANY);
    await waitFor(() => expect(status()).toContain(said("all_one", { sent: "100" })));
    expect(screen.queryByText(X.play.found)).not.toBeInTheDocument();
  });

  it("clicks at exit 2 once something stands in a way: 25 of a hundred, and 50 hit it", async () => {
    renderWithProviders(<TwowaysPage />);
    await scene();
    pick(X.play.places.two);
    await waitFor(() => expect(status()).toContain(said("none")));
    press(ONE);
    await waitFor(() => expect(status()).toContain(said("found", { sent: "1", hit: "0", one: "0", two: "1" })));
    press(MANY);
    await waitFor(() => expect(status().join()).toContain("Sent: 101."));
    pick(X.play.places.one);
    press(MANY);
    await waitFor(() => expect(status()).toContain(said("found", EVEN)));
    expect(screen.getByText(X.play.found)).toBeInTheDocument();
  });

  it("says that a click proves nothing where exit 2 is not dark by itself", async () => {
    renderWithProviders(<TwowaysPage />);
    await scene();
    setSlider(X.play.phase, "60");
    press(MANY);
    await waitFor(() => expect(status()).toContain(said("free", { sent: "100", one: "68", two: "32" })));
    pick(X.play.places.two);
    press(MANY);
    await waitFor(() => expect(status()).toContain(said("bright", EVEN)));
    expect(screen.queryByText(X.play.found)).not.toBeInTheDocument();
  });

  it("finds out about covered boxes: the first one's thing is hit, the second is empty", async () => {
    renderWithProviders(<TwowaysPage />);
    await scene();
    pick(X.play.places.box);
    await waitFor(() => expect(status()).toContain(said("box_none")));
    expect(screen.queryByRole("slider", { name: X.play.phase })).not.toBeInTheDocument();
    expect(screen.getByText(X.play.theory_box)).toBeInTheDocument();
    press(MANY);
    await waitFor(() => expect(status()).toContain(said("box_hit", { sent: "1" })));
    expect(screen.getByRole("button", { name: X.play.open })).toBeDisabled();
    expect(screen.getByRole("button", { name: ONE })).toBeDisabled();
    press("Start again");
    press(ONE);
    await waitFor(() => expect(status()).toContain(said("box_open", { sent: "1", odds: "4" })));
    press(MANY);
    await waitFor(() => expect(status()).toContain(said("box_open", { sent: "101", odds: "> 1,000,000,000" })));
    press(X.play.open);
    await waitFor(() => expect(status()).toContain(said("box_empty", { sent: "101" })));
  });

  it("finds something in a covered box without a hit, and uncovers one that told nothing", async () => {
    renderWithProviders(<TwowaysPage />);
    await scene();
    pick(X.play.places.box);
    press("Start again");
    press("Start again");
    press(ONE);
    await waitFor(() => expect(status()).toContain(said("box_found", { sent: "1" })));
    pick(X.play.places.none);
    pick(X.play.places.box);
    press("Start again");
    press(X.play.open);
    await waitFor(() => expect(status()).toContain(said("box_full", { sent: "0" })));
  });

  it("sets up the check cases: way 1 blocked, the first mirror at 95%, way 2 later by 60°", async () => {
    renderWithProviders(<TwowaysPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.places.one })).toBeChecked());
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(X.play.through)).toMatch(/^95/));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(X.play.phase)).toMatch(/^60/));
    expect(sliderText(X.play.through)).toMatch(/^50/);
    expect(screen.getByRole("radio", { name: X.play.places.none })).toBeChecked();
  });

  it("previews the ways, no controls", async () => {
    renderWithProviders(<TwowaysPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
