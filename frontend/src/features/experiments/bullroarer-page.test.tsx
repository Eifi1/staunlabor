/**
 * The page of the board that roars against the engine's defaults (`src/test/experiments.ts`): the scene, the chart and the trick's drawing,
 * every equation explained; the run by hand-made frames, too slow, flung back and winding up again; a slat too low to be heard; another
 * setting begins anew; a check case's "Set it up"; the sound greyed out where there is none; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BullroarerPage, BullroarerPreview } from "./bullroarer-page";

const X = E.bullroarer;
const S = X.play.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line among the status regions: the kit's tiles have empty ones of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));

/** Frames by hand, each a twentieth of a second; the loop's first one only sets its clock. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const pass = (count: number) => {
  for (let i = 0; i < count; i += 1) {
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
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the board that roars", () => {
  it("draws the slat, its tone and the trick, every equation explained, and waits", async () => {
    renderWithProviders(<BullroarerPage />);
    expect(plain((await scene()).textContent)).toContain(plain(fill(X.scene.cord, { turns: "5" })));
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready, { twist: "5", tone: "70" });
  });

  it("is stopped by the cord, flung back by it and winds it up the other way", { timeout: 60_000 }, async () => {
    renderWithProviders(<BullroarerPage />);
    await scene();
    press(PLAY.start);
    pass(71);
    await says(S.slow, { t: "3.5", turns: "3", twist: "62" });
    pass(20);
    await says(S.unwinding, { t: "4.5", turns: "42", tone: "84", twist: "33" });
    pass(30);
    await says(S.winding, { t: "6.0", turns: "32", tone: "63", twist: "22" });
    press(PLAY.pause);
    pass(10);
    await says(S.winding, { t: "6.0", turns: "32", tone: "63", twist: "22" });
  });

  it("begins anew with another slat, and says when a tone is too low and faint to be heard", async () => {
    renderWithProviders(<BullroarerPage />);
    await scene();
    press(PLAY.start);
    pass(20);
    press(PLAY.pause);
    setSlider(X.play.width_mm, 100);
    await says(S.ready, { twist: "5", tone: "38" });
    setSlider(X.play.arm_rpm, 60);
    await says(S.ready, { twist: "5", tone: "22" });
    expect(plain(document.body.textContent)).toContain(plain(fill(X.play.unheard, { metres: "4" })));
  });

  it("sets up the fastest strip that was measured", async () => {
    renderWithProviders(<BullroarerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.ready, { twist: "5", tone: "118" });
    expect(sliderText(X.play.width_mm)).toMatch(/^40\b/);
    expect(sliderText(X.play.arm_rpm)).toMatch(/^96\b/);
  });

  it("is silent, and where the browser cannot make a sound says so", async () => {
    renderWithProviders(<BullroarerPage />);
    await scene();
    const sound = screen.getByRole("switch", { name: E.play.sound });
    expect(sound).not.toBeChecked();
    expect(sound).toBeDisabled();
    expect(screen.getByText(E.play.no_sound)).toBeInTheDocument();
  });

  it("previews the slat going round, no controls", async () => {
    renderWithProviders(<BullroarerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
