/**
 * The rings under the lens' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the rings, the gap's profile, the
 * contrast chart and the trick's drawing, every equation explained; the middle
 * dark, the first dark ring at 0.77 mm, the tenth at 2.43 mm, fifteen in view;
 * Young's oil making the middle bright; from below, bright and pale (contrast
 * 0.085); water drawing the first ring in to 0.66 mm; daylight without ring
 * figures; the flat's fringes 1.47 mm apart; the sodium lamp's wash-out at ring
 * 493.5; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RingsPage, RingsPreview } from "./rings-page";

const R = E.rings;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the controls: why the middle is dark or bright. */
const status = () =>
  screen.getAllByRole("status").find((element) => /middle/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: R.view_scene });

/** A figure tile's text, found by its label: the label and the number beside it. */
function tile(label: string): string {
  let node: HTMLElement | null = screen.getByText(label);
  while (node && (node.textContent ?? "").trim() === label.trim()) node = node.parentElement;
  return node?.textContent ?? "";
}

beforeEach(() => {
  mockExperiments();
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

describe("the rings under the lens", () => {
  it("draws the rings, the profile, the chart and the trick, every equation explained, the middle dark", async () => {
    renderWithProviders(<RingsPage />);
    await scene();
    for (const name of [R.view_profile, R.view_chart, R.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(R.play.status.above_dark);
    expect(tile(R.play.first_tile)).toContain("0.77");
    expect(tile(R.play.tenth_tile)).toContain("2.43");
    expect(tile(R.play.count_tile)).toContain("15");
    expect(tile(R.play.washout_tile)).toContain("493.5");
    expect(tile(R.play.washout_at_tile)).toContain("17.1");
    expect(screen.getByText(R.model.dark_numbers)).toBeInTheDocument();
    expect(screen.getByText(R.sweet.numbers)).toBeInTheDocument();
  });

  it("makes the middle bright with Young's oil between crown and flint, and goes back to the start", async () => {
    renderWithProviders(<RingsPage />);
    await scene();
    press(R.play.young);
    await waitFor(() => expect(status()).toBe(R.play.status.above_bright));
    expect(screen.getByRole("button", { name: R.play.young })).toBeDisabled();
    expect(tile(R.play.centre_tile)).toContain("0.083");
    press(R.play.restart);
    await waitFor(() => expect(status()).toBe(R.play.status.above_dark));
  });

  it("from below shows a bright middle and pale rings", async () => {
    renderWithProviders(<RingsPage />);
    await scene();
    pick(R.play.seen_below);
    await waitFor(() => expect(status()).toBe(fill(R.play.status.below_bright, { contrast: "0.085" })));
    expect(tile(R.play.first_tile)).toContain("0.54");
  });

  it("draws the rings in with water, and gives no ring figures in daylight", async () => {
    renderWithProviders(<RingsPage />);
    await scene();
    pick(R.play.gap_water);
    await waitFor(() => expect(tile(R.play.first_tile)).toContain("0.66"));
    expect(tile(R.play.step_tile)).toContain("221.0");
    pick(R.play.light_white);
    await waitFor(() => expect(screen.queryByText(R.play.first_tile)).not.toBeInTheDocument());
    expect(screen.queryByText(R.play.washout_tile)).not.toBeInTheDocument();
  });

  it("lays a flat on the plate: straight fringes 1.47 mm apart, four in view", async () => {
    renderWithProviders(<RingsPage />);
    await scene();
    pick(R.play.glass_flat);
    await waitFor(() => expect(tile(R.play.spacing_tile)).toContain("1.47"));
    expect(tile(R.play.count_tile)).toContain("4");
    expect(sliderText(R.play.wedge)).toMatch(/^2\.00\b/);
  });

  it("sets up Newton's glass in Young's yellow, and the hollow three fringes deep", async () => {
    renderWithProviders(<RingsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(R.play.radius)).toMatch(/^2\.31\b/));
    expect(sliderText(R.play.mono)).toMatch(/^576\.6\b/);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(tile(R.play.hollow_tile)).toContain("3.0"));
  });

  it("previews the rings swinging through the colours, no controls", async () => {
    renderWithProviders(<RingsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
