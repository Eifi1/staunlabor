/**
 * The page of how fast air is against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the mixing to its end and the two starts; the gas, its warmth and the limit, which begin
 * nothing again; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the balls stand still until a button moves them on.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GasspeedsPage, GasspeedsPreview } from "./gasspeeds-page";

const X = E.gasspeeds;
const P = X.play;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const box = () => screen.findByRole("img", { name: X.view_box });
const spread = () => screen.getByRole("img", { name: X.view_spread });
const fastFrom = (ms: number) =>
  X.spread.fast.replace("{{v}}", formatNumber(ms, 0, "en")).replaceAll("\u00a0", " ") as string;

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

describe("how fast air is", () => {
  it("draws the box, the spread and the three gases, and explains every equation", async () => {
    renderWithProviders(<GasspeedsPage />);
    const drawing = await box();
    // Two hundred balls and the ring round one.
    expect(drawing.querySelectorAll("circle")).toHaveLength(201);
    expect(spread()).toHaveTextContent(fastFrom(941));
    expect(screen.getByRole("img", { name: X.view_gases })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
    expect(screen.getByText(P.status.equal)).toBeInTheDocument();
  }, 60_000);

  it("mixes to the end from either start", async () => {
    renderWithProviders(<GasspeedsPage />);
    await box();
    press(P.finish);
    expect(await screen.findByText(P.status.settled)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.finish })).toBeDisabled();
    pick(P.starts.few);
    expect(screen.getByText(P.status.few)).toBeInTheDocument();
    press(P.finish);
    expect(await screen.findByText(P.status.settled)).toBeInTheDocument();
  }, 60_000);

  it("reads the same film as another gas, warmer, with another limit", async () => {
    renderWithProviders(<GasspeedsPage />);
    await box();
    press(P.finish);
    act(() => fireEvent.change(screen.getByRole("combobox", { name: P.gas }), { target: { value: "helium" } }));
    expect(spread()).toHaveTextContent(fastFrom(2491));
    setSlider(P.limit, 3);
    expect(spread()).toHaveTextContent(fastFrom(3736));
    setSlider(P.temperature, 200);
    expect(spread()).toHaveTextContent(fastFrom(4746));
    expect(screen.getByText(P.status.settled)).toBeInTheDocument();
  }, 60_000);

  it("draws a new start", async () => {
    renderWithProviders(<GasspeedsPage />);
    await box();
    press(P.finish);
    press(P.new);
    expect(screen.getByText(P.status.equal)).toBeInTheDocument();
  }, 60_000);

  it("sets the check cases up", async () => {
    renderWithProviders(<GasspeedsPage />);
    await box();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("combobox", { name: P.gas })).toHaveValue("hydrogen");
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(P.status.settled)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.limit)).toMatch(/^3/);
    expect(screen.getByText(P.status.equal)).toBeInTheDocument();
  }, 60_000);

  it("previews the box, no controls", async () => {
    renderWithProviders(<GasspeedsPreview paused />);
    expect(await box()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
