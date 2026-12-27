/**
 * The page of the ball that turns back against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the ball in the hand and no word of where it comes
 * out; the super ball back after three bounces, the ideal one faster, the smooth one out on the other side; a ball that stays
 * under the table; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the ball is at the end of its way at once, so no frame has to be
 * waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SuperballPage, SuperballPreview } from "./superball-page";

const X = E.superball;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const back = (bounces: string, speed: string, height: string) => fill(P.status.back, { bounces, speed, height });
const scene = () => screen.findByRole("img", { name: X.view_table });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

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

describe("the ball that turns back", () => {
  it("draws table, bars and touches, every equation explained, and says nothing of where the ball comes out", async () => {
    renderWithProviders(<SuperballPage />);
    const view = within(await scene());
    expect(view.getByText(P.hand)).toBeInTheDocument();
    expect(view.queryByText("1")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_bars })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_touch })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(screen.getByText(plain(P.status.guess))).toBeInTheDocument();
  });

  it("brings the super ball back after three bounces, and the ideal one faster", async () => {
    renderWithProviders(<SuperballPage />);
    const view = within(await scene());
    go();
    expect(await screen.findByText(back("3", "3.8", "65"))).toBeInTheDocument();
    expect(["1", "2", "3"].map((k) => view.getAllByText(k).length)).toEqual([1, 1, 1]);
    pick(P.kinds.ideal);
    expect(await screen.findByText(plain(P.status.guess))).toBeInTheDocument();
    go();
    expect(await screen.findByText(back("3", "5.5", "33"))).toBeInTheDocument();
  });

  it("lets the smooth ball out on the other side", async () => {
    renderWithProviders(<SuperballPage />);
    await scene();
    pick(P.kinds.smooth);
    go();
    const out = fill(P.status.through, { bounces: "2", speed: "5.7", height: "18" });
    expect(await screen.findByText(out)).toBeInTheDocument();
  });

  it("leaves a ball that rolls off every bounce under the table", async () => {
    renderWithProviders(<SuperballPage />);
    await scene();
    setSlider(P.grip, "0");
    go();
    expect(await screen.findByText(fill(P.status.stays, { bounces: "12" }))).toBeInTheDocument();
  });

  it("sets up the ideal ball of the last example", async () => {
    renderWithProviders(<SuperballPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await screen.findByText(back("3", "5.5", "33"))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.grip)).toMatch(/^1\.00\b/));
  });

  it("previews the throw, no controls", async () => {
    renderWithProviders(<SuperballPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
