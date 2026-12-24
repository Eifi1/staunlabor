/**
 * The lockstitch's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the views and every equation explained; one stitch made
 * with the button; the handwheel turned by hand to the loop; a bobbin on an axle, on
 * which the loop hangs; the needle's thread pulled until it lies straight; two of the
 * check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion: the machine starts at rest and "one
 * stitch" goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SewingPage, SewingPreview } from "./sewing-page";
import { useTried } from "./tried";

const S = E.sewing;
const view = () => screen.findByRole("img", { name: S.view_machine });
const stitches = (n: number) => S.scene.stitches.replace("{{n}}", String(n));
const status = (words: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").some((element) => element.textContent?.includes(words))).toBe(true),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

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

describe("the thread that goes round the bobbin", () => {
  it("draws the machine, the seam and the loop's way, every equation explained", async () => {
    renderWithProviders(<SewingPage />);
    await view();
    expect(screen.getByRole("img", { name: S.view_seam })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: S.view_loop })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(stitches(0))).toBeInTheDocument();
    await status(S.play.crossing.middle);
  });

  it("makes one stitch at a press of the button, and starts over", async () => {
    renderWithProviders(<SewingPage />);
    await view();
    press(S.play.once);
    expect(await screen.findByText(stitches(1))).toBeInTheDocument();
    press(S.play.once);
    expect(await screen.findByText(stitches(2))).toBeInTheDocument();
    await status(S.play.status.needle);
  });

  it("leads the loop round the bobbin as the handwheel is turned", async () => {
    renderWithProviders(<SewingPage />);
    await view();
    setSlider(S.play.wheel, 290);
    await status(S.play.status.loop);
    expect(screen.getByText(S.scene.through.replace("{{share}}", "50"))).toBeInTheDocument();
  });

  it("makes no stitch with the bobbin on an axle", async () => {
    renderWithProviders(<SewingPage />);
    await view();
    act(() => fireEvent.click(screen.getByRole("radio", { name: S.play.on_axle })));
    await status(S.play.status.fixed);
    press(S.play.once);
    await status(S.play.status.stuck);
    expect(screen.getByText(stitches(0))).toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("radio", { name: S.play.loose })));
    press(S.play.once);
    expect(await screen.findByText(stitches(1))).toBeInTheDocument();
  });

  it("draws the crossing up until the needle's thread lies straight", async () => {
    renderWithProviders(<SewingPage />);
    await view();
    const uses = (key: "needle_uses" | "bobbin_uses", mm: string) => S.scene[key].replace("{{mm}}", mm);
    expect(screen.getByText(uses("needle_uses", "3.5"))).toBeInTheDocument();
    setSlider(S.play.pull, 150);
    await status(S.play.crossing.top);
    expect(screen.getByText(uses("needle_uses", "2.5"))).toBeInTheDocument();
    expect(screen.getByText(uses("bobbin_uses", "4.5"))).toBeInTheDocument();
    setSlider(S.play.pull, 80);
    await status(S.play.crossing.below);
  });

  it("sets up the eight stitches and the axle from the examples", async () => {
    renderWithProviders(<SewingPage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(await screen.findByText(stitches(8))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await status(S.play.status.stuck);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(S.play.rate)).toMatch(/^3,?400/));
  });

  it("previews the machine sewing on, no controls", async () => {
    renderWithProviders(<SewingPreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
