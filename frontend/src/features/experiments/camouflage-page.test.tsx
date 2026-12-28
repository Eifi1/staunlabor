/**
 * The page of the skin as a screen against the engine's defaults (`src/test/experiments.ts`): the skin, the sac and every
 * equation explained; a ground matched by hand and by the button; the green ground that stays out of reach; the slack skin;
 * a change stopped by the reader; the check cases' "Set it up"; and the preview.
 *
 * Less motion is asked for but in the test of the change itself, so that a button's skin is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CamouflagePage, CamouflagePreview } from "./camouflage-page";

const X = E.camouflage;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
type Looks = "same" | "lighter" | "darker" | "tint";
const said = (looks: Looks, d: string, nearest = false) =>
  plain(S[looks].replace("{{d}}", d) + (nearest ? ` ${S.nearest}` : ""));
/** The kit's tiles have empty status regions of their own, so the line is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string) => waitFor(() => expect(lines()).toContain(line));
const view = () => screen.findByRole("img", { name: X.view_skin });
const lie = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

const still = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  still(true);
  frames = [];
  now = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the skin as a screen", () => {
  it("draws the skin and the sac, every equation explained, slack and lighter than the gravel", async () => {
    renderWithProviders(<CamouflagePage />);
    await view();
    expect(screen.getByRole("img", { name: X.view_sac })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(said("lighter", "30.5"));
    expect(screen.getByRole("radio", { name: X.play.grounds.gravel })).toBeChecked();
    expect(screen.getByRole("button", { name: X.play.slack })).toBeDisabled();
  });

  it("meets the gravel by hand, and is darker than it with every dot wide open", async () => {
    renderWithProviders(<CamouflagePage />);
    await view();
    setSlider(X.play.yellow, 100);
    setSlider(X.play.red, 21);
    setSlider(X.play.brown, 71);
    await says(said("same", "0.8"));
    setSlider(X.play.red, 100);
    setSlider(X.play.brown, 100);
    await says(said("darker", "13.6"));
  });

  it("meets sand and rock at the button, never the green weed, and goes slack again", async () => {
    renderWithProviders(<CamouflagePage />);
    await view();
    lie(X.play.grounds.sand);
    await says(said("tint", "13.7"));
    press(X.play.match);
    await says(said("same", "0.4"));
    expect(screen.getByRole("button", { name: X.play.match })).toBeDisabled();
    lie(X.play.grounds.rock);
    press(X.play.match);
    await says(said("same", "1.0"));
    lie(X.play.grounds.weed);
    press(X.play.match);
    await says(said("tint", "24.2", true));
    press(X.play.slack);
    await says(said("lighter", "43.7"));
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    await says(said("lighter", "30.5"));
  });

  it("changes in 2.2 s at a tenth of its speed, and stops where the reader takes over", async () => {
    still(false);
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
    vi.stubGlobal("cancelAnimationFrame", () => {
      frames = [];
    });
    renderWithProviders(<CamouflagePage />);
    await view();
    press(X.play.match);
    passSeconds(1);
    expect(lines()).not.toContain(said("lighter", "30.5"));
    expect(lines()).not.toContain(said("same", "0.8"));
    passSeconds(2);
    await says(said("same", "0.8"));
    press(X.play.slack);
    passSeconds(1);
    lie(X.play.grounds.sand);
    const held = lines();
    passSeconds(3);
    expect(lines()).toEqual(held);
  });

  it("sets up the crowded skin and the gravel's", async () => {
    renderWithProviders(<CamouflagePage />);
    await view();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await says(said("darker", "13.6"));
    act(() => fireEvent.click(buttons[2]));
    await says(said("same", "0.8"));
  });

  it("previews the skin, no controls", async () => {
    renderWithProviders(<CamouflagePreview paused />);
    expect(await view()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
