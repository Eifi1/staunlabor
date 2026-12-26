/**
 * The page of the pair on one circle against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; what arms and ice hold at the start; nothing for the ice about the common centre;
 * he on the axis and on her side of it; pulling in; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so that the pair stands and no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DeathspiralPage, DeathspiralPreview } from "./deathspiral-page";

const X = E.deathspiral;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const both = (arms: string, ice: string) => fill(P.status.both, { arms, ice });
const circle = () => screen.findByRole("img", { name: X.view_circle });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));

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

describe("the pair on one circle", () => {
  it("draws the pair, every equation explained, and says what arms and ice hold", async () => {
    renderWithProviders(<DeathspiralPage />);
    await circle();
    expect(screen.getByRole("img", { name: X.view_lean })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(`${both("822", "751")} ${fill(P.status.opposite, { distance: "0.06" })}`);
  });

  it("leaves the ice nothing to hold when the two glide freely, and brings the toe back", async () => {
    renderWithProviders(<DeathspiralPage />);
    await circle();
    press(P.free);
    await says(fill(P.status.free, { arms: "533" }));
    press(P.anchored);
    await says(`${both("822", "751")} ${fill(P.status.opposite, { distance: "0.06" })}`);
  });

  it("puts the man on the axis, and then on the woman’s side of it", async () => {
    renderWithProviders(<DeathspiralPage />);
    await circle();
    setSlider(P.offset, "0.46");
    await says(`${both("865", "864")} ${P.status.on_axis}`);
    setSlider(P.offset, "0.8");
    await says(`${both("1,111", "1,502")} ${fill(P.status.her_side, { distance: "0.34" })}`);
  });

  it("makes the arms hold nearly twice as much when the two pull in", async () => {
    renderWithProviders(<DeathspiralPage />);
    await circle();
    setSlider(P.closer, "80");
    await says(`${both("1,605", "1,467")} ${fill(P.status.opposite, { distance: "0.05" })}`);
  });

  it("sets up the two of equal mass", async () => {
    renderWithProviders(<DeathspiralPage />);
    await circle();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.he_kg)).toMatch(/^55\b/));
    await says(fill(P.status.free, { arms: "278" }));
  });

  it("previews the pair, no controls", async () => {
    renderWithProviders(<DeathspiralPreview paused />);
    expect(await circle()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
