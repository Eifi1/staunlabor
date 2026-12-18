/**
 * The Magdeburg hemispheres' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the scene, the chart and the
 * trick's drawing, every equation explained; full of air at the start; down to
 * a tenth in 79 strokes and 17.9 kN, which Guericke's eight a side cannot part
 * and 23 do, with a bang; two teams pulling as hard as one against a tree; the
 * thinner air at the Säntis; the check cases' "Set it up"; and the preview.
 *
 * The pulls are read for a reader who asked for reduced motion, for whom a
 * pull goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MagdeburgPage, MagdeburgPreview } from "./magdeburg-page";
import { useTried } from "./tried";

const M = E.magdeburg;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: what the air and the horses do. */
const status = () =>
  screen
    .getAllByRole("status")
    .find((element) => element.textContent?.includes("kPa") || element.textContent?.includes("kN"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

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

describe("the Magdeburg hemispheres", () => {
  it("draws the hemispheres, the chart and the trick, every equation explained, full of air at first", async () => {
    renderWithProviders(<MagdeburgPage />);
    await scene();
    expect(screen.getByRole("img", { name: M.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: M.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(M.play.status.full, { outside: "101.3" }));
    expect(sliderText(M.play.horses)).toMatch(/^8\b/);
    expect(screen.getByText(M.model.pump_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.numbers)).toBeInTheDocument();
  });

  it("pumps down to a tenth in 79 strokes, 17.9 kN, and Guericke's eight a side cannot part them", async () => {
    renderWithProviders(<MagdeburgPage />);
    await scene();
    press(M.play.tenth);
    const pumped = fill(M.play.status.pumped, { n: "79", left: "10.0", force: "17.9", kg: "1,827" });
    await waitFor(() => expect(status()).toBe(pumped));
    expect(screen.getByRole("button", { name: M.play.tenth })).toBeDisabled();
    press(M.play.pull);
    await waitFor(() => expect(status()).toBe(`${pumped} ${fill(M.play.status.held, { horses: "8", pull: "6.4" })}`));
  });

  it("takes 23 horses, which part the halves with a bang and let the air in", async () => {
    renderWithProviders(<MagdeburgPage />);
    await scene();
    press(M.play.tenth);
    press(M.play.needed);
    await waitFor(() => expect(sliderText(M.play.horses)).toMatch(/^23\b/));
    press(M.play.pull);
    await waitFor(() =>
      expect(status()).toBe(fill(M.play.status.parted, { horses: "23", pull: "18.4", force: "17.9" })),
    );
    expect(screen.getByText(M.play.bang)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: M.play.pull })).toBeDisabled();
    // A stroke puts them together again, from full.
    press(M.play.pump);
    await waitFor(() =>
      expect(status()).toBe(fill(M.play.status.pumped, { n: "1", left: "97.0", force: "0.6", kg: "60" })),
    );
  });

  it("pulls with one team's horses: two teams of eight pull as hard as eight against a tree", async () => {
    renderWithProviders(<MagdeburgPage />);
    await scene();
    expect(screen.getByText(fill(M.play.pull_note, { all: "16" }))).toBeInTheDocument();
    pick(M.play.team_tree);
    await waitFor(() => expect(screen.queryByText(fill(M.play.pull_note, { all: "16" }))).not.toBeInTheDocument());
    press(M.play.tenth);
    press(M.play.pull);
    await waitFor(() => expect(status()).toContain(fill(M.play.status.held, { horses: "8", pull: "6.4" })));
  });

  it("at the Säntis the air outside is 74.7 kPa", async () => {
    renderWithProviders(<MagdeburgPage />);
    await scene();
    setSlider(M.play.altitude, "2502");
    await waitFor(() => expect(status()).toBe(fill(M.play.status.full, { outside: "74.7" })));
  });

  it("sets up the pump's limit and Boyle's 77 strokes", async () => {
    renderWithProviders(<MagdeburgPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() =>
      expect(status()).toBe(fill(M.play.status.pumped, { n: "1000", left: "1.0", force: "19.7", kg: "2,009" })),
    );
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() =>
      expect(status()).toBe(fill(M.play.status.pumped, { n: "77", left: "9.8", force: "17.9", kg: "1,829" })),
    );
  });

  it("previews the pump at work, no controls", async () => {
    renderWithProviders(<MagdeburgPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
