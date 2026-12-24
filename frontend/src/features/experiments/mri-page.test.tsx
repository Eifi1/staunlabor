/**
 * The page of the echo out of the water against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the arrows by hand from
 * the first pulse to the echo; no second pulse, an even field; the echo called at once; the two
 * pictures and which tissue is brightest; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so nothing runs until a button starts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MriPage, MriPreview } from "./mri-page";

const X = E.mri;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string> = {}) => fill(X.play.status[key], values);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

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

describe("the echo out of the water", () => {
  it("draws the arrows, the row and the trick, every equation explained", async () => {
    renderWithProviders(<MriPage />);
    await scene();
    for (const name of [X.view_picture, X.view_ahead]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Seven in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toContain(said("start"));
  });

  it("lets the arrows run apart and gather to the echo", async () => {
    renderWithProviders(<MriPage />);
    await scene();
    setSlider(X.play.time, "10");
    await waitFor(() => expect(status()).toContain(said("fan", { ms: "10", signal: "41" })));
    setSlider(X.play.time, "90");
    await waitFor(() => expect(status()).toContain(said("gather", { ms: "90", echo_ms: "100", signal: "18" })));
    setSlider(X.play.time, "120");
    await waitFor(() => expect(status()).toContain(said("done", { echo_ms: "100", echo: "37", alone: "1.7" })));
  });

  it("gives no echo without a second pulse, and none is needed in an even field", async () => {
    renderWithProviders(<MriPage />);
    await scene();
    setSlider(X.play.time, "100");
    setSlider(X.play.flip, "0");
    await waitFor(() => expect(status()).toContain(said("none", { ms: "100", signal: "1.7" })));
    expect(screen.getByText(X.play.brightest.none)).toBeInTheDocument();
    setSlider(X.play.uneven, "0");
    await waitFor(() => expect(status()).toContain(said("even", { ms: "100", signal: "37" })));
    expect(screen.getByText(X.play.never)).toBeInTheDocument();
  });

  it("calls the echo at the moment the button is pressed", async () => {
    renderWithProviders(<MriPage />);
    await scene();
    expect(screen.getByRole("button", { name: X.play.call })).toBeDisabled();
    setSlider(X.play.time, "20");
    press(X.play.call);
    await waitFor(() => expect(sliderText(X.play.tau)).toMatch(/^20\b/));
    expect(screen.getByRole("button", { name: X.play.call })).toBeDisabled();
  });

  it("swaps light and dark between an early and a late picture", async () => {
    renderWithProviders(<MriPage />);
    await scene();
    expect(screen.getByText(X.play.brightest.fluid)).toBeInTheDocument();
    press(X.play.early);
    expect(await screen.findByText(X.play.brightest.white)).toBeInTheDocument();
    expect(sliderText(X.play.tau)).toMatch(/^8\b/);
    setSlider(X.play.repeat, "6000");
    expect(await screen.findByText(X.play.brightest.grey)).toBeInTheDocument();
    press(X.play.late);
    expect(await screen.findByText(X.play.brightest.fluid)).toBeInTheDocument();
  });

  it("says when two tissues can hardly be told apart", async () => {
    renderWithProviders(<MriPage />);
    await scene();
    setSlider(X.play.repeat, "1700");
    setSlider(X.play.tau, "23");
    expect(await screen.findByText(X.play.brightest.alike)).toBeInTheDocument();
  });

  it("sets up the check cases: ten milliseconds, Hahn's quarter turn, the early picture", async () => {
    renderWithProviders(<MriPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(status()).toContain(said("fan", { ms: "10", signal: "41" })));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() =>
      expect(status()).toContain(said("done_part", { echo_ms: "100", there: "50", echo: "48", alone: "4.5" })),
    );
    expect(screen.getByRole("radio", { name: X.tissues.fluid })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(X.play.brightest.white)).toBeInTheDocument();
  });

  it("previews the arrows, no controls", async () => {
    renderWithProviders(<MriPreview paused />);
    await scene();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
