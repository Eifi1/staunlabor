/**
 * The ringing Earth, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the globe, the record and the
 * trick's chart, every equation explained; each status line with a setting that gives it; the moving shape against one that stays; a check case
 * by "Set it up"; the sound that cannot sound here; the globe that swings by itself; the preview.
 *
 * Most is read for a reader who asked for reduced motion, for whom the globe starts still, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RingingearthPage, RingingearthPreview } from "./ringingearth-page";

const X = E.ringingearth;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const globe = () => screen.findByRole("img", { name: X.view_globe });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: plain(name) })));
const lines = () => screen.getAllByRole("status").map((region) => plain(region.textContent));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) => expect(lines()).toContain(plain(fill(line, values)));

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

describe("the ringing Earth", () => {
  it("draws the globe, the record and the trick, every equation explained", async () => {
    renderWithProviders(<RingingearthPage />);
    await globe();
    expect(screen.getByRole("img", { name: X.view_record })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.here, { d: "0.0", left: "100.0", here: "49.2" });
  });

  it("says how much is left at the strongest place and in Zurich, and when it is still there", async () => {
    renderWithProviders(<RingingearthPage />);
    await globe();
    setSlider(P.days, 1.25);
    says(P.status.here, { d: "1.3", left: "81.4", here: "40.7" });
    setSlider(P.days, 0.85);
    says(P.status.still, { d: "0.9", left: "86.9" });
  });

  it("keeps the shape in its place on an Earth that stands still", async () => {
    renderWithProviders(<RingingearthPage />);
    await globe();
    setSlider(P.days, 0.85);
    pick(P.earths.still);
    says(P.status.here, { d: "0.9", left: "86.9", here: "42.8" });
  });

  it("lets the breath last while the pear has gone", async () => {
    renderWithProviders(<RingingearthPage />);
    await globe();
    setSlider(P.days, 20);
    pick(P.tones.pear);
    says(P.status.gone, { d: "20.0" });
    pick(P.tones.breathing);
    says(P.status.everywhere, { d: "20.0", left: "43.6" });
  });

  it("sets up the breath after seventeen days", async () => {
    renderWithProviders(<RingingearthPage />);
    await globe();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    says(P.status.everywhere, { d: "17.0", left: "49.3" });
  });

  it("offers no sound where the browser cannot make one", async () => {
    renderWithProviders(<RingingearthPage />);
    await globe();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.ring_one })).toBeDisabled();
    expect(screen.getByRole("button", { name: P.ring_all })).toBeDisabled();
  });

  it("swings by itself for a reader who did not ask for reduced motion", async () => {
    vi.unstubAllGlobals();
    renderWithProviders(<RingingearthPage />);
    const before = (await globe()).innerHTML;
    await waitFor(async () => expect((await globe()).innerHTML).not.toBe(before), { timeout: 60_000 });
  }, 180_000);

  it("previews the globe, no controls", async () => {
    renderWithProviders(<RingingearthPreview paused />);
    expect(await globe()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
