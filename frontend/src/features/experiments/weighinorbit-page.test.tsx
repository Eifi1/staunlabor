/**
 * The page of weighing by swinging against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the scale's naught before the chair is let go; 75 kg in orbit, on the Moon and on the
 * Earth; something loose, softly and tightly held; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the reading stands at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WeighinorbitPage, WeighinorbitPreview } from "./weighinorbit-page";

const X = E.weighinorbit;
const P = X.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const go = () => act(() => fireEvent.click(screen.getByRole("button", { name: PLAY.start })));
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const both = (chair: string, scale: string) => fill(P.status.done, { chair, scale });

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

describe("weighing by swinging", () => {
  it("draws scale and chair, every equation explained, and says only what the scale shows", async () => {
    renderWithProviders(<WeighinorbitPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(fill(P.status.held, { scale: "0.0" }));
  });

  it("reads 75 kg in orbit, and the same on the Moon and on the Earth", async () => {
    renderWithProviders(<WeighinorbitPage />);
    await scene();
    go();
    await says(both("75.0", "0.0"));
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.where_moon })));
    await says(fill(P.status.held, { scale: "12.4" }));
    go();
    await says(both("75.0", "12.4"));
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.where_earth })));
    go();
    await says(both("75.0", "75.0"));
  });

  it("reads too much with something loose, and hardly anything too much once it is held tightly", async () => {
    renderWithProviders(<WeighinorbitPage />);
    await scene();
    setSlider(P.loose, "10");
    go();
    await says(`${both("75.8", "0.0")} ${fill(P.status.too_much, { extra: "0.8" })}`);
    setSlider(P.loose, "1");
    setSlider(P.own, "6");
    go();
    await says(`${both("75.0", "0.0")} ${P.status.hardly}`);
  });

  it("sets up the prototype's weight of a hundred pounds", async () => {
    renderWithProviders(<WeighinorbitPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.person)).toMatch(/^45\.4\b/));
    await says(both("45.4", "0.0"));
  });

  it("previews the chair, no controls", async () => {
    renderWithProviders(<WeighinorbitPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
