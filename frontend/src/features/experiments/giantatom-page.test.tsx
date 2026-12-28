/**
 * The page of the atom as thick as a hair against the engine's defaults (`src/test/experiments.ts`): the atom, its well and the trick's
 * chart, every equation explained; the climb by hand-made frames until the field tears the atom, and on without one; every line of the
 * status with a setting that gives it; the levels' slider and the falls; "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GiantatomPage, GiantatomPreview } from "./giantatom-page";

const X = E.giantatom;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The page's own line: the kit's tiles have status regions of their own, so it is found by its words. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string, values: Record<string, string>) =>
  waitFor(() => expect(lines()).toContain(plain(fill(line, values))));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Frames by hand, each a twentieth of a second: the page's loop counts no longer step. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

const START = { step: "90", size: "857 nm", times: "8,100", tear: "490 V/m" };
const TORN = { step: "134", last: "133", size: "1.87 µm" };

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

describe("the atom as thick as a hair", () => {
  it("draws the atom beside a bacterium, the well and the trick, every equation explained", async () => {
    renderWithProviders(<GiantatomPage />);
    const drawn = plain((await scene()).textContent);
    expect(drawn).toContain(fill(X.scene.atom, { step: "90", size: "857 nm" }));
    expect(drawn).toContain(X.things.coli);
    expect(drawn).toContain(X.scene.field);
    expect(screen.getByRole("img", { name: X.view_well })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_reach })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.holds, START);
  });

  it("climbs until the field tears the atom, and begins below again", async () => {
    renderWithProviders(<GiantatomPage />);
    await scene();
    press(PLAY.start);
    // From 90 to 134 at 35 % a second: 1.1 s.
    passSeconds(3);
    await says(S.torn, TORN);
    press(PLAY.start);
    passSeconds(1);
    expect(Number.parseInt(sliderText(X.play.level) ?? "", 10)).toBeLessThan(3);
  });

  it("holds the giant found in space, without a field", async () => {
    renderWithProviders(<GiantatomPage />);
    const drawing = await scene();
    press(X.play.found);
    await says(S.holds, { step: "1,009", size: "108 µm", times: "1,018,081", tear: "31.0 mV/m" });
    expect(plain(drawing.textContent)).toContain(X.things.hair);
    expect(plain(drawing.textContent)).not.toContain(X.scene.field);
  });

  it("says what becomes of it at both ends, and in another field", async () => {
    renderWithProviders(<GiantatomPage />);
    await scene();
    pick(X.play.fields.none);
    // Typed, not slid: the track is logarithmic.
    const field = screen.getByRole("textbox", { name: X.play.level });
    act(() => {
      fireEvent.change(field, { target: { value: "1" } });
      fireEvent.blur(field);
    });
    await says(S.ground, { size: "0.11 nm", tear: "32.1 GV/m" });
    press(X.play.found);
    pick(X.play.fields.lab);
    await says(S.holds, { step: "1,009", size: "108 µm", times: "1,018,081", tear: "31.0 mV/m" });
    pick(X.play.fields.fair);
    await says(S.torn, { ...TORN, step: "1,009" });
  });

  it("sets up the four-level fall before Cassiopeia A", async () => {
    renderWithProviders(<GiantatomPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(X.play.level)).toMatch(/^1,?009/);
    expect(screen.getByRole("radio", { name: "4" })).toBeChecked();
    expect(screen.getByRole("radio", { name: X.play.fields.none })).toBeChecked();
  });

  it("previews the giant beside a hair, no controls", async () => {
    renderWithProviders(<GiantatomPreview paused />);
    expect(plain((await scene()).textContent)).toContain(X.things.hair);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
