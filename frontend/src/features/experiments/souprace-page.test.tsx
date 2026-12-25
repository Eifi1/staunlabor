/**
 * The race's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the four waiting at the top without a word of who wins; the
 * order at the foot for broth, thick and solid soup; the size that changes nothing; the check cases'
 * "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a race stands at its end at once, so no frame
 * has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SoupracePage, SoupracePreview } from "./souprace-page";

const X = E.souprace;
const P = X.play;
/** The line at the foot, from who came when. */
const down = (...order: [keyof typeof X.names, string][]) =>
  P.status.down.replace("{{places}}", order.map(([who, s], i) => `${i + 1}. ${X.names[who]} (${s} s)`).join(", "));
const scene = () => screen.findByRole("img", { name: X.view_race });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const bars = () => within(screen.getByRole("img", { name: X.view_energy }));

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

describe("the race with the soup can", () => {
  it("draws the race, the energy and the soups, every equation explained, and says nothing of who wins", async () => {
    renderWithProviders(<SoupracePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_tie })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(P.status.guess)).toBeInTheDocument();
    expect(bars().getAllByText("?")).toHaveLength(4);
    expect(sliderText(P.viscosity)).toMatch(/^1\b/);
  });

  it("brings the can of broth down first, then ball, cylinder and ring", async () => {
    renderWithProviders(<SoupracePage />);
    await scene();
    go();
    const order = down(["can", "1.66"], ["ball", "1.81"], ["cylinder", "1.88"], ["ring", "2.17"]);
    expect(await screen.findByText(order)).toBeInTheDocument();
    expect(bars().getByText("84 %")).toBeInTheDocument();
    expect(bars().getByText("50 %")).toBeInTheDocument();
  });

  it("waits again when the soup changes, and the solid can comes in third", async () => {
    renderWithProviders(<SoupracePage />);
    await scene();
    go();
    pick(P.contents_solid);
    expect(await screen.findByText(P.status.guess)).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: P.viscosity })).toBeDisabled();
    go();
    const order = down(["ball", "1.81"], ["cylinder", "1.88"], ["can", "1.91"], ["ring", "2.17"]);
    expect(await screen.findByText(order)).toBeInTheDocument();
  });

  it("changes no time with the size of ball, cylinder and ring", async () => {
    renderWithProviders(<SoupracePage />);
    await scene();
    setSlider(P.size, "10");
    await waitFor(() => expect(sliderText(P.size)).toMatch(/^10/));
    go();
    const order = down(["can", "1.66"], ["ball", "1.81"], ["cylinder", "1.88"], ["ring", "2.17"]);
    expect(await screen.findByText(order)).toBeInTheDocument();
  });

  it("sets up the check of the oil and lets them go", async () => {
    renderWithProviders(<SoupracePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    const order = down(["ball", "1.81"], ["can", "1.83"], ["cylinder", "1.88"], ["ring", "2.17"]);
    expect(await screen.findByText(order)).toBeInTheDocument();
    expect(sliderText(P.viscosity)).toMatch(/^100\b/);
  });

  it("previews the race, no controls", async () => {
    renderWithProviders(<SoupracePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
