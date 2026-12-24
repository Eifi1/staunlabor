/**
 * The page on zinc and rust against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drop, the chart and the trick's drawing, every equation
 * explained; the zinc sparing its scratch, the tin eating it, bare iron the same in every
 * water, a scratch too wide for rain; the check cases' "Set it up"; the clock's end; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion, so that the clock stands and no frame has
 * to be waited for but where a test starts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RustPage, RustPreview } from "./rust-page";
import { useTried } from "./tried";

const R = E.rust;
const S = R.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the slider. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .find(Boolean);
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: R.view_scene });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the zinc that gives itself up", () => {
  it("draws the drop, the chart and the trick, every equation explained, the scratch in zinc spared", async () => {
    renderWithProviders(<RustPage />);
    await scene();
    expect(screen.getByRole("img", { name: R.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: R.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(S.protected, { zinc: "0.44" }));
    expect(screen.getByText(R.play.widest_over_tile)).toBeInTheDocument();
    expect(screen.getByText(R.model.reach_numbers)).toBeInTheDocument();
    expect(screen.getByText(R.sweet.trick)).toBeInTheDocument();
  });

  it("eats the scratch in tin 9.9 times as fast as bare iron, which loses the same in every water", async () => {
    renderWithProviders(<RustPage />);
    await scene();
    pick(R.coats.tin);
    await waitFor(() => expect(status()).toBe(fill(S.tin, { rate: "2.24", times: "9.9" })));
    expect(screen.queryByText(R.play.zinc_tile)).not.toBeInTheDocument();
    pick(R.coats.none);
    const bare = fill(S.bare, { rate: "0.23" });
    await waitFor(() => expect(status()).toBe(bare));
    expect(screen.getByRole("slider", { name: R.play.scratch })).toBeDisabled();
    pick(R.waters.rain);
    pick(R.waters.sea);
    await waitFor(() => expect(status()).toBe(bare));
  });

  it("does not reach the middle of a scratch too wide for rain", async () => {
    renderWithProviders(<RustPage />);
    await scene();
    pick(R.waters.rain);
    await waitFor(() => expect(screen.getByText(R.play.widest_tile)).toBeInTheDocument());
    expect(status()).toBe(fill(S.protected, { zinc: "0.57" }));
    setSlider(R.play.scratch, "4");
    await waitFor(() => expect(status()).toBe(fill(S.too_wide, { share: "68" })));
  });

  it("sets up the tin in sea water, and runs the clock until the sheet has a hole", { timeout: 180_000 }, async () => {
    renderWithProviders(<RustPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    const tin = fill(S.tin, { rate: "2.27", times: "10.0" });
    await waitFor(() => expect(status()).toBe(tin));
    setSlider(R.play.scratch, "0.5");
    await waitFor(() => expect(sliderText(R.play.scratch)).toMatch(/^0\.5\b/));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
    await waitFor(() => expect(status()).toContain(fill(S.hole, { days: "20" })), { timeout: 60_000 });
  });

  it("previews the scratched zinc, no controls", async () => {
    renderWithProviders(<RustPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
